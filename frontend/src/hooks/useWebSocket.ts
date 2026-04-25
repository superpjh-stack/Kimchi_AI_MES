'use client';

import { useEffect, useState, useCallback } from 'react';
import { getSocket } from '@/lib/websocket';
import type { Anomaly, SensorReading } from '@/types';

export interface WebSocketStatus {
  connected: boolean;
  reconnecting: boolean;
}

export function useWebSocketStatus(): WebSocketStatus {
  const [connected, setConnected] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);

  useEffect(() => {
    const ws = getSocket();

    const onConnect = () => {
      setConnected(true);
      setReconnecting(false);
    };
    const onDisconnect = () => setConnected(false);
    const onReconnecting = () => setReconnecting(true);
    const onReconnect = () => {
      setConnected(true);
      setReconnecting(false);
    };

    ws.on('connect', onConnect);
    ws.on('disconnect', onDisconnect);
    ws.on('reconnecting', onReconnecting);
    ws.on('reconnect', onReconnect);

    if (ws.connected) setConnected(true);

    return () => {
      ws.off('connect', onConnect);
      ws.off('disconnect', onDisconnect);
      ws.off('reconnecting', onReconnecting);
      ws.off('reconnect', onReconnect);
    };
  }, []);

  return { connected, reconnecting };
}

export interface EquipmentSensorState {
  equipmentId: string;
  readings: SensorReading[];
  lastUpdated: Date | null;
  anomalyScore: number;
  status: 'normal' | 'caution' | 'danger';
}

export function useEquipmentSensors(equipmentId: string): EquipmentSensorState {
  const [state, setState] = useState<EquipmentSensorState>({
    equipmentId,
    readings: [],
    lastUpdated: null,
    anomalyScore: 0,
    status: 'normal',
  });

  useEffect(() => {
    const ws = getSocket();

    const handler = (data: {
      equipmentId: string;
      readings: SensorReading[];
      anomalyScore: number;
      status: 'normal' | 'caution' | 'danger';
    }) => {
      if (data.equipmentId === equipmentId) {
        setState({
          equipmentId,
          readings: data.readings,
          lastUpdated: new Date(),
          anomalyScore: data.anomalyScore,
          status: data.status,
        });
      }
    };

    ws.on('sensor:update', handler);
    ws.emit('sensor:subscribe', { equipmentId });

    return () => {
      ws.off('sensor:update', handler);
      ws.emit('sensor:unsubscribe', { equipmentId });
    };
  }, [equipmentId]);

  return state;
}

export function useRealtimeAnomalies(maxItems = 10) {
  const [anomalies, setAnomalies] = useState<Anomaly[]>([]);

  const addAnomaly = useCallback((anomaly: Anomaly) => {
    setAnomalies((prev) => [anomaly, ...prev].slice(0, maxItems));
  }, [maxItems]);

  useEffect(() => {
    const ws = getSocket();
    ws.on('anomaly:detected', addAnomaly);
    ws.emit('anomaly:subscribe');

    return () => {
      ws.off('anomaly:detected', addAnomaly);
    };
  }, [addAnomaly]);

  return anomalies;
}
