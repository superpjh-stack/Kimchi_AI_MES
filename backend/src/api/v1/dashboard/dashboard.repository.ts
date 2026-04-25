import { query } from '../../../config/database';

export const dashboardRepository = {
  async getKpis(date: string) {
    // Try view first, fall back to direct query
    const result = await query(
      `SELECT * FROM v_production_kpi_daily WHERE plan_date = $1`,
      [date]
    );
    return result.rows[0] || null;
  },

  async getInventoryStatus() {
    const result = await query(
      `SELECT
         COUNT(*) FILTER (WHERE current_qty <= min_stock_qty) as low_stock_count,
         COUNT(*) as total_items,
         json_agg(
           json_build_object(
             'item_id', item_id,
             'item_name', item_name,
             'item_code', item_code,
             'current_qty', current_qty,
             'min_stock_qty', min_stock_qty,
             'unit', unit
           )
         ) FILTER (WHERE current_qty <= min_stock_qty) as low_stock_items
       FROM v_inventory_status`,
      []
    );
    return result.rows[0];
  },

  async getAnomalyStats(days: number) {
    const result = await query(
      `SELECT
         severity,
         COUNT(*) as count,
         COUNT(*) FILTER (WHERE acknowledged_at IS NULL) as unacknowledged
       FROM anomaly_log
       WHERE detected_at >= NOW() - INTERVAL '${days} days'
       GROUP BY severity
       ORDER BY CASE severity WHEN 'CRITICAL' THEN 1 WHEN 'HIGH' THEN 2 WHEN 'MEDIUM' THEN 3 ELSE 4 END`,
      []
    );
    return result.rows;
  },

  async getProductionTrend(days: number) {
    const result = await query(
      `SELECT
         DATE(pr.created_at) as date,
         SUM(pr.produced_qty) as total_produced,
         SUM(pr.defect_qty) as total_defect,
         COUNT(DISTINCT pr.plan_id) as plans_completed
       FROM production_result pr
       WHERE pr.created_at >= NOW() - INTERVAL '${days} days'
       GROUP BY DATE(pr.created_at)
       ORDER BY date ASC`,
      []
    );
    return result.rows;
  },

  async getRecentActivity() {
    const result = await query(
      `(SELECT 'receiving' as type, receiving_no as ref, status, created_at FROM receiving ORDER BY created_at DESC LIMIT 5)
       UNION ALL
       (SELECT 'shipment' as type, shipment_no as ref, status, created_at FROM shipment ORDER BY created_at DESC LIMIT 5)
       ORDER BY created_at DESC LIMIT 10`,
      []
    );
    return result.rows;
  },
};
