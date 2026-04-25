import { logger } from '../config/logger';
import { wsEvents } from './websocket';
import { query } from '../config/database';

export interface SensorAlertPayload {
  equipmentId: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  sensorType: string;
  measuredValue: number;
  thresholdValue?: number;
  description?: string;
}

export interface AnomalyAlertPayload {
  equipmentId: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  title: string;
  description: string;
  sensorData?: Record<string, number>;
  score?: number;
}

export const notificationService = {
  async createSensorAlert(payload: SensorAlertPayload): Promise<void> {
    try {
      const title = `${payload.sensorType} 센서 이상 감지`;
      const description = payload.description
        ?? `${payload.sensorType} 측정값: ${payload.measuredValue}${payload.thresholdValue !== undefined ? ` (기준: ${payload.thresholdValue})` : ''}`;

      const result = await query(
        `INSERT INTO anomaly_log
           (anomaly_type, equipment_id, severity, title, description, sensor_data, detected_at)
         VALUES ('SENSOR', $1, $2, $3, $4, $5, NOW())
         RETURNING anomaly_id, severity, title, description, detected_at`,
        [
          payload.equipmentId,
          payload.severity,
          title,
          description,
          JSON.stringify({
            sensorType: payload.sensorType,
            measuredValue: payload.measuredValue,
            thresholdValue: payload.thresholdValue,
          }),
        ]
      );

      const alert = result.rows[0];

      wsEvents.anomalyDetected({
        id: alert.anomaly_id,
        severity: alert.severity,
        title: alert.title,
        description: alert.description,
        sensorType: payload.sensorType,
        measuredValue: payload.measuredValue,
        equipmentId: payload.equipmentId,
        detectedAt: alert.detected_at,
      });

      if (payload.severity === 'HIGH' || payload.severity === 'CRITICAL') {
        wsEvents.dashboardKpi({ type: 'anomaly_count_changed' });
      }

      logger.warn('Sensor alert created', {
        severity: payload.severity,
        sensorType: payload.sensorType,
        value: payload.measuredValue,
      });
    } catch (err) {
      logger.error('Failed to create sensor alert', { err: (err as Error).message });
    }
  },

  async createAnomalyAlert(payload: AnomalyAlertPayload): Promise<string | null> {
    try {
      const result = await query(
        `INSERT INTO anomaly_log
           (anomaly_type, equipment_id, severity, title, description, sensor_data, detected_at)
         VALUES ('EQUIPMENT', $1, $2, $3, $4, $5, NOW())
         RETURNING anomaly_id, severity, title, description, detected_at`,
        [
          payload.equipmentId,
          payload.severity,
          payload.title,
          payload.description,
          payload.sensorData
            ? JSON.stringify({ ...payload.sensorData, confidence_score: payload.score })
            : '{}',
        ]
      );

      const alert = result.rows[0];

      wsEvents.anomalyDetected({
        id: alert.anomaly_id,
        severity: alert.severity,
        title: alert.title,
        description: alert.description,
        equipmentId: payload.equipmentId,
        detectedAt: alert.detected_at,
        score: payload.score,
      });

      if (payload.severity === 'HIGH' || payload.severity === 'CRITICAL') {
        wsEvents.dashboardKpi({ type: 'anomaly_count_changed' });
      }

      logger.warn('Anomaly alert created', {
        severity: payload.severity,
        equipmentId: payload.equipmentId,
        score: payload.score,
      });

      return String(alert.anomaly_id);
    } catch (err) {
      logger.error('Failed to create anomaly alert', { err: (err as Error).message });
      return null;
    }
  },

  async notifyInventoryLow(items: Array<{ itemId: string; itemName: string; currentQty: number; minQty: number }>): Promise<void> {
    if (items.length === 0) return;

    wsEvents.inventoryLow({
      type: 'low_stock',
      items: items.map((i) => ({
        itemId: i.itemId,
        itemName: i.itemName,
        currentQty: i.currentQty,
        minQty: i.minQty,
      })),
      timestamp: new Date().toISOString(),
    });

    logger.info('Inventory low stock notification sent', { count: items.length });
  },

  async notifyProductionUpdate(type: string, data: unknown): Promise<void> {
    wsEvents.productionUpdate({ type, data, timestamp: new Date().toISOString() });
  },
};
