import { query } from '../../../config/database';
import { wsEvents } from '../../../services/websocket';

export const alertsRepository = {
  async findAll({ offset, limit, severity, acknowledged }: {
    offset: number;
    limit: number;
    severity?: string;
    acknowledged?: boolean;
  }) {
    const conditions: string[] = ['al.is_deleted = FALSE'];
    const params: unknown[] = [];
    let idx = 1;

    if (severity) {
      conditions.push(`al.severity = $${idx++}`);
      params.push(severity);
    }
    if (acknowledged !== undefined) {
      if (acknowledged) {
        conditions.push('al.acknowledged_at IS NOT NULL');
      } else {
        conditions.push('al.acknowledged_at IS NULL');
      }
    }

    const where = `WHERE ${conditions.join(' AND ')}`;

    const countResult = await query<{ count: string }>(
      `SELECT COUNT(*) FROM anomaly_log al ${where}`,
      params
    );

    const dataParams = [...params, limit, offset];
    const dataResult = await query(
      `SELECT al.*, e.equipment_name,
              u.full_name AS acknowledged_by_name
       FROM anomaly_log al
       LEFT JOIN equipment e ON e.equipment_id = al.equipment_id
       LEFT JOIN users u ON u.user_id = al.acknowledged_by
       ${where}
       ORDER BY al.detected_at DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      dataParams
    );

    return {
      data: dataResult.rows,
      total: parseInt(countResult.rows[0].count, 10),
    };
  },

  async findById(id: string) {
    const result = await query(
      `SELECT al.*, e.equipment_name, u.full_name AS acknowledged_by_name
       FROM anomaly_log al
       LEFT JOIN equipment e ON e.equipment_id = al.equipment_id
       LEFT JOIN users u ON u.user_id = al.acknowledged_by
       WHERE al.anomaly_id = $1 AND al.is_deleted = FALSE`,
      [id]
    );
    return result.rows[0] || null;
  },

  async create(data: {
    anomalyType: 'SENSOR' | 'QUALITY' | 'PROCESS' | 'EQUIPMENT' | 'HACCP';
    equipmentId?: string;
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    title: string;
    description: string;
    sensorData?: Record<string, unknown>;
    detectedAt?: string;
  }) {
    const result = await query(
      `INSERT INTO anomaly_log
         (anomaly_type, equipment_id, severity, title, description, sensor_data, detected_at)
       VALUES ($1, $2, $3, $4, $5, $6, COALESCE($7::timestamptz, NOW()))
       RETURNING *`,
      [
        data.anomalyType,
        data.equipmentId ?? null,
        data.severity,
        data.title,
        data.description,
        data.sensorData ? JSON.stringify(data.sensorData) : '{}',
        data.detectedAt ?? null,
      ]
    );

    const alert = result.rows[0];

    wsEvents.anomalyDetected({
      id: alert.anomaly_id,
      severity: alert.severity,
      title: alert.title,
      description: alert.description,
      detectedAt: alert.detected_at,
    });

    return alert;
  },

  async acknowledge(id: string, userId: string) {
    const result = await query(
      `UPDATE anomaly_log
       SET acknowledged_at = NOW(), acknowledged_by = $1, status = 'ACKNOWLEDGED', updated_at = NOW()
       WHERE anomaly_id = $2 AND is_deleted = FALSE
       RETURNING *`,
      [userId, id]
    );
    return result.rows[0] || null;
  },
};
