import { useEffect, useRef, useCallback } from 'react';
import { socketService } from '../services/socket';
import { useNoiseStore } from '../store/useNoiseStore';

/**
 * Hook for managing WebSocket connection lifecycle and area subscriptions.
 */
export function useWebSocket() {
  const isConnected = useNoiseStore((s) => s.isConnected);
  const mapCenter = useNoiseStore((s) => s.mapCenter);
  const reconnectAttempts = useRef(0);

  useEffect(() => {
    socketService.connect();

    return () => {
      socketService.disconnect();
    };
  }, []);

  const subscribeToArea = useCallback(
    (bounds: { north: number; south: number; east: number; west: number }) => {
      socketService.subscribeToArea(bounds);
    },
    []
  );

  const unsubscribeFromArea = useCallback(() => {
    socketService.unsubscribeFromArea();
  }, []);

  return {
    isConnected,
    subscribeToArea,
    unsubscribeFromArea,
  };
}
