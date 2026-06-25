import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  Marker,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import L from 'leaflet';
import { Box, Typography, Chip } from '@mui/material';
import { useNoiseStore } from '../store/useNoiseStore';
import { socketService } from '../services/socket';
import { noiseApi } from '../services/api';
import { NoiseReading } from '../types';
import 'leaflet/dist/leaflet.css';

interface NoiseHeatmapProps {
  timeValue: number;
}

// Color scale for noise levels
function getNoiseColor(level: number): string {
  if (level < 40) return '#4ade80'; // Green - quiet
  if (level < 60) return '#facc15'; // Yellow - moderate
  if (level < 80) return '#f97316'; // Orange - loud
  return '#ef4444'; // Red - dangerous
}

function getNoiseOpacity(level: number): number {
  return 0.4 + (level / 100) * 0.5;
}

function getNoiseRadius(level: number, zoom: number): number {
  const base = Math.max(6, Math.min(20, level / 5));
  // Scale radius with zoom
  return base * (zoom / 13);
}

// Custom user location icon
const userLocationIcon = L.divIcon({
  html: `
    <div style="position:relative;width:24px;height:24px;">
      <div style="position:absolute;inset:0;border-radius:50%;background:rgba(99,102,241,0.2);animation:ping 1.5s infinite;"></div>
      <div style="position:absolute;inset:4px;border-radius:50%;background:#6366f1;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.3);"></div>
    </div>
    <style>
      @keyframes ping { 0% { transform:scale(1);opacity:1; } 100% { transform:scale(2.5);opacity:0; } }
    </style>
  `,
  className: 'user-location-marker',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

// Map controller for bounds tracking + WebSocket subscription
function MapController() {
  const setMapView = useNoiseStore((s) => s.setMapView);
  const setReadings = useNoiseStore((s) => s.setReadings);

  // Fetch readings via REST for the current bounds, then subscribe to live updates
  const loadArea = (bounds: L.LatLngBounds) => {
    const box = {
      north: bounds.getNorth(),
      south: bounds.getSouth(),
      east: bounds.getEast(),
      west: bounds.getWest(),
    };

    noiseApi
      .getReadings(box, 1000)
      .then((res) => setReadings(res.data))
      .catch(() => {
        /* backend offline - keep existing/demo data */
      });

    socketService.subscribeToArea(box);
  };

  const map = useMapEvents({
    moveend: () => {
      const center = map.getCenter();
      const zoom = map.getZoom();
      setMapView([center.lat, center.lng], zoom);
      loadArea(map.getBounds());
    },
  });

  // Initial load + subscription
  useEffect(() => {
    loadArea(map.getBounds());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map]);

  return null;
}

// Canvas-rendered heatmap layer for performance with 1000+ points
function HeatmapLayer({ readings, zoom }: { readings: NoiseReading[]; zoom: number }) {
  return (
    <>
      {readings.map((reading) => (
        <CircleMarker
          key={reading.id}
          center={[
            reading.location.coordinates[1],
            reading.location.coordinates[0],
          ]}
          radius={getNoiseRadius(reading.noiseLevel, zoom)}
          pathOptions={{
            color: getNoiseColor(reading.noiseLevel),
            fillColor: getNoiseColor(reading.noiseLevel),
            fillOpacity: getNoiseOpacity(reading.noiseLevel),
            weight: 0,
          }}
        >
          <Popup>
            <Box sx={{ textAlign: 'center', minWidth: 120 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>
                {reading.noiseLevel.toFixed(0)} dB
              </Typography>
              <Chip
                label={reading.source}
                size="small"
                sx={{
                  bgcolor: getNoiseColor(reading.noiseLevel),
                  color: '#fff',
                  fontWeight: 600,
                  fontSize: '0.7rem',
                  mb: 0.5,
                }}
              />
              <Typography variant="caption" display="block" color="text.secondary">
                {new Date(reading.timestamp).toLocaleTimeString()}
              </Typography>
            </Box>
          </Popup>
        </CircleMarker>
      ))}
    </>
  );
}

// User location component
function UserLocation() {
  const [position, setPosition] = useState<[number, number] | null>(null);
  const [currentDb, setCurrentDb] = useState<number>(0);

  useEffect(() => {
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setPosition([pos.coords.latitude, pos.coords.longitude]);
      },
      (err) => console.error('Geolocation error:', err),
      { enableHighAccuracy: true, maximumAge: 5000 }
    );

    // Simulate current dB reading from microphone
    let animFrame: number;
    const simulateDb = () => {
      setCurrentDb(55 + Math.random() * 20);
      animFrame = requestAnimationFrame(() =>
        setTimeout(() => simulateDb(), 500)
      );
    };
    simulateDb();

    return () => {
      navigator.geolocation.clearWatch(watchId);
      cancelAnimationFrame(animFrame);
    };
  }, []);

  if (!position) return null;

  return (
    <Marker position={position} icon={userLocationIcon}>
      <Popup>
        <Box sx={{ textAlign: 'center' }}>
          <Typography variant="body2" fontWeight={600}>
            📍 You are here
          </Typography>
          <Typography variant="h6" fontWeight={700}>
            {currentDb.toFixed(0)} dB
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Current noise level
          </Typography>
        </Box>
      </Popup>
    </Marker>
  );
}

export function NoiseHeatmap({ timeValue }: NoiseHeatmapProps) {
  const { readings, mapCenter, mapZoom } = useNoiseStore();

  // Filter readings based on time slider (show readings within 2 hours of selected time)
  const filteredReadings = useMemo(() => {
    const windowMs = 2 * 60 * 60 * 1000; // 2-hour window
    return readings.filter((r) => {
      const readingTime = new Date(r.timestamp).getTime();
      return Math.abs(readingTime - timeValue) < windowMs;
    });
  }, [readings, timeValue]);

  // If no filtered readings, show all (fallback for demo)
  const displayReadings = filteredReadings.length > 0 ? filteredReadings : readings;

  return (
    <MapContainer
      center={mapCenter}
      zoom={mapZoom}
      style={{ height: '100%', width: '100%' }}
      zoomControl={true}
      preferCanvas={true} // Canvas renderer for performance
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
      />

      <MapController />
      <HeatmapLayer readings={displayReadings.slice(0, 1000)} zoom={mapZoom} />
      <UserLocation />
    </MapContainer>
  );
}
