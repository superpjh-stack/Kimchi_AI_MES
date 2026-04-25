import { query, transaction } from '../../../config/database';
import { PoolClient } from 'pg';

export const productionRepository = {
  async findAllPlans({ offset, limit, status, dateFrom, dateTo }: {
    offset: number;
    limit: number;
    status?: string;
    dateFrom?: string;
    dateTo?: string;
  }) {
    const conditions: string[] = ['pp.is_deleted = FALSE'];
    const params: unknown[] = [];
    let idx = 1;

    if (status) {
      conditions.push(`pp.status = $${idx++}`);
      params.push(status);
    }
    if (dateFrom) {
      conditions.push(`pp.plan_date >= $${idx++}`);
      params.push(dateFrom);
    }
    if (dateTo) {
      conditions.push(`pp.plan_date <= $${idx++}`);
      params.push(dateTo);
    }

    const where = `WHERE ${conditions.join(' AND ')}`;

    const countResult = await query<{ count: string }>(
      `SELECT COUNT(*) FROM production_plan pp ${where}`,
      params
    );

    const dataParams = [...params, limit, offset];
    const dataResult = await query(
      `SELECT pp.*, i.item_name AS product_name, i.item_code AS product_code,
              u.full_name AS planned_by_name
       FROM production_plan pp
       LEFT JOIN items i ON i.item_id = pp.item_id
       LEFT JOIN users u ON u.user_id = pp.planned_by
       ${where}
       ORDER BY pp.plan_date DESC, pp.created_at DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      dataParams
    );

    return {
      data: dataResult.rows,
      total: parseInt(countResult.rows[0].count, 10),
    };
  },

  async findPlanById(id: string) {
    const plan = await query(
      `SELECT pp.*, i.item_name AS product_name, i.item_code AS product_code
       FROM production_plan pp
       LEFT JOIN items i ON i.item_id = pp.item_id
       WHERE pp.plan_id = $1 AND pp.is_deleted = FALSE`,
      [id]
    );

    if (!plan.rows[0]) return null;

    const results = await query(
      `SELECT pr.*, u.full_name AS operator_name
       FROM production_result pr
       LEFT JOIN users u ON u.user_id = pr.operator_id
       WHERE pr.plan_id = $1 AND pr.is_deleted = FALSE
       ORDER BY pr.created_at DESC`,
      [id]
    );

    return { ...plan.rows[0], results: results.rows };
  },

  async createPlan(data: {
    itemId: string;
    planDate: string;
    plannedQty: number;
    unit: string;
    equipmentId?: string;
    memo?: string;
    plannedBy: string;
  }) {
    // Generate plan_no: PP-YYYYMMDD-NNN
    const countResult = await query<{ count: string }>(
      `SELECT COUNT(*) FROM production_plan
       WHERE plan_no LIKE 'PP-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-%'`
    );
    const seq = parseInt(countResult.rows[0].count, 10) + 1;
    const planNo = `PP-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(seq).padStart(3, '0')}`;

    const result = await query(
      `INSERT INTO production_plan
         (plan_no, item_id, plan_date, planned_qty, unit, equipment_id, status, memo, planned_by)
       VALUES ($1,$2,$3,$4,$5,$6,'DRAFT',$7,$8) RETURNING *`,
      [
        planNo,
        data.itemId,
        data.planDate,
        data.plannedQty,
        data.unit,
        data.equipmentId ?? null,
        data.memo ?? null,
        data.plannedBy,
      ]
    );

    return result.rows[0];
  },

  async updatePlanStatus(id: string, status: string) {
    const result = await query(
      'UPDATE production_plan SET status = $1, updated_at = NOW() WHERE plan_id = $2 AND is_deleted = FALSE RETURNING *',
      [status, id]
    );
    return result.rows[0] || null;
  },

  async createResult(planId: string, data: {
    operatorId: string;
    startDt: string;
    endDt: string;
    actualQty: number;
    defectQty: number;
    unit: string;
    processParams?: Record<string, unknown>;
    memo?: string;
  }) {
    return transaction(async (client: PoolClient) => {
      // Get plan details
      const planResult = await client.query(
        'SELECT * FROM production_plan WHERE plan_id = $1 AND is_deleted = FALSE',
        [planId]
      );
      const plan = planResult.rows[0];
      if (!plan) throw new Error('생산계획을 찾을 수 없습니다');

      // Get item_code for LOT generation
      const itemResult = await client.query<{ item_code: string }>(
        'SELECT item_code FROM items WHERE item_id = $1',
        [plan.item_id]
      );
      const itemCode = itemResult.rows[0]?.item_code;
      if (!itemCode) throw new Error('품목 정보를 찾을 수 없습니다');

      // Generate output LOT via DB function
      const lotResult = await client.query<{ lot_no: string }>(
        'SELECT fn_generate_lot_no($1) AS lot_no',
        [itemCode]
      );
      const outputLotNo = lotResult.rows[0].lot_no;

      // Generate result_no: PR-YYYYMMDD-NNN
      const seqResult = await client.query<{ count: string }>(
        `SELECT COUNT(*) FROM production_result WHERE result_no LIKE 'PR-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-%'`
      );
      const seq = parseInt(seqResult.rows[0].count, 10) + 1;
      const resultNo = `PR-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(seq).padStart(3, '0')}`;

      // Create production result
      const resultData = await client.query(
        `INSERT INTO production_result
           (result_no, plan_id, item_id, lot_no, operator_id,
            start_dt, end_dt, planned_qty, actual_qty, defect_qty,
            unit, process_params, memo)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
        [
          resultNo,
          planId,
          plan.item_id,
          outputLotNo,
          data.operatorId,
          data.startDt,
          data.endDt,
          plan.planned_qty,
          data.actualQty,
          data.defectQty,
          data.unit,
          data.processParams ? JSON.stringify(data.processParams) : '{}',
          data.memo ?? null,
        ]
      );

      // Upsert inventory (lot_no + location_code = DEFAULT is unique)
      await client.query(
        `INSERT INTO inventory (lot_no, item_id, location_code, quantity, unit, status)
         VALUES ($1,$2,'DEFAULT',$3,$4,'NORMAL')
         ON CONFLICT (lot_no, location_code)
         DO UPDATE SET quantity = inventory.quantity + EXCLUDED.quantity, updated_at = NOW()`,
        [outputLotNo, plan.item_id, data.actualQty, data.unit]
      );

      // Insert inventory transaction
      const txSeqResult = await client.query<{ count: string }>(
        `SELECT COUNT(*) FROM inventory_transactions WHERE tx_no LIKE 'TX-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-%'`
      );
      const txSeq = parseInt(txSeqResult.rows[0].count, 10) + 1;
      const txNo = `TX-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(txSeq).padStart(4, '0')}`;

      await client.query(
        `INSERT INTO inventory_transactions
           (tx_no, lot_no, item_id, tx_type, ref_table, ref_id, qty_change, unit, reason, worker_id)
         VALUES ($1,$2,$3,'IN','production_result',$4,$5,$6,'생산 입고',$7)`,
        [txNo, outputLotNo, plan.item_id, resultData.rows[0].result_id, data.actualQty, data.unit, data.operatorId]
      );

      // Update plan status
      const totalResult = await client.query<{ total: string }>(
        'SELECT COALESCE(SUM(actual_qty), 0) AS total FROM production_result WHERE plan_id = $1 AND is_deleted = FALSE',
        [planId]
      );
      const total = parseFloat(totalResult.rows[0].total);

      if (total >= parseFloat(plan.planned_qty)) {
        await client.query(
          'UPDATE production_plan SET status = $1, updated_at = NOW() WHERE plan_id = $2',
          ['COMPLETED', planId]
        );
      } else if (plan.status === 'CONFIRMED') {
        await client.query(
          'UPDATE production_plan SET status = $1, updated_at = NOW() WHERE plan_id = $2',
          ['IN_PROGRESS', planId]
        );
      }

      return { ...resultData.rows[0], outputLotNo };
    });
  },

  async findResultById(id: string) {
    const result = await query(
      `SELECT pr.*, pp.plan_no, i.item_name AS product_name, u.full_name AS operator_name
       FROM production_result pr
       JOIN production_plan pp ON pp.plan_id = pr.plan_id
       JOIN items i ON i.item_id = pr.item_id
       LEFT JOIN users u ON u.user_id = pr.operator_id
       WHERE pr.result_id = $1 AND pr.is_deleted = FALSE`,
      [id]
    );
    return result.rows[0] || null;
  },

  async getTraceability(resultId: string) {
    const result = await query(
      `WITH prod AS (
         SELECT pr.*, pp.plan_no, i.item_name AS product_name, i.item_code AS product_code
         FROM production_result pr
         JOIN production_plan pp ON pp.plan_id = pr.plan_id
         JOIN items i ON i.item_id = pr.item_id
         WHERE pr.result_id = $1 AND pr.is_deleted = FALSE
       )
       SELECT
         p.*,
         (
           SELECT json_agg(row_to_json(inv_info))
           FROM (
             SELECT inv.lot_no, inv.quantity, inv.unit, inv.expiry_date,
                    i2.item_name, i2.item_code
             FROM inventory inv
             JOIN items i2 ON i2.item_id = inv.item_id
             WHERE inv.lot_no = p.lot_no AND inv.is_deleted = FALSE
           ) inv_info
         ) AS inventory_lots
       FROM prod p`,
      [resultId]
    );
    return result.rows[0] || null;
  },
};
