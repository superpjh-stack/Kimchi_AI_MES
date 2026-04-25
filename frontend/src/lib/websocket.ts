'use client';

import { io, type Socket } from 'socket.io-client';
import { useEffect, useState, useRef } from 'react';
import { useAuthStore } from '@/stores/useAuthStore';
import { useUiStore } from '@/stores/useUiStore';
import type { SensorReading, Anomaly } from '@/types';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? 'http://localhost:4000';

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    const { accessToken } = useAuthStore.getState();
    socket = io(WS_URL, {
      auth: { token: accessToken },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    socket.on('connect', () => {
      console.info('[WS] Connected:', socket?.id);
    });

    socket.on('disconnect', (reason: string) => {
      console.warn('[WS] Disconnected:', reason);
    });

    socket.on('connect_error', (err: Error) => {
      console.error('[WS] Connection error:', err.message);
    });
  }

  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

export function reconnectSocket() {
  disconnectSocket();
  return getSocket();
}

// ─── WebSocket event hooks ─────────────────────────────────────────────────

export interface SensorData {
  equipmentId: string;
  equipmentName: string;
  readings: SensorReading[];
  anomalyScore: number;
  status: 'normal' | 'caution' | 'danger';
}

export function useSensorData(equipmentIds: string[]) {
  const [sensorData, setSensorData] = useState<Record<string, SensorData>>({});

  useEffect(() => {
    const ws = getSocket();

    const handleSensorUpdate = (data: SensorData) => {
      setSensorData((prev) => ({
        ...prev,
        [data.equipmentId]: data,
      }));
    };

    ws.on('sensor:update', handleSensorUpdate);
    equipmentIds.forEach((id) => {
      ws.emit('sensor:subscribe', { equipmentId: id });
    });

    return () => {
      ws.off('sensor:update', handleSensorUpdate);
      equipmentIds.forEach((id) => {
        ws.emit('sensor:unsubscribe', { equipmentId: id });
      });
    };
  }, [equipmentIds]);

  return sensorData;
}

export function useAnomalyStream() {
  const [anomalies, setAnomalies] = useState<Anomaly[]>([]);
  const { incrementAnomalyCount } = useUiStore();

  useEffect(() => {
    const ws = getSocket();

    const handleAnomaly = (anomaly: Anomaly) => {
      setAnomalies((prev) => [anomaly, ...prev].slice(0, 50));
      incrementAnomalyCount();
    };

    ws.on('anomaly:detected', handleAnomaly);
    ws.emit('anomaly:subscribe');

    return () => {
      ws.off('anomaly:detected', handleAnomaly);
    };
  }, [incrementAnomalyCount]);

  return anomalies;
}

export function useSocket<T>(
  eventName: string,
  initialState: T,
  transform?: (data: unknown) => T
): T {
  const [data, setData] = useState<T>(initialState);
  const transformRef = useRef(transform);
  transformRef.current = transform;

  useEffect(() => {
    const ws = getSocket();

    const handler = (payload: unknown) => {
      if (transformRef.current) {
        setData(transformRef.current(payload));
      } else {
        setData(payload as T);
      }
    };

    ws.on(eventName, handler);

    return () => {
      ws.off(eventName, handler);
    };
  }, [eventName]);

  return data;
}
