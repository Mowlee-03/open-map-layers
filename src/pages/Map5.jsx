import React, { useEffect, useRef, useState, useCallback } from "react";
import maplibregl from "maplibre-gl";
import { GeoJsonLayer } from "@deck.gl/layers";
import { MapboxOverlay } from "@deck.gl/mapbox";
import "maplibre-gl/dist/maplibre-gl.css";

/* ---------------- MAP STYLES ---------------- */
const MAP_STYLES = {
  "Esri Satellite": {
    version: 8,
    sources: {
      sat: {
        type: "raster",
        tiles: [
          "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        ],
        tileSize: 256,
      },
    },
    layers: [{ id: "sat", type: "raster", source: "sat" }],
  },

  OpenStreetMap: {
    version: 8,
    sources: {
      osm: {
        type: "raster",
        tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
        tileSize: 256,
      },
    },
    layers: [{ id: "osm", type: "raster", source: "osm" }],
  },

  "CARTO Positron":
    "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json",
};

const CATEGORIES = {
  "🛰 Satellite": ["Esri Satellite"],
  "🏙 Streets": ["OpenStreetMap"],
  "🎨 Styled": ["CARTO Positron"],
};

/* ---------------- COLOR FUNCTIONS ---------------- */

// Example property based coloring
const getCustomerColor = (f) => {
  const status = f.properties?.status;

  if (status === "active") return [34, 197, 94, 180]; // green
  if (status === "inactive") return [234, 179, 8, 180]; // yellow
  if (status === "blocked") return [239, 68, 68, 180]; // red

  return [59, 130, 246, 160]; // default blue
};

const getDivisionColor = (f) => {
  const type = f.properties?.TYPE;
  if (type === "URBAN") return [168, 85, 247, 255];
  if (type === "RURAL") return [14, 165, 233, 255];
  return [100, 116, 139, 255];
};

const getSubDivisionColor = () => [244, 63, 94, 255];

/* ---------------- MAIN COMPONENT ---------------- */

export default function MapView() {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const overlayRef = useRef(null);

  const [geoData1, setGeoData1] = useState(null);
  const [geoData2, setGeoData2] = useState(null);
  const [geoData3, setGeoData3] = useState(null);

  const [showLayer1, setShowLayer1] = useState(true);
  const [showLayer2, setShowLayer2] = useState(true);
  const [showLayer3, setShowLayer3] = useState(true);

  const [hoverInfo, setHoverInfo] = useState(null);
  const [bounds, setBounds] = useState(null);
  const [currentStyle, setCurrentStyle] = useState("Esri Satellite");
  const [expandedCategory, setExpandedCategory] = useState("🛰 Satellite");
  const [isMapReady, setIsMapReady] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);

  /* ---------------- BOUNDS ---------------- */
  const calculateBounds = useCallback((geojson) => {
    if (!geojson?.features?.length) return null;

    let minLng = Infinity,
      maxLng = -Infinity,
      minLat = Infinity,
      maxLat = -Infinity;

    const walk = (coords) => {
      if (typeof coords[0] === "number") {
        minLng = Math.min(minLng, coords[0]);
        maxLng = Math.max(maxLng, coords[0]);
        minLat = Math.min(minLat, coords[1]);
        maxLat = Math.max(maxLat, coords[1]);
      } else coords.forEach(walk);
    };

    geojson.features.forEach((f) => walk(f.geometry.coordinates));

    return [
      [minLng, minLat],
      [maxLng, maxLat],
    ];
  }, []);

  /* ---------------- LOAD DATA ---------------- */
  useEffect(() => {
    const load = async (url, setter) => {
      const res = await fetch(url);
      const json = await res.json();
      setter(json);
      return json;
    };

    setIsLoadingData(true);

    Promise.all([
      load(
        "http://localhost:4000/pg/consumers",
        setGeoData1
      ),
      load("http://localhost:4000/pg/revenues", setGeoData2),
      load("http://localhost:4000/pg/sub-divisions", setGeoData3),
    ]).then((datasets) => {
      const all = datasets
        .map(calculateBounds)
        .filter(Boolean)
        .flat();

      if (all.length) {
        const lng = all.map((b) => b[0]);
        const lat = all.map((b) => b[1]);

        setBounds([
          [Math.min(...lng), Math.min(...lat)],
          [Math.max(...lng), Math.max(...lat)],
        ]);
      }

      setIsLoadingData(false);
    });
  }, [calculateBounds]);

  /* ---------------- MAP INIT ---------------- */
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: MAP_STYLES[currentStyle],
      center: [78.9629, 20.5937],
      zoom: 5,
      antialias: true,
    });

    map.addControl(new maplibregl.NavigationControl(), "top-right");

    const overlay = new MapboxOverlay({ interleaved: true });
    map.addControl(overlay);

    map.on("load", () => setIsMapReady(true));

    mapRef.current = map;
    overlayRef.current = overlay;

    return () => {
      overlay.finalize();
      map.remove();
      setIsMapReady(false);
    };
  }, [currentStyle]);

  /* ---------------- FIT ---------------- */
  const fitMapToBounds = useCallback(() => {
    if (!mapRef.current || !bounds) return;

    mapRef.current.fitBounds(bounds, {
      padding: 80,
      duration: 1200,
      maxZoom: 16,
    });
  }, [bounds]);

  useEffect(() => {
    if (isMapReady && bounds) {
      setTimeout(fitMapToBounds, 300);
    }
  }, [isMapReady, bounds, fitMapToBounds]);

  /* ---------------- LAYERS ---------------- */
  useEffect(() => {
    if (!overlayRef.current || !isMapReady) return;

    const makeHover = (layerName) => (info) => {
      if (mapRef.current) {
        mapRef.current.getCanvas().style.cursor = info.object
          ? "pointer"
          : "";
      }

      if (info.object) {
        setHoverInfo({
          x: info.x,
          y: info.y,
          layer: layerName,
          properties: info.object.properties,
        });
      } else {
        setHoverInfo(null);
      }
    };

    const layers = [];

    if (geoData1 && showLayer1) {
      layers.push(
        new GeoJsonLayer({
          id: "customers",
          data: geoData1,
          pickable: true,
          filled: true,
          pointRadiusMinPixels: 4,
          getFillColor: getCustomerColor,
          onHover: makeHover("Customers"),
        })
      );
    }

    if (geoData2 && showLayer2) {
      layers.push(
        new GeoJsonLayer({
          id: "division",
          data: geoData2,
          pickable: true,
          filled: false,
          lineWidthMinPixels: 2,
          getLineColor: getDivisionColor,
          onHover: makeHover("Divisions"),
        })
      );
    }

    if (geoData3 && showLayer3) {
      layers.push(
        new GeoJsonLayer({
          id: "subdivision",
          data: geoData3,
          pickable: true,
          filled: false,
          lineWidthMinPixels: 2,
          getLineColor: getSubDivisionColor,
          onHover: makeHover("Subdivisions"),
        })
      );
    }

    overlayRef.current.setProps({ layers });
  }, [
    geoData1,
    geoData2,
    geoData3,
    showLayer1,
    showLayer2,
    showLayer3,
    isMapReady,
  ]);

  /* ---------------- UI ---------------- */
  return (
    <div style={{ width: "100vw", height: "100vh", position: "relative" }}>
      <div ref={mapContainerRef} style={{ width: "100%", height: "100%" }} />

      {/* Control Panel */}
      <div style={panelStyle}>
        <h3 style={{ marginTop: 0 }}>🗺 Map Controls</h3>

        {Object.entries(CATEGORIES).map(([category, styles]) => (
          <div key={category}>
            <button
              onClick={() =>
                setExpandedCategory(
                  expandedCategory === category ? null : category
                )
              }
              style={categoryBtn}
            >
              {category}
            </button>

            {expandedCategory === category &&
              styles.map((style) => (
                <label key={style} style={radioRow}>
                  <input
                    type="radio"
                    checked={currentStyle === style}
                    onChange={() => setCurrentStyle(style)}
                  />
                  {style}
                </label>
              ))}
          </div>
        ))}

        <hr />

        <b>📍 Layers</b>

        <label style={checkRow}>
          <input
            type="checkbox"
            checked={showLayer1}
            onChange={(e) => setShowLayer1(e.target.checked)}
          />
          Customers
        </label>

        <label style={checkRow}>
          <input
            type="checkbox"
            checked={showLayer2}
            onChange={(e) => setShowLayer2(e.target.checked)}
          />
          Divisions
        </label>

        <label style={checkRow}>
          <input
            type="checkbox"
            checked={showLayer3}
            onChange={(e) => setShowLayer3(e.target.checked)}
          />
          Subdivisions
        </label>

        <button style={zoomBtn} onClick={fitMapToBounds}>
          🎯 Zoom to Data
        </button>

        {isLoadingData && <p>Loading GeoJSON...</p>}
      </div>

      {/* Tooltip */}
      {hoverInfo && (
        <div
          style={{
            position: "absolute",
            left: hoverInfo.x + 12,
            top: hoverInfo.y + 12,
            background: "rgba(15,23,42,.95)",
            color: "#fff",
            padding: "10px 14px",
            fontSize: 12,
            borderRadius: 8,
            pointerEvents: "none",
            maxWidth: 300,
            zIndex: 999,
          }}
        >
          <b>{hoverInfo.layer}</b>
          <pre style={{ whiteSpace: "pre-wrap", margin: 0 }}>
            {JSON.stringify(hoverInfo.properties, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}

/* ---------------- STYLES ---------------- */

const panelStyle = {
  position: "absolute",
  top: 12,
  left: 12,
  background: "#fff",
  padding: 14,
  borderRadius: 12,
  width: 280,
  boxShadow: "0 10px 25px rgba(0,0,0,.15)",
  fontSize: 13,
};

const categoryBtn = {
  width: "100%",
  marginTop: 6,
  padding: 6,
  borderRadius: 6,
  border: "1px solid #e5e7eb",
  cursor: "pointer",
};

const radioRow = {
  display: "flex",
  alignItems: "center",
  gap: 6,
  paddingLeft: 8,
  fontSize: 12,
};

const checkRow = {
  display: "flex",
  gap: 6,
  alignItems: "center",
  marginTop: 6,
};

const zoomBtn = {
  marginTop: 12,
  width: "100%",
  padding: 8,
  background: "#2563eb",
  color: "#fff",
  border: "none",
  borderRadius: 8,
  cursor: "pointer",
};
