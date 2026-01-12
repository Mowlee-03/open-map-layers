import React, { useEffect, useRef, useState, useCallback } from "react";
import maplibregl from "maplibre-gl";
import { GeoJsonLayer } from "@deck.gl/layers";
import { MapboxOverlay } from "@deck.gl/mapbox";
import "maplibre-gl/dist/maplibre-gl.css";

// 🌍 Best FREE satellite & street maps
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
  },  "Google Hybrid": {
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

export default function MapView() {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const overlayRef = useRef(null);
  const [geoData, setGeoData] = useState(null);
  const [hoverInfo, setHoverInfo] = useState(null);
  const [currentStyle, setCurrentStyle] = useState("streets");
  const [showGeoLayer, setShowGeoLayer] = useState(true);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isMapReady, setIsMapReady] = useState(false);
  const [bounds, setBounds] = useState(null);

  // ✅ Calculate bounds from GeoJSON
  const calculateBounds = useCallback((geojson) => {
    if (!geojson || !geojson.features || geojson.features.length === 0) {
      return null;
    }

    let minLng = Infinity;
    let maxLng = -Infinity;
    let minLat = Infinity;
    let maxLat = -Infinity;

    const processCoordinates = (coords) => {
      if (typeof coords[0] === "number") {
        // Single coordinate
        minLng = Math.min(minLng, coords[0]);
        maxLng = Math.max(maxLng, coords[0]);
        minLat = Math.min(minLat, coords[1]);
        maxLat = Math.max(maxLat, coords[1]);
      } else {
        // Nested coordinates
        coords.forEach(processCoordinates);
      }
    };

    geojson.features.forEach((feature) => {
      if (feature.geometry && feature.geometry.coordinates) {
        processCoordinates(feature.geometry.coordinates);
      }
    });

    if (
      minLng === Infinity ||
      maxLng === -Infinity ||
      minLat === Infinity ||
      maxLat === -Infinity
    ) {
      return null;
    }

    return [
      [minLng, minLat],
      [maxLng, maxLat],
    ];
  }, []);

  // ✅ Fit map to bounds
  const fitMapToBounds = useCallback(() => {
    if (!mapRef.current || !bounds) return;

    try {
      mapRef.current.fitBounds(bounds, {
        padding: { top: 50, bottom: 50, left: 400, right: 50 }, // Account for sidebar
        maxZoom: 16,
        duration: 1500,
      });
    } catch (err) {
      console.error("Error fitting bounds:", err);
    }
  }, [bounds]);

  // ✅ Load GeoJSON data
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
        
        // Calculate and store bounds
        const calculatedBounds = calculateBounds(data);
        if (calculatedBounds) {
          setBounds(calculatedBounds);
          console.log("📍 Bounds calculated:", calculatedBounds);
        }
        
        setIsLoadingData(false);
      })
      .catch((err) => {
        console.error("❌ Failed to load GeoJSON:", err);
        setIsLoadingData(false);
      });
  }, [calculateBounds]);

  // ✅ Initialize map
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

    // Navigation controls
    map.addControl(
      new maplibregl.NavigationControl({
        showCompass: true,
        showZoom: true,
      }),
      "top-right"
    );

    // Scale control
    map.addControl(
      new maplibregl.ScaleControl({
        maxWidth: 100,
        unit: "metric",
      }),
      "bottom-left"
    );

    // Fullscreen
    map.addControl(new maplibregl.FullscreenControl(), "top-right");

    // Geolocate
    map.addControl(
      new maplibregl.GeolocateControl({
        positionOptions: { enableHighAccuracy: true },
        trackUserLocation: true,
      }),
      "top-right"
    );

    // Deck.gl overlay
    const overlay = new MapboxOverlay({
      interleaved: true,
    });

    map.addControl(overlay);

    // Wait for map to load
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

  // ✅ Fit bounds when map becomes ready and we have bounds
  useEffect(() => {
    if (isMapReady && bounds && mapRef.current) {
      console.log("🎯 Fitting map to data bounds");
      // Small delay to ensure map is fully initialized
      setTimeout(fitMapToBounds, 300);
    }
  }, [isMapReady, bounds, fitMapToBounds]);

  // ✅ Update deck.gl layers
  useEffect(() => {
    if (!geoData || !overlayRef.current || !isMapReady) return;

    console.log("🎨 Updating deck.gl layers, visible:", showGeoLayer);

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

            updateTriggers: {
              getFillColor: [showGeoLayer],
            },
          }),
        ]
      : [];

    overlayRef.current.setProps({ layers });
  }, [geoData, showGeoLayer, isMapReady]);

  // ✅ Handle layer toggle - re-fit bounds when turning layer on
  const handleLayerToggle = useCallback((checked) => {
    setShowGeoLayer(checked);
    if (checked && bounds) {
      console.log("🔄 Layer enabled, fitting to bounds");
      setTimeout(() => {
        fitMapToBounds();
      }, 100);
    }
  }, [bounds, fitMapToBounds]);

  return (
    <div style={{ position: "relative", width: "100vw", height: "100vh", background: "#f0f0f0" }}>
      {/* 🗺 Map container */}
      <div ref={mapContainerRef} style={{ width: "100%", height: "100%" }} />

      {/* 🎛 Control Panel */}
      <div
        style={{
          position: "absolute",
          top: 12,
          left: 12,
          background: "white",
          padding: "16px",
          borderRadius: 10,
          boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
          zIndex: 10,
          minWidth: 220,
          maxHeight: "calc(100vh - 100px)",
          overflowY: "auto",
        }}
      >
        {/* Map Style Section */}
        <div style={{ marginBottom: 16 }}>
          <div
            style={{
              fontWeight: "bold",
              fontSize: 15,
              color: "#222",
              marginBottom: 12,
              display: "flex",
              alignItems: "center",
              gap: 8,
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
                padding: "8px 10px",
                marginBottom: 6,
                cursor: "pointer",
                fontSize: 14,
                color: currentStyle === style ? "#0070f3" : "#555",
                background: currentStyle === style ? "#f0f8ff" : "transparent",
                borderRadius: 6,
                transition: "all 0.2s",
                fontWeight: currentStyle === style ? "600" : "normal",
              }}
            >
              <input
                type="radio"
                name="mapStyle"
                value={style}
                checked={currentStyle === style}
                onChange={(e) => setCurrentStyle(e.target.value)}
                style={{ marginRight: 10, cursor: "pointer", accentColor: "#0070f3" }}
              />
              {style === "satellite" && "🛰 "}
              {style === "streets" && "🏙 "}
              {style === "hybrid" && "🌐 "}
              {style.charAt(0).toUpperCase() + style.slice(1)}
            </label>
          ))}
        </div>

        <hr style={{ border: "none", borderTop: "1px solid #e5e5e5", margin: "16px 0" }} />

        {/* Data Layer Section */}
        <div>
          <div
            style={{
              fontWeight: "bold",
              fontSize: 15,
              color: "#222",
              marginBottom: 12,
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            📍 Data Layers
          </div>
          
          <label
            style={{
              display: "flex",
              alignItems: "center",
              padding: "8px 10px",
              cursor: "pointer",
              fontSize: 14,
              color: "#555",
              background: showGeoLayer ? "#f0fff0" : "transparent",
              borderRadius: 6,
              transition: "all 0.2s",
            }}
          >
            <input
              type="checkbox"
              checked={showGeoLayer}
              onChange={(e) => handleLayerToggle(e.target.checked)}
              style={{ marginRight: 10, cursor: "pointer", accentColor: "#10b981" }}
              disabled={isLoadingData}
            />
            <span style={{ fontWeight: showGeoLayer ? "600" : "normal" }}>
              GeoJSON Data
            </span>
          </label>

          {/* Status */}
          <div style={{ marginTop: 12, fontSize: 12, color: "#888" }}>
            {isLoadingData && (
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <div
                  style={{
                    width: 12,
                    height: 12,
                    border: "2px solid #0070f3",
                    borderTopColor: "transparent",
                    borderRadius: "50%",
                    animation: "spin 0.8s linear infinite",
                  }}
                />
                Loading data...
              </div>
            )}
            {!isLoadingData && geoData && (
              <div style={{ color: "#10b981" }}>
                ✓ {geoData.features?.length?.toLocaleString() || 0} features
              </div>
            )}
            {!isLoadingData && !geoData && (
              <div style={{ color: "#ef4444" }}>
                ✗ Failed to load data
              </div>
            )}
          </div>
        </div>

        <hr style={{ border: "none", borderTop: "1px solid #e5e5e5", margin: "16px 0" }} />

        {/* Quick Actions */}
        <div>
          <div
            style={{
              fontWeight: "bold",
              fontSize: 15,
              color: "#222",
              marginBottom: 12,
            }}
          >
            ⚡ Quick Actions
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
              transition: "all 0.2s",
            }}
            onMouseEnter={(e) => {
              if (bounds) e.currentTarget.style.background = "#0060df";
            }}
            onMouseLeave={(e) => {
              if (bounds) e.currentTarget.style.background = "#0070f3";
            }}
          >
            🎯 Zoom to Data
          </button>
        </div>
      </div>

      {/* 💬 Tooltip */}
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
            border: "1px solid rgba(255,255,255,0.2)",
          }}
        >
          <div style={{ marginBottom: 6, fontSize: 12, opacity: 0.8 }}>
            📌 Property Info
          </div>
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

      {/* CSS for spinner animation */}
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}