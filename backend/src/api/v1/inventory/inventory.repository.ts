import { query, transaction } from '../../../config/database';
import { PoolClient } from 'pg';

export const inventoryRepository = {
  async findAll({ offset, limit, itemType, lowStock }: {
    offset: number;
    limit: number;
    itemType?: string;
    lowStock?: boolean;
  }) {
    const conditions: string[] = [];
    const params: unknown[] = [];
    let idx = 1;

    // v_inventory_status already excludes expired/deleted/zero-qty rows
    if (itemType) {
      conditions.push(`item_type = $${idx++}`);
      params.push(itemType);
    }

    // Low stock: available_qty <= min_stock_qty (join items for threshold)
    const lowStockJoin = lowStock
      ? `JOIN items its2 ON its2.item_code = vis.item_code AND vis.available_qty <= its2.min_stock_qty`
      : '';

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const countResult = await query<{ count: string }>(
      `SELECT COUNT(*) FROM v_inventory_status vis ${lowStockJoin} ${where}`,
      params
    );

    const dataParams = [...params, limit, offset];
    const dataResult = await query(
      `SELECT vis.* FROM v_inventory_status vis ${lowStockJoin} ${where}
       ORDER BY vis.item_name ASC
       LIMIT $${idx++} OFFSET $${idx++}`,
      dataParams
    );

    return {
      data: dataResult.rows,
      total: parseInt(countResult.rows[0].count, 10),
    };
  },

  async findById(inventoryId: string) {
    const item = await query(
      `SELECT vis.* FROM v_inventory_status vis WHERE vis.inventory_id = $1`,
      [inventoryId]
    );
    if (!item.rows[0]) return null;

    const transactions = await query(
      `SELECT tx.*, u.full_name AS worker_name
       FROM inventory_transactions tx
       LEFT JOIN users u ON u.user_id = tx.worker_id
       WHERE tx.lot_no = $1
       ORDER BY tx.tx_dt DESC
       LIMIT 50`,
      [item.rows[0].lot_no]
    );

    return { ...item.rows[0], transactions: transactions.rows };
  },

  async findLotsByItemId(itemId: string) {
    const result = await query(
      `SELECT inv.inventory_id, inv.lot_no, inv.quantity, inv.available_qty,
              inv.unit, inv.expiry_date, inv.status, inv.location_code,
              i.item_name, i.item_code
       FROM inventory inv
       JOIN items i ON i.item_id = inv.item_id
       WHERE inv.item_id = $1
         AND inv.status IN ('NORMAL', 'RESERVED')
         AND inv.available_qty > 0
         AND inv.is_deleted = FALSE
       ORDER BY inv.expiry_date ASC NULLS LAST, inv.created_at ASC`,
      [itemId]
    );
    return result.rows;
  },

  async adjustStock(
    inventoryId: string,
    qtyDelta: number,
    reason: string,
    userId: string
  ) {
    return transaction(async (client: PoolClient) => {
      const inv = await client.query(
        'SELECT * FROM inventory WHERE inventory_id = $1 AND is_deleted = FALSE FOR UPDATE',
        [inventoryId]
      );

      if (!inv.rows[0]) throw new Error('재고를 찾을 수 없습니다');

      const currentQty = parseFloat(inv.rows[0].quantity);
      const newQty = currentQty + qtyDelta;

      if (newQty < 0) throw new Error(`재고 수량 부족 (현재: ${currentQty}, 조정: ${qtyDelta})`);

      await client.query(
        'UPDATE inventory SET quantity = $1, updated_at = NOW() WHERE inventory_id = $2',
        [newQty, inventoryId]
      );

      const txType = qtyDelta > 0 ? 'IN' : 'OUT';

      const txSeq = await client.query<{ count: string }>(
        `SELECT COUNT(*) FROM inventory_transactions WHERE tx_no LIKE 'TX-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-%'`
      );
      const txSeqNum = parseInt(txSeq.rows[0].count, 10) + 1;
      const txNo = `TX-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(txSeqNum).padStart(4, '0')}`;

      await client.query(
        `INSERT INTO inventory_transactions
           (tx_no, lot_no, item_id, tx_type, qty_change, unit, reason, worker_id)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [
          txNo,
          inv.rows[0].lot_no,
          inv.rows[0].item_id,
          txType,
          qtyDelta,
          inv.rows[0].unit,
          reason,
          userId,
        ]
      );

      return { inventoryId, newQty, adjustment: qtyDelta };
    });
  },
};
