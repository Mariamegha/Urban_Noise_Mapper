export interface NoiseReading {
  id: string;
  location: {
    type: 'Point';
    coordinates: [number, number]; // [lng, lat]
  };
  noiseLevel: number; // decibels
  source: NoiseSource;
  timestamp: string;
  userId?: string;
  verified: boolean;
}

export type NoiseSource =
  | 'traffic'
  | 'construction'
  | 'honking'
  | 'industrial'
  | 'siren'
  | 'music'
  | 'speech'
  | 'animal'
  | 'unknown';

export interface NoiseAlert {
  id: string;
  type: 'danger' | 'warning' | 'info';
  message: string;
  location: [number, number];
  noiseLevel: number;
  timestamp: string;
  acknowledged: boolean;
}

export interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

export interface HeatmapPoint {
  lat: number;
  lng: number;
  intensity: number;
}

export interface NoiseStats {
  average: number;
  peak: number;
  min: number;
  readingCount: number;
  timeRange: {
    start: string;
    end: string;
  };
  bySource: Record<NoiseSource, number>;
}

export interface User {
  id: string;
  username: string;
  email: string;
  token: string;
  reports: number;
}

export interface AudioClassification {
  source: NoiseSource;
  confidence: number;
  noiseLevel: number;
}
