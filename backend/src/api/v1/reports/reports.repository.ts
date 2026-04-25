import { query } from '../../../config/database';

export const reportsRepository = {
  async getDailyReport(date: string) {
    const [production, quality, inventory] = await Promise.all([
      query(
        `SELECT
           COUNT(DISTINCT pp.id) as total_plans,
           COUNT(DISTINCT pr.id) as completed_results,
           COALESCE(SUM(pr.produced_qty), 0) as total_produced,
           COALESCE(SUM(pr.defect_qty), 0) as total_defect,
           ROUND(
             CASE WHEN SUM(pr.produced_qty) > 0
               THEN (1 - SUM(pr.defect_qty) / SUM(pr.produced_qty)) * 100
               ELSE 100
             END, 2
           ) as yield_rate
         FROM production_plan pp
         LEFT JOIN production_result pr ON pr.plan_id = pp.id AND DATE(pr.created_at) = $1
         WHERE pp.planned_date = $1`,
        [date]
      ),

      query(
        `SELECT
           COUNT(*) as total_inspections,
           COUNT(*) FILTER (WHERE result = 'PASS') as passed,
           COUNT(*) FILTER (WHERE result = 'FAIL') as failed,
           ROUND(AVG(ph_value)::numeric, 2) as avg_ph,
           ROUND(AVG(salinity)::numeric, 2) as avg_salinity
         FROM quality_inspection
         WHERE inspection_date = $1`,
        [date]
      ),

      query(
        `SELECT
           COUNT(*) as total_items,
           COUNT(*) FILTER (WHERE current_qty <= min_stock_qty) as low_stock_count,
           COUNT(*) FILTER (WHERE current_qty = 0) as out_of_stock_count
         FROM v_inventory_status`,
        []
      ),
    ]);

    return {
      date,
      production: production.rows[0],
      quality: quality.rows[0],
      inventory: inventory.rows[0],
    };
  },

  async getMonthlyReport(year: number, month: number) {
    const dateFrom = `${year}-${String(month).padStart(2, '0')}-01`;
    const dateTo = new Date(year, month, 0).toISOString().split('T')[0];

    const [production, quality, receiving, shipment] = await Promise.all([
      query(
        `SELECT
           DATE(pr.created_at) as date,
           SUM(pr.produced_qty) as produced_qty,
           SUM(pr.defect_qty) as defect_qty,
           COUNT(DISTINCT pr.plan_id) as plans_count
         FROM production_result pr
         WHERE DATE(pr.created_at) BETWEEN $1 AND $2
         GROUP BY DATE(pr.created_at)
         ORDER BY date ASC`,
        [dateFrom, dateTo]
      ),

      query(
        `SELECT
           inspection_type,
           COUNT(*) as total,
           COUNT(*) FILTER (WHERE result = 'PASS') as passed,
           COUNT(*) FILTER (WHERE result = 'FAIL') as failed,
           ROUND(AVG(ph_value)::numeric, 2) as avg_ph,
           ROUND(AVG(salinity)::numeric, 2) as avg_salinity
         FROM quality_inspection
         WHERE inspection_date BETWEEN $1 AND $2
         GROUP BY inspection_type`,
        [dateFrom, dateTo]
      ),

      query(
        `SELECT COUNT(*) as total, status, SUM(
           (SELECT COALESCE(SUM(received_qty), 0) FROM receiving_items ri WHERE ri.receiving_id = r.id)
         ) as total_qty
         FROM receiving r
         WHERE receiving_date BETWEEN $1 AND $2
         GROUP BY status`,
        [dateFrom, dateTo]
      ),

      query(
        `SELECT COUNT(*) as total, status
         FROM shipment
         WHERE shipment_date BETWEEN $1 AND $2
         GROUP BY status`,
        [dateFrom, dateTo]
      ),
    ]);

    return {
      year,
      month,
      dateFrom,
      dateTo,
      production: production.rows,
      quality: quality.rows,
      receiving: receiving.rows,
      shipment: shipment.rows,
    };
  },

  async getKpiReport(dateFrom: string, dateTo: string) {
    const result = await query(
      `SELECT
         DATE(pr.created_at) as date,
         SUM(pr.produced_qty) as produced_qty,
         SUM(pr.defect_qty) as defect_qty,
         ROUND(
           CASE WHEN SUM(pr.produced_qty) > 0
             THEN (1 - SUM(pr.defect_qty) / SUM(pr.produced_qty)) * 100
             ELSE 100
           END::numeric, 2
         ) as yield_rate,
         COUNT(DISTINCT pr.plan_id) as plans_completed,
         (SELECT COUNT(*) FROM quality_inspection qi
          WHERE DATE(qi.inspection_date) = DATE(pr.created_at) AND qi.result = 'FAIL'
         ) as quality_failures,
         (SELECT COUNT(*) FROM anomaly_log al
          WHERE DATE(al.detected_at) = DATE(pr.created_at)
         ) as anomaly_count
       FROM production_result pr
       WHERE DATE(pr.created_at) BETWEEN $1 AND $2
       GROUP BY DATE(pr.created_at)
       ORDER BY date ASC`,
      [dateFrom, dateTo]
    );
    return result.rows;
  },
};
