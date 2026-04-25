import { query, transaction } from '../../../config/database';
import { PoolClient } from 'pg';

export interface ReceivingRow {
  receiving_id: string;
  receiving_no: string;
  partner_id: string;
  partner_name?: string;
  receiving_date: Date;
  status: string;
  memo: string | null;
  received_by: string;
  created_at: Date;
  updated_at: Date;
}

export interface ReceivingItemRow {
  recv_item_id: string;
  receiving_id: string;
  item_id: string;
  item_code?: string;
  item_name?: string;
  lot_no: string;
  quantity: number;
  unit: string;
  unit_price: number | null;
  expiry_date: Date | null;
  memo: string | null;
}

export const incomingRepository = {
  async findAllReceiving({ offset, limit, status }: { offset: number; limit: number; status?: string }) {
    const conditions: string[] = ['r.is_deleted = FALSE'];
    const params: unknown[] = [];
    let idx = 1;

    if (status) {
      conditions.push(`r.status = $${idx++}`);
      params.push(status);
    }

    const where = `WHERE ${conditions.join(' AND ')}`;

    const countResult = await query<{ count: string }>(
      `SELECT COUNT(*) FROM receiving r ${where}`,
      params
    );

    const dataParams = [...params, limit, offset];
    const dataResult = await query<ReceivingRow>(
      `SELECT r.*, p.partner_name
       FROM receiving r
       LEFT JOIN partners p ON p.partner_id = r.partner_id
       ${where}
       ORDER BY r.receiving_date DESC, r.created_at DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      dataParams
    );

    return {
      data: dataResult.rows,
      total: parseInt(countResult.rows[0].count, 10),
    };
  },

  async findReceivingById(id: string) {
    const receiving = await query(
      `SELECT r.*, p.partner_name
       FROM receiving r
       LEFT JOIN partners p ON p.partner_id = r.partner_id
       WHERE r.receiving_id = $1 AND r.is_deleted = FALSE`,
      [id]
    );

    if (!receiving.rows[0]) return null;

    const items = await query(
      `SELECT ri.*, i.item_code, i.item_name
       FROM receiving_items ri
       JOIN items i ON i.item_id = ri.item_id
       WHERE ri.receiving_id = $1`,
      [id]
    );

    // Fetch inspections linked to this receiving's lot numbers
    const inspections = await query(
      `SELECT ins.*, u.full_name AS inspector_name
       FROM inspection ins
       JOIN users u ON u.user_id = ins.inspector_id
       WHERE ins.ref_table = 'receiving_items'
         AND ins.ref_id IN (
           SELECT recv_item_id FROM receiving_items WHERE receiving_id = $1
         )
         AND ins.is_deleted = FALSE`,
      [id]
    );

    return {
      ...receiving.rows[0],
      items: items.rows,
      inspections: inspections.rows,
    };
  },

  async createReceiving(data: {
    partnerId: string;
    receivingDate: string;
    vehicleNo?: string;
    driverName?: string;
    memo?: string;
    receivedBy: string;
    items: Array<{
      itemId: string;
      quantity: number;
      unit: string;
      unitPrice?: number;
      expiryDate?: string;
      origin?: string;
      manufactureDt?: string;
      memo?: string;
    }>;
  }) {
    return transaction(async (client: PoolClient) => {
      // Generate receiving_no: RC-YYYYMMDD-NNN
      const seqResult = await client.query<{ count: string }>(
        `SELECT COUNT(*) FROM receiving WHERE receiving_no LIKE 'RC-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-%'`
      );
      const seq = parseInt(seqResult.rows[0].count, 10) + 1;
      const receivingNo = `RC-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(seq).padStart(3, '0')}`;

      const rcvResult = await client.query(
        `INSERT INTO receiving (receiving_no, partner_id, receiving_date, vehicle_no, driver_name, status, memo, received_by)
         VALUES ($1,$2,$3,$4,$5,'DRAFT',$6,$7) RETURNING *`,
        [
          receivingNo,
          data.partnerId,
          data.receivingDate,
          data.vehicleNo ?? null,
          data.driverName ?? null,
          data.memo ?? null,
          data.receivedBy,
        ]
      );

      const receiving = rcvResult.rows[0];

      const receivingItems = [];
      for (const item of data.items) {
        // Generate LOT number via DB function — get item_code first
        const itemCodeResult = await client.query<{ item_code: string }>(
          'SELECT item_code FROM items WHERE item_id = $1',
          [item.itemId]
        );
        const itemCode = itemCodeResult.rows[0]?.item_code;
        if (!itemCode) throw new Error(`품목 ID ${item.itemId}를 찾을 수 없습니다`);

        const lotResult = await client.query<{ lot_no: string }>(
          'SELECT fn_generate_lot_no($1) AS lot_no',
          [itemCode]
        );
        const lotNo = lotResult.rows[0].lot_no;

        const itemResult = await client.query(
          `INSERT INTO receiving_items
             (receiving_id, item_id, lot_no, quantity, unit, unit_price,
              origin, manufacture_dt, expiry_date, memo)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
          [
            receiving.receiving_id,
            item.itemId,
            lotNo,
            item.quantity,
            item.unit,
            item.unitPrice ?? null,
            item.origin ?? null,
            item.manufactureDt ?? null,
            item.expiryDate ?? null,
            item.memo ?? null,
          ]
        );
        receivingItems.push(itemResult.rows[0]);
      }

      return { ...receiving, items: receivingItems };
    });
  },

  async updateReceivingStatus(id: string, status: string): Promise<void> {
    await query(
      'UPDATE receiving SET status = $1, updated_at = NOW() WHERE receiving_id = $2 AND is_deleted = FALSE',
      [status, id]
    );
  },

  async createInspection(data: {
    receivingItemId: string;
    inspectorId: string;
    inspectDate: string;
    hacccpItems?: Record<string, unknown>;
    overallResult: 'PASS' | 'FAIL' | 'CONDITIONAL';
    failReason?: string;
    correctionAction?: string;
    equipmentId?: string;
  }) {
    // Look up lot_no and item_id from receiving_items
    const riResult = await query<{ lot_no: string; item_id: string }>(
      'SELECT lot_no, item_id FROM receiving_items WHERE recv_item_id = $1',
      [data.receivingItemId]
    );
    if (!riResult.rows[0]) throw new Error('입고 라인을 찾을 수 없습니다');

    const { lot_no, item_id } = riResult.rows[0];

    const seqResult = await query<{ count: string }>(
      `SELECT COUNT(*) FROM inspection WHERE inspection_no LIKE 'INS-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-%'`
    );
    const seq = parseInt(seqResult.rows[0].count, 10) + 1;
    const inspectionNo = `INS-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(seq).padStart(3, '0')}`;

    const result = await query(
      `INSERT INTO inspection
         (inspection_no, inspection_type, ref_table, ref_id,
          item_id, lot_no, inspect_date, inspector_id, equipment_id,
          haccp_items, overall_result, fail_reason, correction_action)
       VALUES ($1,'INCOMING','receiving_items',$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       RETURNING *`,
      [
        inspectionNo,
        data.receivingItemId,
        item_id,
        lot_no,
        data.inspectDate,
        data.inspectorId,
        data.equipmentId ?? null,
        JSON.stringify(data.hacccpItems ?? { version: '1.0', items: [] }),
        data.overallResult,
        data.overallResult === 'FAIL' ? (data.failReason ?? '기준값 초과') : null,
        data.correctionAction ?? null,
      ]
    );
    return result.rows[0];
  },

  async acceptReceiving(receivingId: string, userId: string) {
    return transaction(async (client: PoolClient) => {
      // Verify status allows acceptance
      const rcvResult = await client.query(
        'SELECT status FROM receiving WHERE receiving_id = $1 AND is_deleted = FALSE FOR UPDATE',
        [receivingId]
      );
      if (!rcvResult.rows[0]) throw new Error('입고를 찾을 수 없습니다');
      if (rcvResult.rows[0].status === 'COMPLETED') {
        throw new Error('이미 입고 완료된 건입니다');
      }

      // Update receiving status to COMPLETED
      await client.query(
        `UPDATE receiving SET status = 'COMPLETED', updated_at = NOW() WHERE receiving_id = $1`,
        [receivingId]
      );

      // Fetch receiving items to create inventory records
      const itemsResult = await client.query(
        'SELECT * FROM receiving_items WHERE receiving_id = $1',
        [receivingId]
      );

      const lotNumbers: string[] = [];

      for (const item of itemsResult.rows) {
        lotNumbers.push(item.lot_no);

        // Upsert inventory
        await client.query(
          `INSERT INTO inventory
             (lot_no, item_id, location_code, quantity, unit, expiry_date, status)
           VALUES ($1,$2,'DEFAULT',$3,$4,$5,'NORMAL')
           ON CONFLICT (lot_no, location_code)
           DO UPDATE SET
             quantity = inventory.quantity + EXCLUDED.quantity,
             updated_at = NOW()`,
          [item.lot_no, item.item_id, item.quantity, item.unit, item.expiry_date]
        );

        // Insert inventory transaction
        const txSeq = await client.query<{ count: string }>(
          `SELECT COUNT(*) FROM inventory_transactions WHERE tx_no LIKE 'TX-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-%'`
        );
        const txSeqNum = parseInt(txSeq.rows[0].count, 10) + 1;
        const txNo = `TX-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(txSeqNum).padStart(4, '0')}`;

        await client.query(
          `INSERT INTO inventory_transactions
             (tx_no, lot_no, item_id, tx_type, ref_table, ref_id, qty_change, unit, reason, worker_id)
           VALUES ($1,$2,$3,'IN','receiving',$4,$5,$6,'입고',$7)`,
          [txNo, item.lot_no, item.item_id, receivingId, item.quantity, item.unit, userId]
        );
      }

      return { receivingId, lotNumbers };
    });
  },
};
