import mqtt, { MqttClient } from 'mqtt';
import { config } from '../config/env';
import { logger } from '../config/logger';
import { wsEvents } from './websocket';
import { notificationService } from './notification';

interface SensorPayload {
  equipmentId: string;
  equipmentCode: string;
  sensorType: string;
  value: number;
  unit: string;
  timestamp: string;
}

let client: MqttClient | null = null;

// HACCP 임계값 정의 (CCP 기준)
const THRESHOLDS: Record<string, { min?: number; max: number; severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' }> = {
  salinity:    { min: 1.5, max: 3.0, severity: 'HIGH' },      // CCP-1: 1.5~3.0%
  ph:          { min: 4.0, max: 5.5, severity: 'HIGH' },      // CCP-2: 4.0~5.5
  temperature: { min: 0,   max: 5.0, severity: 'CRITICAL' },  // CCP-3: 0~5°C
  coliform:    { max: 10,            severity: 'CRITICAL' },   // CCP-4: 0~10 CFU/g
};

function checkThreshold(sensorType: string, value: number) {
  const rule = THRESHOLDS[sensorType.toLowerCase()];
  if (!rule) return null;

  const exceeded =
    (rule.min !== undefined && value < rule.min) ||
    value > rule.max;

  return exceeded ? rule.severity : null;
}

export function setupMqtt(): void {
  if (!config.MQTT_URL) {
    logger.info('MQTT_URL not configured — MQTT service disabled');
    return;
  }

  const options: mqtt.IClientOptions = {
    clientId: `kkotsuni-mes-${Date.now()}`,
    clean: true,
    reconnectPeriod: 5000,
    connectTimeout: 10000,
  };

  if (config.MQTT_USERNAME) {
    options.username = config.MQTT_USERNAME;
    options.password = config.MQTT_PASSWORD;
  }

  client = mqtt.connect(config.MQTT_URL, options);

  client.on('connect', () => {
    logger.info('MQTT connected', { url: config.MQTT_URL });

    const topic = `${config.MQTT_SENSOR_TOPIC_PREFIX}/+/+`;
    client!.subscribe(topic, { qos: 1 }, (err) => {
      if (err) {
        logger.error('MQTT subscribe failed', { topic, err: err.message });
      } else {
        logger.info('MQTT subscribed', { topic });
      }
    });
  });

  client.on('message', async (topic: string, message: Buffer) => {
    try {
      const payload = JSON.parse(message.toString()) as SensorPayload;
      logger.debug('MQTT message received', { topic, equipmentId: payload.equipmentId });

      // WebSocket으로 실시간 센서 데이터 전파
      wsEvents.equipmentSensor({
        equipmentId: payload.equipmentId,
        equipmentCode: payload.equipmentCode,
        sensorType: payload.sensorType,
        value: payload.value,
        unit: payload.unit,
        timestamp: payload.timestamp,
      });

      // HACCP 임계값 초과 시 알람 생성
      const severity = checkThreshold(payload.sensorType, payload.value);
      if (severity) {
        await notificationService.createSensorAlert({
          equipmentId: payload.equipmentId,
          severity,
          sensorType: payload.sensorType,
          measuredValue: payload.value,
          thresholdValue: THRESHOLDS[payload.sensorType.toLowerCase()]?.max,
          description: `${payload.equipmentCode} - ${payload.sensorType} 이상: ${payload.value}${payload.unit}`,
        });
      }
    } catch (err) {
      logger.warn('MQTT message parse failed', { topic, err: (err as Error).message });
    }
  });

  client.on('error', (err) => {
    logger.error('MQTT error', { err: err.message });
  });

  client.on('reconnect', () => {
    logger.info('MQTT reconnecting...');
  });

  client.on('close', () => {
    logger.info('MQTT connection closed');
  });
}

export function publishSensorData(
  equipmentId: string,
  equipmentCode: string,
  sensorType: string,
  value: number,
  unit: string
): void {
  if (!client || !client.connected) return;

  const payload: SensorPayload = {
    equipmentId,
    equipmentCode,
    sensorType,
    value,
    unit,
    timestamp: new Date().toISOString(),
  };

  const topic = `${config.MQTT_SENSOR_TOPIC_PREFIX}/${equipmentId}/${sensorType}`;
  client.publish(topic, JSON.stringify(payload), { qos: 1 });
}

export function closeMqtt(): void {
  if (client) {
    client.end();
    client = null;
    logger.info('MQTT disconnected');
  }
}
