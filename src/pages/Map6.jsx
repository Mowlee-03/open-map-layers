import React, { useEffect, useRef, useState, useCallback } from "react";
import maplibregl from "maplibre-gl";
import { GeoJsonLayer } from "@deck.gl/layers";
import { MapboxOverlay } from "@deck.gl/mapbox";
import "maplibre-gl/dist/maplibre-gl.css";

/* ----------------------------------------
   Debounce helper
---------------------------------------- */
function debounce(fn, delay = 400) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

/* ----------------------------------------
   Map Styles
---------------------------------------- */
const MAP_STYLES = {
  satellite: {
    version: 8,
    sources: {
      satellite: {
        type: "raster",
        tiles: [
          "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        ],
        tileSize: 256,
        attribution: "© Esri",
        maxzoom: 19,
      },
    },
    layers: [{ id: "satellite", type: "raster", source: "satellite" }],
  },
  streets: {
    version: 8,
    sources: {
      osm: {
        type: "raster",
        tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
        tileSize: 256,
        attribution: "© OpenStreetMap",
        maxzoom: 19,
      },
    },
    layers: [{ id: "osm", type: "raster", source: "osm" }],
  },
  hybrid: {
    version: 8,
    sources: {
      satellite: {
        type: "raster",
        tiles: [
          "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        ],
        tileSize: 256,
        maxzoom: 19,
      },
      labels: {
        type: "raster",
        tiles: [
          "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
        ],
        tileSize: 256,
        maxzoom: 19,
      },
    },
    layers: [
      { id: "satellite", type: "raster", source: "satellite" },
      { id: "labels", type: "raster", source: "labels" },
    ],
  },
  "Google Hybrid": {
    version: 8,
    sources: {
      gsat: {
        type: "raster",
        tiles: ["https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}"],
        tileSize: 256,
        maxzoom: 20,
      },
      glabels: {
        type: "raster",
        tiles: ["https://mt1.google.com/vt/lyrs=h&x={x}&y={y}&z={z}"],
        tileSize: 256,
        maxzoom: 20,
      },
    },
    layers: [
      { id: "gsat", type: "raster", source: "gsat" },
      { id: "glabels", type: "raster", source: "glabels" },
    ],
  },
};

/* ----------------------------------------
   Main Component
---------------------------------------- */
export default function MapView() {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const overlayRef = useRef(null);

  const [geoData, setGeoData] = useState(null);
  const [hoverInfo, setHoverInfo] = useState(null);
  const [currentStyle, setCurrentStyle] = useState("streets");
  const [showGeoLayer, setShowGeoLayer] = useState(true);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [isMapReady, setIsMapReady] = useState(false);

  /* ----------------------------------------
     Fetch data using BBOX
  ---------------------------------------- */
  const fetchByBBox = useCallback(async (bbox) => {
    try {
      setIsLoadingData(true);

      const bboxStr = bbox.join(",");
      const url = `http://192.168.31.20:4000/pg/consumers2?bbox=${bboxStr}`;

      const res = await fetch(url);
      if (!res.ok) throw new Error("API failed");

      const data = await res.json();
      console.log("🗺 Loaded features:", data.features?.length || 0);

      setGeoData(data);
    } catch (err) {
      console.error("❌ BBOX fetch failed:", err);
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  /* ----------------------------------------
     Initialize map
  ---------------------------------------- */
  useEffect(() => {
    if (!mapContainerRef.current) return;

    console.log("🗺 Initializing map with style:", currentStyle);

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: MAP_STYLES[currentStyle],
      center: [78.9629, 20.5937],
      zoom: 5,
      antialias: true,
      attributionControl: true,
    });

    map.addControl(new maplibregl.NavigationControl(), "top-right");
    map.addControl(
      new maplibregl.ScaleControl({ maxWidth: 100, unit: "metric" }),
      "bottom-left"
    );
    map.addControl(new maplibregl.FullscreenControl(), "top-right");
    map.addControl(
      new maplibregl.GeolocateControl({
        positionOptions: { enableHighAccuracy: true },
        trackUserLocation: true,
      }),
      "top-right"
    );

    const overlay = new MapboxOverlay({ interleaved: true });
    map.addControl(overlay);

    map.on("load", () => {
      console.log("✅ Map loaded");
      setIsMapReady(true);

      const loadVisibleData = debounce(() => {
        if (!showGeoLayer) return;

        // Optional: skip when zoomed out too much
        if (map.getZoom() < 9) {
          console.log("🔍 Zoom too low — skipping fetch");
          setGeoData(null);
          return;
        }

        const bounds = map.getBounds();
        const bbox = [
          bounds.getWest(),
          bounds.getSouth(),
          bounds.getEast(),
          bounds.getNorth(),
        ];

        console.log("📦 Fetching bbox:", bbox);
        fetchByBBox(bbox);
      }, 500);

      // initial load
      loadVisibleData();

      // reload when user stops moving map
      map.on("moveend", loadVisibleData);
    });

    mapRef.current = map;
    overlayRef.current = overlay;

    return () => {
      setIsMapReady(false);
      overlay.finalize();
      map.remove();
    };
  }, [currentStyle, fetchByBBox, showGeoLayer]);

  /* ----------------------------------------
     Update DeckGL layers
  ---------------------------------------- */
  useEffect(() => {
    if (!overlayRef.current || !isMapReady) return;

    const layers = showGeoLayer && geoData
      ? [
          new GeoJsonLayer({
            id: "geojson-layer",
            data: geoData,
            pickable: true,
            filled: true,
            stroked: true,
            pointRadiusMinPixels: 4,
            pointRadiusMaxPixels: 40,
            lineWidthMinPixels: 1,
            getFillColor: [0, 140, 255, 170],
            getLineColor: [0, 80, 200, 255],
            getLineWidth: 2,

            onHover: (info) => {
              if (mapRef.current) {
                mapRef.current.getCanvas().style.cursor = info.object
                  ? "pointer"
                  : "";
              }
              setHoverInfo(info.object ? info : null);
            },

            onClick: (info) => {
              if (info.object && info.coordinate) {
                console.log("📍 Clicked:", info.object.properties);
                mapRef.current.flyTo({
                  center: [info.coordinate[0], info.coordinate[1]],
                  zoom: 17,
                  duration: 1200,
                });
              }
            },

            autoHighlight: true,
            highlightColor: [255, 200, 0, 220],
          }),
        ]
      : [];

    overlayRef.current.setProps({ layers });
  }, [geoData, showGeoLayer, isMapReady]);

  /* ----------------------------------------
     UI Actions
  ---------------------------------------- */
  const handleLayerToggle = (checked) => {
    setShowGeoLayer(checked);
    if (!checked) {
      setGeoData(null);
    }
  };

  const resetView = () => {
    mapRef.current?.flyTo({
      center: [78.9629, 20.5937],
      zoom: 5,
      duration: 1000,
    });
  };

  /* ----------------------------------------
     Render
  ---------------------------------------- */
  return (
    <div style={{ position: "relative", width: "100vw", height: "100vh" }}>
      {/* Map */}
      <div ref={mapContainerRef} style={{ width: "100%", height: "100%" }} />

      {/* Control Panel */}
      <div
        style={{
          position: "absolute",
          top: 12,
          left: 12,
          background: "white",
          padding: 16,
          borderRadius: 10,
          boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
          zIndex: 10,
          minWidth: 220,
        }}
      >
        {/* Map Style */}
        <div style={{ marginBottom: 16 }}>
          <strong>🗺 Map Style</strong>
          {Object.keys(MAP_STYLES).map((style) => (
            <label key={style} style={{ display: "block", marginTop: 6 }}>
              <input
                type="radio"
                name="mapStyle"
                value={style}
                checked={currentStyle === style}
                onChange={(e) => setCurrentStyle(e.target.value)}
                style={{ marginRight: 6 }}
              />
              {style}
            </label>
          ))}
        </div>

        <hr />

        {/* Layer Toggle */}
        <div style={{ marginTop: 12 }}>
          <label>
            <input
              type="checkbox"
              checked={showGeoLayer}
              onChange={(e) => handleLayerToggle(e.target.checked)}
              disabled={isLoadingData}
              style={{ marginRight: 6 }}
            />
            GeoJSON Layer
          </label>

          <div style={{ fontSize: 12, marginTop: 6 }}>
            {isLoadingData && "Loading data..."}
            {!isLoadingData && geoData && (
              <span>✓ {geoData.features?.length || 0} features</span>
            )}
          </div>
        </div>

        <hr />

        {/* Quick Actions */}
        <button onClick={resetView} style={{ marginTop: 10, width: "100%" }}>
          🎯 Reset View
        </button>
      </div>

      {/* Tooltip */}
      {hoverInfo && hoverInfo.object && (
        <div
          style={{
            position: "absolute",
            left: hoverInfo.x + 10,
            top: hoverInfo.y + 10,
            background: "rgba(0,0,0,0.85)",
            color: "#fff",
            padding: "8px 12px",
            borderRadius: 6,
            pointerEvents: "none",
            fontSize: 12,
          }}
        >
          <div>
            <strong>Door:</strong>{" "}
            {hoverInfo.object.properties?.door_no || "N/A"}
          </div>
          <div>
            <strong>Street:</strong>{" "}
            {hoverInfo.object.properties?.street || "N/A"}
          </div>
        </div>
      )}
    </div>
  );
}
