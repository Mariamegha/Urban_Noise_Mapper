import axios from 'axios';
import { NoiseReading, NoiseStats, MapBounds, User } from '../types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: { 'Content-Type': 'application/json' },
});

// Attach token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth
export const authApi = {
  login: (email: string, password: string) =>
    api.post<User>('/auth/login', { email, password }),

  register: (username: string, email: string, password: string) =>
    api.post<User>('/auth/register', { username, email, password }),

  getProfile: () => api.get<User>('/auth/profile'),
};

// Noise readings
export const noiseApi = {
  getReadings: (bounds: MapBounds, limit = 500) =>
    api.get<NoiseReading[]>('/noise/readings', {
      params: { ...bounds, limit },
    }),

  getHeatmap: (bounds: MapBounds, resolution = 50) =>
    api.get('/noise/heatmap', {
      params: { ...bounds, resolution },
    }),

  submitReading: (data: {
    latitude: number;
    longitude: number;
    noiseLevel: number;
    source: string;
    audioBlob?: Blob;
  }) => {
    const formData = new FormData();
    formData.append('latitude', data.latitude.toString());
    formData.append('longitude', data.longitude.toString());
    formData.append('noiseLevel', data.noiseLevel.toString());
    formData.append('source', data.source);
    if (data.audioBlob) {
      formData.append('audio', data.audioBlob, 'recording.wav');
    }
    return api.post<NoiseReading>('/noise/readings', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  getStats: (bounds: MapBounds) =>
    api.get<NoiseStats>('/noise/stats', { params: bounds }),

  classifyAudio: (audioBlob: Blob) => {
    const formData = new FormData();
    formData.append('audio', audioBlob, 'recording.wav');
    return api.post<{
      source: string;
      confidence: number;
      noiseLevel: number;
      allScores?: Record<string, number>;
    }>('/noise/classify', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

// Alerts
export const alertApi = {
  getAlerts: () => api.get('/alerts'),
  acknowledgeAlert: (id: string) => api.patch(`/alerts/${id}/acknowledge`),
  getSubscriptions: () => api.get('/alerts/subscriptions'),
  subscribe: (area: MapBounds, threshold: number) =>
    api.post('/alerts/subscriptions', { area, threshold }),
};

export default api;
