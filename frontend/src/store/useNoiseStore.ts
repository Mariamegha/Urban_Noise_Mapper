import { create } from 'zustand';
import { NoiseReading, NoiseAlert, HeatmapPoint, NoiseStats } from '../types';

interface NoiseState {
  readings: NoiseReading[];
  heatmapData: HeatmapPoint[];
  alerts: NoiseAlert[];
  stats: NoiseStats | null;
  isRecording: boolean;
  isConnected: boolean;
  selectedReading: NoiseReading | null;
  mapCenter: [number, number];
  mapZoom: number;

  // Actions
  addReading: (reading: NoiseReading) => void;
  setReadings: (readings: NoiseReading[]) => void;
  setHeatmapData: (data: HeatmapPoint[]) => void;
  addAlert: (alert: NoiseAlert) => void;
  acknowledgeAlert: (id: string) => void;
  setStats: (stats: NoiseStats) => void;
  setRecording: (recording: boolean) => void;
  setConnected: (connected: boolean) => void;
  setSelectedReading: (reading: NoiseReading | null) => void;
  setMapView: (center: [number, number], zoom: number) => void;
}

export const useNoiseStore = create<NoiseState>((set) => ({
  readings: [],
  heatmapData: [],
  alerts: [],
  stats: null,
  isRecording: false,
  isConnected: false,
  selectedReading: null,
  mapCenter: [12.9716, 77.5946], // Bangalore default
  mapZoom: 12,

  addReading: (reading) =>
    set((state) => ({
      readings: [reading, ...state.readings].slice(0, 1000),
    })),

  setReadings: (readings) => set({ readings }),

  setHeatmapData: (data) => set({ heatmapData: data }),

  addAlert: (alert) =>
    set((state) => ({
      alerts: [alert, ...state.alerts].slice(0, 50),
    })),

  acknowledgeAlert: (id) =>
    set((state) => ({
      alerts: state.alerts.map((a) =>
        a.id === id ? { ...a, acknowledged: true } : a
      ),
    })),

  setStats: (stats) => set({ stats }),

  setRecording: (recording) => set({ isRecording: recording }),

  setConnected: (connected) => set({ isConnected: connected }),

  setSelectedReading: (reading) => set({ selectedReading: reading }),

  setMapView: (center, zoom) => set({ mapCenter: center, mapZoom: zoom }),
}));
