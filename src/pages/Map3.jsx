import React, { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import { GeoJsonLayer } from "@deck.gl/layers";
import { MapboxOverlay } from "@deck.gl/mapbox";
import "maplibre-gl/dist/maplibre-gl.css";

const INITIAL_VIEW_STATE = {
  center: [78.9629, 20.5937], // [lng, lat]
  zoom: 5,
};

// 🌍 100% FREE map styles - no API keys needed
const MAP_STYLES = {
  streets: {
    version: 8,
    sources: {
      osm: {
        type: "raster",
        tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
        tileSize: 256,
        attribution: "&copy; OpenStreetMap Contributors",
        maxzoom: 19,
      },
    },
    layers: [
      {
        id: "osm",
        type: "raster",
        source: "osm",
        minzoom: 0,
        maxzoom: 22,
      },
    ],
  },
  satellite: {
    version: 8,
    sources: {
      "esri-satellite": {
        type: "raster",
        tiles: [
          "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        ],
        tileSize: 256,
        attribution: "Esri, Maxar, Earthstar Geographics",
        maxzoom: 18,
      },
    },
    layers: [
      {
        id: "esri-satellite",
        type: "raster",
        source: "esri-satellite",
        minzoom: 0,
        maxzoom: 22,
      },
    ],
  },
  hybrid: {
    version: 8,
    sources: {
      "esri-satellite": {
        type: "raster",
        tiles: [
          "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        ],
        tileSize: 256,
        maxzoom: 18,
      },
      "osm-labels": {
        type: "raster",
        tiles: [
          "https://stamen-tiles.a.ssl.fastly.net/toner-hybrid/{z}/{x}/{y}.png",
        ],
        tileSize: 256,
        maxzoom: 18,
      },
    },
    layers: [
      {
        id: "esri-satellite",
        type: "raster",
        source: "esri-satellite",
        minzoom: 0,
        maxzoom: 22,
      },
      {
        id: "osm-labels",
        type: "raster",
        source: "osm-labels",
        minzoom: 0,
        maxzoom: 22,
      },
    ],
  },
  terrain: {
    version: 8,
    sources: {
      "osm-terrain": {
        type: "raster",
        tiles: ["https://tile.opentopomap.org/{z}/{x}/{y}.png"],
        tileSize: 256,
        attribution: "Map data: &copy; OpenTopoMap",
        maxzoom: 17,
      },
    },
    layers: [
      {
        id: "osm-terrain",
        type: "raster",
        source: "osm-terrain",
        minzoom: 0,
        maxzoom: 22,
      },
    ],
  },
  dark: "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json",
  light: "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json",
};

export default function MapView() {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const overlayRef = useRef(null);
  const [geoData, setGeoData] = useState(null);
  const [hoverInfo, setHoverInfo] = useState(null);
  const [currentStyle, setCurrentStyle] = useState("streets");
  const [showGeoLayer, setShowGeoLayer] = useState(true);
  const [isLoading, setIsLoading] = useState(true);

  // ✅ Load GeoJSON
  useEffect(() => {
    fetch("/CAN_enriched_with_Docket_Subdivision_doorfix_v4_complete.geojson")
      .then((res) => res.json())
      .then((data) => {
        setGeoData(data);
        setIsLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load GeoJSON:", err);
        setIsLoading(false);
      });
  }, []);

  // ✅ Initialize MapLibre + Deck overlay
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: MAP_STYLES[currentStyle],
      center: INITIAL_VIEW_STATE.center,
      zoom: INITIAL_VIEW_STATE.zoom,
      antialias: true,
      attributionControl: true,
    });

    // Add navigation controls (zoom, rotate, compass)
    map.addControl(
      new maplibregl.NavigationControl({
        showCompass: true,
        showZoom: true,
        visualizePitch: true,
      }),
      "top-right"
    );

    // Add scale bar
    map.addControl(
      new maplibregl.ScaleControl({
        maxWidth: 100,
        unit: "metric",
      }),
      "bottom-left"
    );

    // Add fullscreen control
    map.addControl(new maplibregl.FullscreenControl(), "top-right");

    // Add geolocate control (find my location)
    map.addControl(
      new maplibregl.GeolocateControl({
        positionOptions: {
          enableHighAccuracy: true,
        },
        trackUserLocation: true,
        showUserHeading: true,
      }),
      "top-right"
    );

    const overlay = new MapboxOverlay({
      interleaved: true, // ⚡ better performance for 3D
    });

    map.addControl(overlay);

    mapRef.current = map;
    overlayRef.current = overlay;

    return () => {
      overlay.finalize();
      map.remove();
    };
  }, [currentStyle]);

  // ✅ Update layers when data loads or visibility changes
  useEffect(() => {
    if (!geoData || !overlayRef.current) return;

    const layers = showGeoLayer
      ? [
          new GeoJsonLayer({
            id: "geojson-layer",
            data: geoData,
            pickable: true,
            filled: true,
            stroked: true,
            pointRadiusMinPixels: 3,
            pointRadiusMaxPixels: 50,
            lineWidthMinPixels: 1,
            getFillColor: [0, 140, 255, 160],
            getLineColor: [0, 100, 200, 255],
            getLineWidth: 1,
            
            // 🖱 Hover
            onHover: (info) => {
              if (mapRef.current) {
                mapRef.current.getCanvas().style.cursor = info.object
                  ? "pointer"
                  : "";
              }
              setHoverInfo(info.object ? info : null);
            },

            // 🖱 Click
            onClick: (info) => {
              if (info.object) {
                console.log("Clicked feature:", info.object.properties);
                // Optional: fly to clicked feature
                if (mapRef.current && info.coordinate) {
                  mapRef.current.flyTo({
                    center: [info.coordinate[0], info.coordinate[1]],
                    zoom: 15,
                    duration: 1500,
                  });
                }
              }
            },

            // ✨ Visual feedback
            autoHighlight: true,
            highlightColor: [255, 255, 0, 200],
            
            // 🚀 Performance optimizations
            updateTriggers: {
              getFillColor: [showGeoLayer],
            },
          }),
        ]
      : [];

    overlayRef.current.setProps({ layers });
  }, [geoData, showGeoLayer]);

  return (
    <div style={{ position: "relative", width: "100vw", height: "100vh" }}>
      {/* 🗺 Map container */}
      <div ref={mapContainerRef} style={{ width: "100%", height: "100%" }} />

      {/* 🎨 Style Switcher Panel */}
      <div
        style={{
          position: "absolute",
          top: 10,
          left: 10,
          background: "white",
          padding: "12px 14px",
          borderRadius: 8,
          boxShadow: "0 2px 10px rgba(0,0,0,0.2)",
          zIndex: 10,
          maxHeight: "90vh",
          overflowY: "auto",
          minWidth: 180,
        }}
      >
        <div
          style={{
            fontWeight: "bold",
            marginBottom: 10,
            fontSize: 14,
            color: "#333",
          }}
        >
          🗺 Map Style
        </div>
        {Object.keys(MAP_STYLES).map((style) => (
          <label
            key={style}
            style={{
              display: "flex",
              alignItems: "center",
              marginBottom: 8,
              cursor: "pointer",
              fontSize: 13,
              color: "#555",
              transition: "color 0.2s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "#000")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "#555")}
          >
            <input
              type="radio"
              name="mapStyle"
              value={style}
              checked={currentStyle === style}
              onChange={(e) => setCurrentStyle(e.target.value)}
              style={{ marginRight: 8, cursor: "pointer" }}
            />
            {style.charAt(0).toUpperCase() + style.slice(1)}
          </label>
        ))}

        <hr
          style={{
            margin: "12px 0",
            border: "none",
            borderTop: "1px solid #e0e0e0",
          }}
        />

        <div
          style={{
            fontWeight: "bold",
            marginBottom: 10,
            fontSize: 14,
            color: "#333",
          }}
        >
          📍 Layers
        </div>

        <label
          style={{
            display: "flex",
            alignItems: "center",
            cursor: "pointer",
            fontSize: 13,
            color: "#555",
          }}
        >
          <input
            type="checkbox"
            checked={showGeoLayer}
            onChange={(e) => setShowGeoLayer(e.target.checked)}
            style={{ marginRight: 8, cursor: "pointer" }}
          />
          GeoJSON Data
        </label>

        {isLoading && (
          <div
            style={{
              marginTop: 10,
              fontSize: 12,
              color: "#888",
              fontStyle: "italic",
            }}
          >
            Loading data...
          </div>
        )}
        
        {geoData && !isLoading && (
          <div
            style={{
              marginTop: 10,
              fontSize: 11,
              color: "#888",
              borderTop: "1px solid #e0e0e0",
              paddingTop: 8,
            }}
          >
            ✓ {geoData.features?.length || 0} features loaded
          </div>
        )}
      </div>

      {/* 🟦 Enhanced Tooltip */}
      {hoverInfo && hoverInfo.object && (
        <div
          style={{
            position: "absolute",
            left: hoverInfo.x + 10,
            top: hoverInfo.y + 10,
            background: "rgba(0,0,0,0.85)",
            color: "#fff",
            padding: "8px 12px",
            fontSize: 12,
            borderRadius: 6,
            pointerEvents: "none",
            maxWidth: 300,
            zIndex: 100,
            boxShadow: "0 2px 8px rgba(0,0,0,0.3)",
            border: "1px solid rgba(255,255,255,0.1)",
          }}
        >
          <div style={{ marginBottom: 4 }}>
            <span style={{ opacity: 0.7 }}>Door:</span>{" "}
            <strong>{hoverInfo.object.properties?.door_no ?? "N/A"}</strong>
          </div>
          <div>
            <span style={{ opacity: 0.7 }}>Street:</span>{" "}
            <strong>{hoverInfo.object.properties?.street ?? "N/A"}</strong>
          </div>
        </div>
      )}
    </div>
  );
}