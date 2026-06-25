import { io, Socket } from 'socket.io-client';
import { NoiseReading, NoiseAlert } from '../types';
import { useNoiseStore } from '../store/useNoiseStore';

const WS_URL = import.meta.env.VITE_WS_URL || 'http://localhost:5000';

class SocketService {
  private socket: Socket | null = null;

  connect(): void {
    if (this.socket?.connected) return;

    const token = localStorage.getItem('token');
    this.socket = io(WS_URL, {
      auth: { token },
      transports: ['websocket'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 10,
    });

    this.socket.on('connect', () => {
      useNoiseStore.getState().setConnected(true);
      console.log('WebSocket connected');
    });

    this.socket.on('disconnect', () => {
      useNoiseStore.getState().setConnected(false);
      console.log('WebSocket disconnected');
    });

    this.socket.on('noise:reading', (reading: NoiseReading) => {
      useNoiseStore.getState().addReading(reading);
    });

    this.socket.on('noise:alert', (alert: NoiseAlert) => {
      useNoiseStore.getState().addAlert(alert);
    });

    this.socket.on('noise:heatmap-update', (data) => {
      useNoiseStore.getState().setHeatmapData(data);
    });
  }

  disconnect(): void {
    this.socket?.disconnect();
    this.socket = null;
  }

  subscribeToArea(bounds: { north: number; south: number; east: number; west: number }): void {
    this.socket?.emit('subscribe:area', bounds);
  }

  unsubscribeFromArea(): void {
    this.socket?.emit('unsubscribe:area');
  }

  submitReading(reading: Omit<NoiseReading, 'id' | 'timestamp' | 'verified'>): void {
    this.socket?.emit('noise:submit', reading);
  }
}

export const socketService = new SocketService();
