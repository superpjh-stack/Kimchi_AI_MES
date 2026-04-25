import { query } from '../../../config/database';

// pH, 염도, 온도 등 check_item 이름 (quality_standards.check_item)
const CCP_CHECK_ITEMS = {
  ph: 'ph',
  salinity: 'salinity_pct',
  temperature: 'temperature',
} as const;

export const qualityRepository = {
  async findAll({ offset, limit, resultType, dateFrom, dateTo }: {
    offset: number;
    limit: number;
    resultType?: string;
    dateFrom?: string;
    dateTo?: string;
  }) {
    const conditions: string[] = ['ins.is_deleted = FALSE'];
    const params: unknown[] = [];
    let idx = 1;

    if (resultType) {
      conditions.push(`ins.overall_result = $${idx++}`);
      params.push(resultType);
    }
    if (dateFrom) {
      conditions.push(`ins.inspect_date >= $${idx++}`);
      params.push(dateFrom);
    }
    if (dateTo) {
      conditions.push(`ins.inspect_date <= $${idx++}`);
      params.push(dateTo);
    }

    const where = `WHERE ${conditions.join(' AND ')}`;

    const countResult = await query<{ count: string }>(
      `SELECT COUNT(*) FROM inspection ins ${where}`,
      params
    );

    const dataParams = [...params, limit, offset];
    const dataResult = await query(
      `SELECT ins.*, u.full_name AS inspector_name, i.item_name, i.item_code
       FROM inspection ins
       LEFT JOIN users u ON u.user_id = ins.inspector_id
       LEFT JOIN items i ON i.item_id = ins.item_id
       ${where}
       ORDER BY ins.inspect_date DESC, ins.created_at DESC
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
      `SELECT ins.*, u.full_name AS inspector_name, i.item_name, i.item_code
       FROM inspection ins
       LEFT JOIN users u ON u.user_id = ins.inspector_id
       LEFT JOIN items i ON i.item_id = ins.item_id
       WHERE ins.inspection_id = $1 AND ins.is_deleted = FALSE`,
      [id]
    );
    return result.rows[0] || null;
  },

  async createInspection(data: {
    lotNo: string;
    itemId?: string;
    inspectorId: string;
    inspectDate: string;
    inspectionType: 'INCOMING' | 'PROCESS' | 'OUTGOING';
    equipmentId?: string;
    hacccpItems?: Record<string, unknown>;
    phValue?: number;
    salinity?: number;
    temperature?: number;
    failReason?: string;
    correctionAction?: string;
    notes?: string;
  }) {
    // Get item_id from inventory if not provided
    let itemId = data.itemId;
    if (!itemId) {
      const invResult = await query<{ item_id: string }>(
        'SELECT item_id FROM inventory WHERE lot_no = $1 LIMIT 1',
        [data.lotNo]
      );
      itemId = invResult.rows[0]?.item_id;
    }

    // Determine pass/fail against quality_standards (generic check_item columns)
    let overallResult: 'PASS' | 'FAIL' | 'CONDITIONAL' = 'PASS';
    const haccpItems: Array<{
      check_item: string;
      measured_value: number;
      min_value: number | null;
      max_value: number | null;
      result: 'PASS' | 'FAIL';
    }> = [];

    if (itemId && (data.phValue !== undefined || data.salinity !== undefined || data.temperature !== undefined)) {
      const standards = await query(
        `SELECT check_item, min_value, max_value, warning_min, warning_max, is_ccp
         FROM quality_standards
         WHERE item_id = $1 AND inspection_type = $2
           AND (effective_to IS NULL OR effective_to >= CURRENT_DATE)`,
        [itemId, data.inspectionType]
      );

      for (const std of standards.rows) {
        let measuredValue: number | undefined;

        if (std.check_item === CCP_CHECK_ITEMS.ph) measuredValue = data.phValue;
        else if (std.check_item === CCP_CHECK_ITEMS.salinity) measuredValue = data.salinity;
        else if (std.check_item === CCP_CHECK_ITEMS.temperature) measuredValue = data.temperature;

        if (measuredValue === undefined) continue;

        const minVal = std.min_value !== null ? parseFloat(std.min_value) : null;
        const maxVal = std.max_value !== null ? parseFloat(std.max_value) : null;
        const itemResult: 'PASS' | 'FAIL' =
          (minVal !== null && measuredValue < minVal) ||
          (maxVal !== null && measuredValue > maxVal)
            ? 'FAIL'
            : 'PASS';

        if (itemResult === 'FAIL') overallResult = 'FAIL';

        haccpItems.push({
          check_item: std.check_item,
          measured_value: measuredValue,
          min_value: minVal,
          max_value: maxVal,
          result: itemResult,
        });
      }
    }

    // Merge caller-supplied haccp_items with auto-evaluated ones
    const haccpItemsPayload = data.hacccpItems ?? {
      version: '1.0',
      items: haccpItems,
    };

    // Generate inspection_no: INS-YYYYMMDD-NNN
    const seqResult = await query<{ count: string }>(
      `SELECT COUNT(*) FROM inspection WHERE inspection_no LIKE 'INS-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-%'`
    );
    const seq = parseInt(seqResult.rows[0].count, 10) + 1;
    const inspectionNo = `INS-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(seq).padStart(3, '0')}`;

    const inspResult = await query(
      `INSERT INTO inspection
         (inspection_no, inspection_type, item_id, lot_no,
          inspect_date, inspector_id, equipment_id,
          haccp_items, overall_result, fail_reason, correction_action)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       RETURNING *`,
      [
        inspectionNo,
        data.inspectionType,
        itemId ?? null,
        data.lotNo,
        data.inspectDate,
        data.inspectorId,
        data.equipmentId ?? null,
        JSON.stringify(haccpItemsPayload),
        overallResult,
        overallResult === 'FAIL' ? (data.failReason ?? '기준값 초과') : null,
        data.correctionAction ?? null,
      ]
    );

    return inspResult.rows[0];
  },

  async getHaccpSummary(dateFrom: string, dateTo: string) {
    const result = await query(
      `SELECT * FROM v_ccp_inspection_summary
       WHERE inspect_date BETWEEN $1 AND $2
       ORDER BY inspect_date DESC`,
      [dateFrom, dateTo]
    );
    return result.rows;
  },

  async getCcpFailureRate(period: string) {
    const days = period === 'monthly' ? 30 : period === 'weekly' ? 7 : 1;
    const result = await query(
      `SELECT
         inspection_type,
         COUNT(*) AS total,
         COUNT(*) FILTER (WHERE overall_result = 'FAIL') AS failures,
         ROUND(
           COUNT(*) FILTER (WHERE overall_result = 'FAIL')::numeric
           / NULLIF(COUNT(*), 0) * 100, 2
         ) AS failure_rate
       FROM inspection
       WHERE inspect_date >= NOW() - ($1 || ' days')::interval
         AND is_deleted = FALSE
       GROUP BY inspection_type`,
      [String(days)]
    );
    return result.rows;
  },
};
