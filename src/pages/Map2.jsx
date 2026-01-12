import React, { useState, useEffect, useRef } from 'react';
import { Map, View } from 'ol';
import { Tile as TileLayer } from 'ol/layer';
import { OSM, XYZ } from 'ol/source';
import { Vector as VectorLayer } from 'ol/layer';
import { Vector as VectorSource } from 'ol/source';
import { Fill, Stroke, Style, Circle as CircleStyle } from 'ol/style';
import { fromLonLat } from 'ol/proj';
import { ScaleLine, FullScreen, ZoomSlider } from 'ol/control';
import GeoJSON from 'ol/format/GeoJSON';
import { Upload, MapPin, Satellite } from 'lucide-react';
import 'ol/ol.css';

const GeoJSONViewer = () => {
  const [map, setMap] = useState(null);
  const [vectorLayer, setVectorLayer] = useState(null);
  const [activeBaseMap, setActiveBaseMap] = useState('osm');
  const [featureCount, setFeatureCount] = useState(0);
  const [hoverInfo, setHoverInfo] = useState(null);
  const [clickedFeature, setClickedFeature] = useState(null);
  const mapElement = useRef(null);
  const fileInputRef = useRef(null);
  const popupRef = useRef(null);

  const defaultStyle = new Style({
    fill: new Fill({
      color: 'rgba(33, 150, 243, 0.4)',
    }),
    stroke: new Stroke({
      color: '#2196F3',
      width: 3,
    }),
    image: new CircleStyle({
      radius: 7,
      fill: new Fill({
        color: '#2196F3',
      }),
      stroke: new Stroke({
        color: '#ffffff',
        width: 2,
      }),
    }),
  });

  const hoverStyle = new Style({
    fill: new Fill({
      color: 'rgba(255, 152, 0, 0.4)',
    }),
    stroke: new Stroke({
      color: '#FF9800',
      width: 4,
    }),
    image: new CircleStyle({
      radius: 9,
      fill: new Fill({
        color: '#FF9800',
      }),
      stroke: new Stroke({
        color: '#ffffff',
        width: 2,
      }),
    }),
  });

  useEffect(() => {
    const vectorSource = new VectorSource();
    const vectorLayerInstance = new VectorLayer({
      source: vectorSource,
      style: defaultStyle,
    });

    const osmLayer = new TileLayer({
      source: new OSM(),
      visible: true,
      name: 'osm',
    });

    const satelliteLayer = new TileLayer({
      source: new XYZ({
        url: 'https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
        maxZoom: 20,
      }),
      visible: false,
      name: 'satellite',
    });

    const initialMap = new Map({
      target: mapElement.current,
      layers: [osmLayer, satelliteLayer, vectorLayerInstance],
      view: new View({
        center: fromLonLat([0, 0]),
        zoom: 2,
      }),
      controls: [
        new FullScreen(),
        new ScaleLine(),
        new ZoomSlider(),
      ],
    });

    setMap(initialMap);
    setVectorLayer(vectorLayerInstance);

    // Hover interaction
    initialMap.on('pointermove', (evt) => {
      const pixel = initialMap.getEventPixel(evt.originalEvent);
      const feature = initialMap.forEachFeatureAtPixel(pixel, (feature) => feature);

      if (feature) {
        const properties = feature.getProperties();
        delete properties.geometry;
        
        setHoverInfo({
          x: evt.originalEvent.clientX,
          y: evt.originalEvent.clientY,
          properties: properties,
        });
        
        feature.setStyle(hoverStyle);
        initialMap.getTargetElement().style.cursor = 'pointer';
      } else {
        setHoverInfo(null);
        initialMap.getTargetElement().style.cursor = '';
        
        vectorLayerInstance.getSource().getFeatures().forEach(f => {
          f.setStyle(undefined);
        });
      }
    });

    // Click interaction
    initialMap.on('click', (evt) => {
      const pixel = initialMap.getEventPixel(evt.originalEvent);
      const feature = initialMap.forEachFeatureAtPixel(pixel, (feature) => feature);

      if (feature) {
        const properties = feature.getProperties();
        const geometry = properties.geometry;
        delete properties.geometry;
        
        setClickedFeature({
          type: 'Feature',
          geometry: {
            type: geometry.getType(),
            coordinates: geometry.getCoordinates(),
          },
          properties: properties,
        });
      }
    });

    return () => initialMap.setTarget(undefined);
  }, []);

  const loadGeoJSON = (geojsonData) => {
    if (!vectorLayer) return;

    try {
      const geojsonFormat = new GeoJSON();
      const features = geojsonFormat.readFeatures(geojsonData, {
        dataProjection: 'EPSG:4326',
        featureProjection: 'EPSG:3857',
      });

      vectorLayer.getSource().clear();
      vectorLayer.getSource().addFeatures(features);
      setFeatureCount(features.length);

      if (features.length > 0) {
        const extent = vectorLayer.getSource().getExtent();
        map.getView().fit(extent, {
          padding: [50, 50, 50, 50],
          duration: 1000,
        });
      }
    } catch (error) {
      alert('Error loading GeoJSON: ' + error.message);
      console.error(error);
    }
  };

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const geojson = JSON.parse(e.target.result);
        loadGeoJSON(geojson);
      } catch (error) {
        alert('Invalid GeoJSON file');
        console.error(error);
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const toggleBaseMap = (baseMapType) => {
    if (map) {
      map.getLayers().forEach((layer) => {
        if (layer.get('name') === 'osm') {
          layer.setVisible(baseMapType === 'osm');
        } else if (layer.get('name') === 'satellite') {
          layer.setVisible(baseMapType === 'satellite');
        }
      });
      setActiveBaseMap(baseMapType);
    }
  };

  const clearMap = () => {
    if (vectorLayer) {
      vectorLayer.getSource().clear();
      setFeatureCount(0);
      setHoverInfo(null);
      setClickedFeature(null);
    }
  };

  return (
    <div className="relative w-full h-screen">
      <div ref={mapElement} className="w-full h-full" />
      
      {/* Upload Controls */}
      <div className="absolute top-4 left-4 bg-white p-4 rounded-lg shadow-lg">
        <div className="text-sm font-semibold mb-3">GeoJSON Viewer</div>
        
        <button
          onClick={() => fileInputRef.current?.click()}
          className="w-full p-2 rounded bg-blue-500 text-white hover:bg-blue-600 flex items-center justify-center gap-2 mb-2"
        >
          <Upload size={18} />
          Load GeoJSON
        </button>
        
        <input
          ref={fileInputRef}
          type="file"
          accept=".geojson,.json"
          onChange={handleFileUpload}
          className="hidden"
        />

        <button
          onClick={clearMap}
          className="w-full p-2 rounded bg-red-500 text-white hover:bg-red-600"
        >
          Clear Map
        </button>

        <div className="mt-3 text-xs text-gray-600">
          Features: {featureCount}
        </div>
      </div>

      {/* Base Map Toggle */}
      <div className="absolute top-4 right-4 flex gap-2 bg-white p-3 rounded-lg shadow-lg">
        <button
          onClick={() => toggleBaseMap('osm')}
          className={`p-2 rounded ${
            activeBaseMap === 'osm' ? 'bg-blue-500 text-white' : 'bg-gray-100 hover:bg-gray-200'
          }`}
          title="Street Map"
        >
          <MapPin size={20} />
        </button>
        <button
          onClick={() => toggleBaseMap('satellite')}
          className={`p-2 rounded ${
            activeBaseMap === 'satellite' ? 'bg-blue-500 text-white' : 'bg-gray-100 hover:bg-gray-200'
          }`}
          title="Satellite"
        >
          <Satellite size={20} />
        </button>
      </div>

      {/* Hover Tooltip */}
      {hoverInfo && (
        <div
          className="absolute bg-white text-black text-xs p-2 rounded shadow-lg pointer-events-none z-50"
          style={{
            left: `${hoverInfo.x + 10}px`,
            top: `${hoverInfo.y + 10}px`,
            maxWidth: '200px',
          }}
        >
          {Object.entries(hoverInfo.properties).slice(0, 3).map(([key, value]) => (
            <div key={key} className="mb-1">
              <span className="font-semibold">{key}:</span> {String(value)}
            </div>
          ))}
          {Object.keys(hoverInfo.properties).length > 3 && (
            <div className="text-gray-400 italic">Click for more...</div>
          )}
        </div>
      )}

      {/* Click Popup - Full JSON */}
      {clickedFeature && (
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-white rounded-lg shadow-2xl z-50 max-w-2xl max-h-96 overflow-hidden flex flex-col">
          <div className="bg-blue-500 text-white p-3 flex justify-between items-center">
            <h3 className="font-semibold">Feature Details</h3>
            <button
              onClick={() => setClickedFeature(null)}
              className="text-white hover:text-gray-200 text-xl font-bold"
            >
              ×
            </button>
          </div>
          <div className="overflow-auto p-4 flex-1">
            <pre className="text-xs bg-gray-100 p-3 rounded overflow-x-auto">
              {JSON.stringify(clickedFeature, null, 2)}
            </pre>
          </div>
          <div className="p-3 bg-gray-50 border-t flex justify-end gap-2">
            <button
              onClick={() => {
                navigator.clipboard.writeText(JSON.stringify(clickedFeature, null, 2));
                alert('Copied to clipboard!');
              }}
              className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 text-sm"
            >
              Copy JSON
            </button>
            <button
              onClick={() => setClickedFeature(null)}
              className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 text-sm"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Backdrop for popup */}
      {clickedFeature && (
        <div
          className="absolute inset-0 bg-black bg-opacity-50 z-40"
          onClick={() => setClickedFeature(null)}
        />
      )}
    </div>
  );
};

export default GeoJSONViewer;