import { query } from '../../../config/database';

export const dashboardRepository = {
  async getKpis(date: string) {
    const [prod, qual, anom, stock] = await Promise.all([
      query(
        `WITH today AS (
           SELECT COALESCE(SUM(actual_qty), 0) AS actual,
                  COALESCE(SUM(planned_qty), 0) AS planned,
                  COALESCE(MIN(unit), 'kg') AS unit
           FROM production_result WHERE DATE(start_dt) = $1 AND is_deleted = FALSE
         ),
         prev AS (
           SELECT COALESCE(SUM(actual_qty), 0) AS actual
           FROM production_result WHERE DATE(start_dt) = $1::date - 1 AND is_deleted = FALSE
         )
         SELECT t.actual, t.planned, t.unit, p.actual AS prev_actual FROM today t, prev p`,
        [date]
      ),
      query(
        `WITH tw AS (
           SELECT COUNT(*) FILTER (WHERE overall_result = 'PASS') AS pass, COUNT(*) AS total
           FROM inspection
           WHERE inspect_date >= $1::date - 6 AND inspect_date < $1::date + 1 AND is_deleted = FALSE
         ),
         lw AS (
           SELECT COUNT(*) FILTER (WHERE overall_result = 'PASS') AS pass, COUNT(*) AS total
           FROM inspection
           WHERE inspect_date >= $1::date - 13 AND inspect_date < $1::date - 6 AND is_deleted = FALSE
         )
         SELECT tw.pass AS tw_pass, tw.total AS tw_total, lw.pass AS lw_pass, lw.total AS lw_total
         FROM tw, lw`,
        [date]
      ),
      query(
        `WITH today AS (
           SELECT COUNT(*) AS cnt,
                  COUNT(*) FILTER (WHERE severity = 'CRITICAL') AS critical
           FROM anomaly_log WHERE DATE(detected_at) = $1 AND is_deleted = FALSE
         ),
         prev AS (
           SELECT COUNT(*) AS cnt FROM anomaly_log
           WHERE DATE(detected_at) = $1::date - 1 AND is_deleted = FALSE
         )
         SELECT t.cnt, t.critical, p.cnt AS prev_cnt FROM today t, prev p`,
        [date]
      ),
      query(
        `SELECT item_name FROM v_inventory_status
         WHERE expiry_alert = 'CRITICAL'
         ORDER BY days_to_expiry ASC NULLS LAST LIMIT 10`
      ),
    ]);

    const p = prod.rows[0];
    const q = qual.rows[0];
    const a = anom.rows[0];

    const todayActual = parseFloat(p?.actual ?? 0);
    const prevActual = parseFloat(p?.prev_actual ?? 0);
    const productionTrend =
      prevActual > 0 ? Math.round(((todayActual - prevActual) / prevActual) * 1000) / 10 : 0;

    const twPass = parseInt(q?.tw_pass ?? '0', 10);
    const twTotal = parseInt(q?.tw_total ?? '0', 10);
    const lwPass = parseInt(q?.lw_pass ?? '0', 10);
    const lwTotal = parseInt(q?.lw_total ?? '0', 10);
    const thisWeekRate = twTotal > 0 ? Math.round((twPass / twTotal) * 1000) / 10 : 0;
    const lastWeekRate = lwTotal > 0 ? Math.round((lwPass / lwTotal) * 1000) / 10 : 0;

    const todayCnt = parseInt(a?.cnt ?? '0', 10);
    const prevCnt = parseInt(a?.prev_cnt ?? '0', 10);

    return {
      todayProduction: {
        value: todayActual,
        unit: p?.unit ?? 'kg',
        trend: productionTrend,
        previousValue: prevActual,
      },
      qualityPassRate: {
        value: thisWeekRate,
        trend: Math.round((thisWeekRate - lastWeekRate) * 10) / 10,
        previousValue: lastWeekRate,
      },
      anomalyCount: {
        value: todayCnt,
        trend: todayCnt - prevCnt,
        criticalCount: parseInt(a?.critical ?? '0', 10),
      },
      lowStockCount: {
        value: stock.rows.length,
        items: stock.rows.map((r: { item_name: string }) => r.item_name),
      },
    };
  },

  async getInventoryComposition() {
    const result = await query(
      `SELECT
         item_type,
         item_name AS name,
         SUM(quantity) AS value
       FROM v_inventory_status
       GROUP BY item_type, item_name
       ORDER BY value DESC
       LIMIT 20`
    );

    const total = result.rows.reduce(
      (sum: number, r: { value: string }) => sum + parseFloat(r.value),
      0
    );

    return result.rows.map((r: { item_type: string; name: string; value: string }) => ({
      name: r.name,
      type: r.item_type,
      value: parseFloat(r.value),
      percentage: total > 0 ? Math.round((parseFloat(r.value) / total) * 1000) / 10 : 0,
    }));
  },

  async getAnomalyTimeline(hours: number) {
    const result = await query(
      `SELECT
         al.detected_at AS timestamp,
         al.severity,
         COALESCE(e.equipment_name, '미상') AS equipment_name,
         1 AS count
       FROM anomaly_log al
       LEFT JOIN equipment e ON e.equipment_id = al.equipment_id
       WHERE al.detected_at >= NOW() - ($1 || ' hours')::interval
         AND al.is_deleted = FALSE
       ORDER BY al.detected_at DESC
       LIMIT 50`,
      [hours]
    );

    return result.rows.map((r: {
      timestamp: string; severity: string; equipment_name: string; count: number;
    }) => ({
      timestamp: r.timestamp,
      severity: r.severity,
      equipmentName: r.equipment_name,
      count: r.count,
    }));
  },

  async getProductionTrend(days: number) {
    const result = await query(
      `SELECT
         DATE(pr.start_dt) AS date,
         COALESCE(SUM(pr.planned_qty), 0) AS planned,
         COALESCE(SUM(pr.actual_qty), 0) AS actual,
         COALESCE(SUM(pr.actual_qty) - SUM(pr.defect_qty), 0) AS good_qty
       FROM production_result pr
       WHERE pr.start_dt >= NOW() - ($1 || ' days')::interval
         AND pr.is_deleted = FALSE
       GROUP BY DATE(pr.start_dt)
       ORDER BY date ASC`,
      [days]
    );

    return result.rows.map((r: {
      date: string; planned: string; actual: string; good_qty: string;
    }) => ({
      date: r.date,
      planned: parseFloat(r.planned),
      actual: parseFloat(r.actual),
      goodQty: parseFloat(r.good_qty),
    }));
  },

  async getRecentActivity() {
    const result = await query(
      `(SELECT 'receiving' AS type, receiving_no AS ref, status, created_at FROM receiving ORDER BY created_at DESC LIMIT 5)
       UNION ALL
       (SELECT 'shipment' AS type, shipment_no AS ref, status, created_at FROM shipment ORDER BY created_at DESC LIMIT 5)
       ORDER BY created_at DESC LIMIT 10`
    );
    return result.rows;
  },
};
