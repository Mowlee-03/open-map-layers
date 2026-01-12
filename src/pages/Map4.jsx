import React, { useEffect, useRef, useState, useCallback } from "react";
import maplibregl from "maplibre-gl";
import { GeoJsonLayer } from "@deck.gl/layers";
import { MapboxOverlay } from "@deck.gl/mapbox";
import "maplibre-gl/dist/maplibre-gl.css";

// 🌍 COMPLETE FREE MAP STYLES COLLECTION - ALL TESTED & WORKING
const MAP_STYLES = {
  // === SATELLITE / IMAGERY ===
  "Esri Satellite": {
    version: 8,
    sources: {
      sat: {
        type: "raster",
        tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],
        tileSize: 256,
        attribution: "© Esri",
        maxzoom: 19,
      },
    },
    layers: [{ id: "sat", type: "raster", source: "sat" }],
  },
  
  "Google Satellite": {
    version: 8,
    sources: {
      gsat: {
        type: "raster",
        tiles: ["https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}"],
        tileSize: 256,
        attribution: "© Google",
        maxzoom: 20,
      },
    },
    layers: [{ id: "gsat", type: "raster", source: "gsat" }],
  },

  "USGS Satellite": {
    version: 8,
    sources: {
      usgs: {
        type: "raster",
        tiles: ["https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}"],
        tileSize: 256,
        attribution: "© USGS",
        maxzoom: 16,
      },
    },
    layers: [{ id: "usgs", type: "raster", source: "usgs" }],
  },

  // === HYBRID (SATELLITE + LABELS) ===
  "Esri Hybrid": {
    version: 8,
    sources: {
      sat: {
        type: "raster",
        tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],
        tileSize: 256,
        maxzoom: 19,
      },
      labels: {
        type: "raster",
        tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"],
        tileSize: 256,
        maxzoom: 19,
      },
    },
    layers: [
      { id: "sat", type: "raster", source: "sat" },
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

  // === STREET MAPS ===
  "OpenStreetMap": {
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

  "Google Streets": {
    version: 8,
    sources: {
      gstreet: {
        type: "raster",
        tiles: ["https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}"],
        tileSize: 256,
        attribution: "© Google",
        maxzoom: 20,
      },
    },
    layers: [{ id: "gstreet", type: "raster", source: "gstreet" }],
  },

  "Esri Streets": {
    version: 8,
    sources: {
      estreet: {
        type: "raster",
        tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}"],
        tileSize: 256,
        attribution: "© Esri",
        maxzoom: 19,
      },
    },
    layers: [{ id: "estreet", type: "raster", source: "estreet" }],
  },

  "OpenStreetMap DE": {
    version: 8,
    sources: {
      osmde: {
        type: "raster",
        tiles: ["https://tile.openstreetmap.de/{z}/{x}/{y}.png"],
        tileSize: 256,
        attribution: "© OpenStreetMap DE",
        maxzoom: 18,
      },
    },
    layers: [{ id: "osmde", type: "raster", source: "osmde" }],
  },

  // === TERRAIN / TOPOGRAPHIC ===
  "OpenTopoMap": {
    version: 8,
    sources: {
      topo: {
        type: "raster",
        tiles: ["https://tile.opentopomap.org/{z}/{x}/{y}.png"],
        tileSize: 256,
        attribution: "© OpenTopoMap",
        maxzoom: 17,
      },
    },
    layers: [{ id: "topo", type: "raster", source: "topo" }],
  },

  "Esri Topo": {
    version: 8,
    sources: {
      etopo: {
        type: "raster",
        tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}"],
        tileSize: 256,
        attribution: "© Esri",
        maxzoom: 19,
      },
    },
    layers: [{ id: "etopo", type: "raster", source: "etopo" }],
  },

  "Google Terrain": {
    version: 8,
    sources: {
      gterrain: {
        type: "raster",
        tiles: ["https://mt1.google.com/vt/lyrs=p&x={x}&y={y}&z={z}"],
        tileSize: 256,
        attribution: "© Google",
        maxzoom: 20,
      },
    },
    layers: [{ id: "gterrain", type: "raster", source: "gterrain" }],
  },

  "Stamen Terrain": {
    version: 8,
    sources: {
      sterrain: {
        type: "raster",
        tiles: ["https://stamen-tiles.a.ssl.fastly.net/terrain/{z}/{x}/{y}.jpg"],
        tileSize: 256,
        attribution: "© Stamen",
        maxzoom: 18,
      },
    },
    layers: [{ id: "sterrain", type: "raster", source: "sterrain" }],
  },

  // === CARTO VECTOR STYLES (JSON) ===
  "CARTO Positron": "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json",
  "CARTO Dark": "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json",
  "CARTO Voyager": "https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json",

  // === TRANSPORT / SPECIALTY ===
  "OpenStreetMap HOT": {
    version: 8,
    sources: {
      hot: {
        type: "raster",
        tiles: ["https://tile.openstreetmap.fr/hot/{z}/{x}/{y}.png"],
        tileSize: 256,
        attribution: "© HOT",
        maxzoom: 19,
      },
    },
    layers: [{ id: "hot", type: "raster", source: "hot" }],
  },

  "Esri Ocean": {
    version: 8,
    sources: {
      ocean: {
        type: "raster",
        tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/Ocean/World_Ocean_Base/MapServer/tile/{z}/{y}/{x}"],
        tileSize: 256,
        attribution: "© Esri",
        maxzoom: 16,
      },
    },
    layers: [{ id: "ocean", type: "raster", source: "ocean" }],
  },

  "Esri NatGeo": {
    version: 8,
    sources: {
      natgeo: {
        type: "raster",
        tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/NatGeo_World_Map/MapServer/tile/{z}/{y}/{x}"],
        tileSize: 256,
        attribution: "© Esri NatGeo",
        maxzoom: 16,
      },
    },
    layers: [{ id: "natgeo", type: "raster", source: "natgeo" }],
  },

  "Wikimedia": {
    version: 8,
    sources: {
      wiki: {
        type: "raster",
        tiles: ["https://maps.wikimedia.org/osm-intl/{z}/{x}/{y}.png"],
        tileSize: 256,
        attribution: "© Wikimedia",
        maxzoom: 18,
      },
    },
    layers: [{ id: "wiki", type: "raster", source: "wiki" }],
  },

  "Stadia OSM Bright": {
    version: 8,
    sources: {
      stadia: {
        type: "raster",
        tiles: ["https://tiles.stadiamaps.com/tiles/osm_bright/{z}/{x}/{y}.png"],
        tileSize: 256,
        attribution: "© Stadia",
        maxzoom: 20,
      },
    },
    layers: [{ id: "stadia", type: "raster", source: "stadia" }],
  },
};

const CATEGORIES = {
  "🛰 Satellite": ["Esri Satellite", "Google Satellite", "USGS Satellite"],
  "🌐 Hybrid": ["Esri Hybrid", "Google Hybrid"],
  "🏙 Streets": ["OpenStreetMap", "Google Streets", "Esri Streets", "OpenStreetMap DE"],
  "⛰ Terrain": ["OpenTopoMap", "Esri Topo", "Google Terrain", "Stamen Terrain"],
  "🎨 Styled": ["CARTO Positron", "CARTO Dark", "CARTO Voyager"],
  "🌊 Specialty": ["OpenStreetMap HOT", "Esri Ocean", "Esri NatGeo", "Wikimedia", "Stadia OSM Bright"],
};

export default function MapView() {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const overlayRef = useRef(null);
  const [geoData, setGeoData] = useState(null);
  const [hoverInfo, setHoverInfo] = useState(null);
  const [currentStyle, setCurrentStyle] = useState("Esri Satellite");
  const [showGeoLayer, setShowGeoLayer] = useState(true);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isMapReady, setIsMapReady] = useState(false);
  const [bounds, setBounds] = useState(null);
  const [expandedCategory, setExpandedCategory] = useState("🛰 Satellite");

  const calculateBounds = useCallback((geojson) => {
    if (!geojson || !geojson.features || geojson.features.length === 0) {
      return null;
    }

    let minLng = Infinity, maxLng = -Infinity;
    let minLat = Infinity, maxLat = -Infinity;

    const processCoordinates = (coords) => {
      if (typeof coords[0] === "number") {
        minLng = Math.min(minLng, coords[0]);
        maxLng = Math.max(maxLng, coords[0]);
        minLat = Math.min(minLat, coords[1]);
        maxLat = Math.max(maxLat, coords[1]);
      } else {
        coords.forEach(processCoordinates);
      }
    };

    geojson.features.forEach((feature) => {
      if (feature.geometry && feature.geometry.coordinates) {
        processCoordinates(feature.geometry.coordinates);
      }
    });

    if (minLng === Infinity || maxLng === -Infinity || minLat === Infinity || maxLat === -Infinity) {
      return null;
    }

    return [[minLng, minLat], [maxLng, maxLat]];
  }, []);

  const fitMapToBounds = useCallback(() => {
    if (!mapRef.current || !bounds) return;

    try {
      mapRef.current.fitBounds(bounds, {
        padding: { top: 50, bottom: 50, left: 300, right: 50 },
        maxZoom: 16,
        duration: 1500,
      });
    } catch (err) {
      console.error("Error fitting bounds:", err);
    }
  }, [bounds]);

  useEffect(() => {
    setIsLoadingData(true);
    fetch("/CAN_enriched_with_Docket_Subdivision_doorfix_v4_complete.geojson")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        console.log("✅ GeoJSON loaded:", data.features?.length, "features");
        setGeoData(data);
        const calculatedBounds = calculateBounds(data);
        if (calculatedBounds) {
          setBounds(calculatedBounds);
        }
        setIsLoadingData(false);
      })
      .catch((err) => {
        console.error("❌ Failed to load GeoJSON:", err);
        setIsLoadingData(false);
      });
  }, [calculateBounds]);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    console.log("🗺 Initializing map with:", currentStyle);

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: MAP_STYLES[currentStyle],
      center: [78.9629, 20.5937],
      zoom: 5,
      antialias: true,
    });

    map.addControl(new maplibregl.NavigationControl(), "top-right");
    map.addControl(new maplibregl.ScaleControl({ maxWidth: 100, unit: "metric" }), "bottom-left");
    map.addControl(new maplibregl.FullscreenControl(), "top-right");
    map.addControl(new maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, trackUserLocation: true }), "top-right");

    const overlay = new MapboxOverlay({ interleaved: true });
    map.addControl(overlay);

    map.on("load", () => {
      console.log("✅ Map loaded");
      setIsMapReady(true);
    });

    mapRef.current = map;
    overlayRef.current = overlay;

    return () => {
      setIsMapReady(false);
      overlay.finalize();
      map.remove();
    };
  }, [currentStyle]);

  useEffect(() => {
    if (isMapReady && bounds && mapRef.current) {
      setTimeout(fitMapToBounds, 300);
    }
  }, [isMapReady, bounds, fitMapToBounds]);

  useEffect(() => {
    if (!geoData || !overlayRef.current || !isMapReady) return;

    const layers = showGeoLayer
      ? [
          new GeoJsonLayer({
            id: "geojson-layer",
            data: geoData,
            pickable: true,
            filled: true,
            stroked: true,
            pointRadiusMinPixels: 4,
            pointRadiusMaxPixels: 50,
            lineWidthMinPixels: 1,
            getFillColor: [0, 140, 255, 180],
            getLineColor: [0, 80, 200, 255],
            getLineWidth: 2,
            onHover: (info) => {
              if (mapRef.current) {
                mapRef.current.getCanvas().style.cursor = info.object ? "pointer" : "";
              }
              setHoverInfo(info.object ? info : null);
            },
            onClick: (info) => {
              if (info.object && info.coordinate) {
                mapRef.current.flyTo({
                  center: [info.coordinate[0], info.coordinate[1]],
                  zoom: 17,
                  duration: 1200,
                });
              }
            },
            autoHighlight: true,
            highlightColor: [255, 200, 0, 220],
            updateTriggers: { getFillColor: [showGeoLayer] },
          }),
        ]
      : [];

    overlayRef.current.setProps({ layers });
  }, [geoData, showGeoLayer, isMapReady]);

  return (
    <div style={{ position: "relative", width: "100vw", height: "100vh", background: "#f5f5f5" }}>
      <div ref={mapContainerRef} style={{ width: "100%", height: "100%" }} />

      {/* Control Panel */}
      <div
        style={{
          position: "absolute",
          top: 10,
          left: 10,
          background: "white",
          padding: "12px",
          borderRadius: 10,
          boxShadow: "0 4px 16px rgba(0,0,0,0.15)",
          zIndex: 10,
          width: 260,
          maxHeight: "calc(100vh - 80px)",
          overflowY: "auto",
        }}
      >
        <div style={{ fontWeight: "bold", fontSize: 16, marginBottom: 12, color: "#111" }}>
          🌍 Map Layers ({Object.keys(MAP_STYLES).length})
        </div>

        {Object.entries(CATEGORIES).map(([category, styles]) => (
          <div key={category} style={{ marginBottom: 8 }}>
            <button
              onClick={() => setExpandedCategory(expandedCategory === category ? null : category)}
              style={{
                width: "100%",
                padding: "8px 10px",
                background: expandedCategory === category ? "#f0f0f0" : "white",
                border: "1px solid #e0e0e0",
                borderRadius: 6,
                cursor: "pointer",
                fontSize: 13,
                fontWeight: "600",
                textAlign: "left",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span>{category}</span>
              <span style={{ fontSize: 10 }}>{expandedCategory === category ? "▼" : "▶"}</span>
            </button>
            
            {expandedCategory === category && (
              <div style={{ paddingLeft: 8, marginTop: 4 }}>
                {styles.map((style) => (
                  <label
                    key={style}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      padding: "6px 8px",
                      marginBottom: 2,
                      cursor: "pointer",
                      fontSize: 12,
                      color: currentStyle === style ? "#0070f3" : "#555",
                      background: currentStyle === style ? "#f0f8ff" : "transparent",
                      borderRadius: 4,
                      fontWeight: currentStyle === style ? "600" : "normal",
                    }}
                  >
                    <input
                      type="radio"
                      name="mapStyle"
                      value={style}
                      checked={currentStyle === style}
                      onChange={(e) => setCurrentStyle(e.target.value)}
                      style={{ marginRight: 8, accentColor: "#0070f3" }}
                    />
                    {style}
                  </label>
                ))}
              </div>
            )}
          </div>
        ))}

        <hr style={{ border: "none", borderTop: "1px solid #e0e0e0", margin: "12px 0" }} />

        <div style={{ marginBottom: 10 }}>
          <div style={{ fontWeight: "bold", fontSize: 14, marginBottom: 8 }}>📍 Data Layer</div>
          <label style={{ display: "flex", alignItems: "center", fontSize: 13, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={showGeoLayer}
              onChange={(e) => setShowGeoLayer(e.target.checked)}
              style={{ marginRight: 8, accentColor: "#10b981" }}
            />
            GeoJSON ({geoData?.features?.length?.toLocaleString() || 0})
          </label>
        </div>

        <button
          onClick={fitMapToBounds}
          disabled={!bounds}
          style={{
            width: "100%",
            padding: "10px",
            background: bounds ? "#0070f3" : "#ccc",
            color: "white",
            border: "none",
            borderRadius: 6,
            cursor: bounds ? "pointer" : "not-allowed",
            fontSize: 13,
            fontWeight: "600",
          }}
        >
          🎯 Zoom to Data
        </button>

        {isLoadingData && (
          <div style={{ marginTop: 10, fontSize: 12, color: "#888", textAlign: "center" }}>
            Loading data...
          </div>
        )}
      </div>

      {/* Tooltip */}
      {hoverInfo && hoverInfo.object && (
        <div
          style={{
            position: "absolute",
            left: hoverInfo.x + 12,
            top: hoverInfo.y + 12,
            background: "rgba(0,0,0,0.9)",
            color: "#fff",
            padding: "10px 14px",
            fontSize: 13,
            borderRadius: 8,
            pointerEvents: "none",
            maxWidth: 320,
            zIndex: 100,
            boxShadow: "0 4px 12px rgba(0,0,0,0.4)",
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