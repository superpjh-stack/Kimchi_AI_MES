import { query, transaction } from '../../../config/database';
import { PoolClient } from 'pg';
import { AppError } from '../../../utils/AppError';

export const shipmentRepository = {
  async findAll({ offset, limit, status }: { offset: number; limit: number; status?: string }) {
    const conditions: string[] = ['s.is_deleted = FALSE'];
    const params: unknown[] = [];
    let idx = 1;

    if (status) {
      conditions.push(`s.status = $${idx++}`);
      params.push(status);
    }

    const where = `WHERE ${conditions.join(' AND ')}`;

    const countResult = await query<{ count: string }>(
      `SELECT COUNT(*) FROM shipment s ${where}`,
      params
    );

    const dataParams = [...params, limit, offset];
    const dataResult = await query(
      `SELECT s.*, p.partner_name AS customer_name
       FROM shipment s
       LEFT JOIN partners p ON p.partner_id = s.partner_id
       ${where}
       ORDER BY s.shipment_date DESC, s.created_at DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      dataParams
    );

    return {
      data: dataResult.rows,
      total: parseInt(countResult.rows[0].count, 10),
    };
  },

  async findById(id: string) {
    const shipment = await query(
      `SELECT s.*, p.partner_name AS customer_name
       FROM shipment s
       LEFT JOIN partners p ON p.partner_id = s.partner_id
       WHERE s.shipment_id = $1 AND s.is_deleted = FALSE`,
      [id]
    );

    if (!shipment.rows[0]) return null;

    const items = await query(
      `SELECT si.*, i.item_name, i.item_code
       FROM shipment_items si
       JOIN items i ON i.item_id = si.item_id
       WHERE si.shipment_id = $1`,
      [id]
    );

    return { ...shipment.rows[0], items: items.rows };
  },

  async createShipment(data: {
    partnerId: string;
    shipmentDate: string;
    deliveryAddr?: string;
    vehicleNo?: string;
    driverName?: string;
    memo?: string;
    shippedBy: string;
    items: Array<{ itemId: string; lotNo?: string; quantity: number; unit: string; unitPrice?: number }>;
  }) {
    return transaction(async (client: PoolClient) => {
      // Generate shipment_no: SH-YYYYMMDD-NNN
      const seqResult = await client.query<{ count: string }>(
        `SELECT COUNT(*) FROM shipment WHERE shipment_no LIKE 'SH-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-%'`
      );
      const seq = parseInt(seqResult.rows[0].count, 10) + 1;
      const shipmentNo = `SH-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(seq).padStart(3, '0')}`;

      const shipResult = await client.query(
        `INSERT INTO shipment
           (shipment_no, partner_id, shipment_date, delivery_addr, vehicle_no, driver_name, status, memo, shipped_by)
         VALUES ($1,$2,$3,$4,$5,$6,'PLANNED',$7,$8) RETURNING *`,
        [
          shipmentNo,
          data.partnerId,
          data.shipmentDate,
          data.deliveryAddr ?? null,
          data.vehicleNo ?? null,
          data.driverName ?? null,
          data.memo ?? null,
          data.shippedBy,
        ]
      );

      const shipment = shipResult.rows[0];
      const shipItems = [];

      for (const item of data.items) {
        const lotNo = item.lotNo ?? 'TBD'; // LOT is assigned at confirmation (FIFO)
        const siResult = await client.query(
          `INSERT INTO shipment_items (shipment_id, item_id, lot_no, quantity, unit, unit_price)
           VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
          [shipment.shipment_id, item.itemId, lotNo, item.quantity, item.unit, item.unitPrice ?? null]
        );
        shipItems.push(siResult.rows[0]);
      }

      return { ...shipment, items: shipItems };
    });
  },

  async confirmShipment(id: string, userId: string) {
    return transaction(async (client: PoolClient) => {
      const shipResult = await client.query(
        'SELECT * FROM shipment WHERE shipment_id = $1 AND is_deleted = FALSE FOR UPDATE',
        [id]
      );

      if (!shipResult.rows[0]) throw new AppError(404, 'NOT_FOUND', '출하를 찾을 수 없습니다');
      if (shipResult.rows[0].status !== 'PLANNED') {
        throw new AppError(409, 'CONFLICT', '이미 처리된 출하입니다');
      }

      const items = await client.query(
        'SELECT * FROM shipment_items WHERE shipment_id = $1',
        [id]
      );

      // FIFO inventory deduction for each shipment item
      for (const si of items.rows) {
        let remaining = parseFloat(si.quantity);

        const lots = await client.query(
          `SELECT * FROM inventory
           WHERE item_id = $1 AND status = 'NORMAL' AND available_qty > 0
           ORDER BY expiry_date ASC NULLS LAST, created_at ASC
           FOR UPDATE`,
          [si.item_id]
        );

        for (const lot of lots.rows) {
          if (remaining <= 0) break;

          const available = parseFloat(lot.available_qty);
          const deduct = Math.min(available, remaining);

          await client.query(
            `UPDATE inventory SET quantity = quantity - $1, updated_at = NOW()
             WHERE inventory_id = $2`,
            [deduct, lot.inventory_id]
          );

          // Generate tx_no
          const txSeq = await client.query<{ count: string }>(
            `SELECT COUNT(*) FROM inventory_transactions WHERE tx_no LIKE 'TX-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-%'`
          );
          const txSeqNum = parseInt(txSeq.rows[0].count, 10) + 1;
          const txNo = `TX-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(txSeqNum).padStart(4, '0')}`;

          await client.query(
            `INSERT INTO inventory_transactions
               (tx_no, lot_no, item_id, tx_type, ref_table, ref_id, qty_change, unit, reason, worker_id)
             VALUES ($1,$2,$3,'OUT','shipment',$4,$5,$6,'출하',$7)`,
            [txNo, lot.lot_no, lot.item_id, id, -deduct, lot.unit, userId]
          );

          // Update shipment_items lot_no (FIFO assignment)
          await client.query(
            `UPDATE shipment_items SET lot_no = $1 WHERE ship_item_id = $2`,
            [lot.lot_no, si.ship_item_id]
          );

          remaining -= deduct;
        }

        if (remaining > 0) {
          throw new AppError(409, 'INSUFFICIENT_STOCK', `품목 ${si.item_id} 재고가 부족합니다 (부족분: ${remaining})`);
        }
      }

      await client.query(
        `UPDATE shipment SET status = 'CONFIRMED', updated_at = NOW() WHERE shipment_id = $1`,
        [id]
      );

      return { id, status: 'CONFIRMED' };
    });
  },

  async cancelShipment(id: string, userId: string) {
    return transaction(async (client: PoolClient) => {
      const shipResult = await client.query(
        'SELECT * FROM shipment WHERE shipment_id = $1 AND is_deleted = FALSE FOR UPDATE',
        [id]
      );

      if (!shipResult.rows[0]) throw new AppError(404, 'NOT_FOUND', '출하를 찾을 수 없습니다');

      if (shipResult.rows[0].status === 'CONFIRMED') {
        // Restore inventory from OUT transactions
        const txRows = await client.query(
          `SELECT * FROM inventory_transactions
           WHERE ref_table = 'shipment' AND ref_id = $1 AND tx_type = 'OUT'`,
          [id]
        );

        for (const tx of txRows.rows) {
          await client.query(
            `UPDATE inventory SET quantity = quantity + $1, updated_at = NOW()
             WHERE lot_no = $2 AND location_code = 'DEFAULT'`,
            [Math.abs(parseFloat(tx.qty_change)), tx.lot_no]
          );

          const txSeq = await client.query<{ count: string }>(
            `SELECT COUNT(*) FROM inventory_transactions WHERE tx_no LIKE 'TX-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-%'`
          );
          const txSeqNum = parseInt(txSeq.rows[0].count, 10) + 1;
          const txNo = `TX-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(txSeqNum).padStart(4, '0')}`;

          await client.query(
            `INSERT INTO inventory_transactions
               (tx_no, lot_no, item_id, tx_type, ref_table, ref_id, qty_change, unit, reason, worker_id)
             VALUES ($1,$2,$3,'IN','shipment',$4,$5,$6,'출하 취소 복원',$7)`,
            [txNo, tx.lot_no, tx.item_id, id, Math.abs(parseFloat(tx.qty_change)), tx.unit, userId]
          );
        }
      }

      await client.query(
        `UPDATE shipment SET status = 'CANCELLED', updated_at = NOW() WHERE shipment_id = $1`,
        [id]
      );

      return { id, status: 'CANCELLED' };
    });
  },
};
