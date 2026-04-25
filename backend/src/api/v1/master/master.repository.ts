import { query, transaction } from '../../../config/database';
import type { PoolClient } from 'pg';

// ─── Items ────────────────────────────────────────────────────────────────────

export interface ItemRow {
  id: string;
  item_code: string;
  item_name: string;
  item_type: string;
  category: string | null;
  unit: string;
  min_stock_qty: number;
  storage_temp_min: number | null;
  storage_temp_max: number | null;
  shelf_life_days: number | null;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

const ITEM_SELECT = `
  SELECT item_id::text AS id, item_code, item_name, item_type, category, unit,
         min_stock_qty, storage_temp_min, storage_temp_max, shelf_life_days,
         is_active, created_at, updated_at
  FROM items WHERE is_deleted = false`;

interface ItemFindAllParams {
  offset: number;
  limit: number;
  itemType?: string;
  search?: string;
}

export const itemsRepository = {
  async findAll({ offset, limit, itemType, search }: ItemFindAllParams) {
    const conditions: string[] = ['is_active = true', 'is_deleted = false'];
    const params: unknown[] = [];
    let idx = 1;

    if (itemType) {
      conditions.push(`item_type = $${idx++}`);
      params.push(itemType);
    }
    if (search) {
      conditions.push(`(item_name ILIKE $${idx} OR item_code ILIKE $${idx})`);
      params.push(`%${search}%`);
      idx++;
    }

    const where = `WHERE ${conditions.join(' AND ')}`;

    const countResult = await query<{ count: string }>(
      `SELECT COUNT(*) FROM items ${where}`,
      params
    );

    const dataParams = [...params, limit, offset];
    const dataResult = await query<ItemRow>(
      `SELECT item_id::text AS id, item_code, item_name, item_type, category, unit,
              min_stock_qty, storage_temp_min, storage_temp_max, shelf_life_days,
              is_active, created_at, updated_at
       FROM items ${where}
       ORDER BY item_code ASC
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
      `SELECT item_id::text AS id, item_code, item_name, item_type, category, unit,
              min_stock_qty, storage_temp_min, storage_temp_max, shelf_life_days,
              is_active, created_at, updated_at,
              (SELECT json_agg(qs ORDER BY qs.check_item)
               FROM quality_standards qs
               WHERE qs.item_id = i.item_id AND (qs.effective_to IS NULL OR qs.effective_to >= CURRENT_DATE)
              ) AS quality_standards
       FROM items i
       WHERE i.item_id = $1 AND i.is_deleted = false`,
      [id]
    );
    return result.rows[0] || null;
  },

  async create(data: {
    item_code: string; item_name: string; item_type: string; category?: string | null;
    unit: string; min_stock_qty?: number; storage_temp_min?: number | null;
    storage_temp_max?: number | null; shelf_life_days?: number | null;
    created_by?: string | null;
  }) {
    const result = await query<ItemRow>(
      `INSERT INTO items (item_code, item_name, item_type, category, unit, min_stock_qty,
        storage_temp_min, storage_temp_max, shelf_life_days, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING item_id::text AS id, item_code, item_name, item_type, category, unit,
                 min_stock_qty, storage_temp_min, storage_temp_max, shelf_life_days,
                 is_active, created_at, updated_at`,
      [
        data.item_code, data.item_name, data.item_type, data.category ?? null, data.unit,
        data.min_stock_qty ?? 0, data.storage_temp_min ?? null,
        data.storage_temp_max ?? null, data.shelf_life_days ?? null,
        data.created_by ?? null,
      ]
    );
    return result.rows[0];
  },

  async update(id: string, data: Partial<{
    item_name: string; item_type: string; category: string | null; unit: string;
    min_stock_qty: number; storage_temp_min: number | null; storage_temp_max: number | null;
    shelf_life_days: number | null; is_active: boolean;
  }>) {
    const sets: string[] = [];
    const params: unknown[] = [];
    let idx = 1;

    const fieldMap: Record<string, string> = {
      item_name: 'item_name', item_type: 'item_type', category: 'category', unit: 'unit',
      min_stock_qty: 'min_stock_qty', storage_temp_min: 'storage_temp_min',
      storage_temp_max: 'storage_temp_max', shelf_life_days: 'shelf_life_days', is_active: 'is_active',
    };

    for (const [key, col] of Object.entries(fieldMap)) {
      if ((data as Record<string, unknown>)[key] !== undefined) {
        sets.push(`${col} = $${idx++}`);
        params.push((data as Record<string, unknown>)[key]);
      }
    }

    if (sets.length === 0) return this.findById(id);
    sets.push(`updated_at = NOW()`);
    params.push(id);

    const result = await query<ItemRow>(
      `UPDATE items SET ${sets.join(', ')} WHERE item_id = $${idx} AND is_deleted = false
       RETURNING item_id::text AS id, item_code, item_name, item_type, category, unit,
                 min_stock_qty, storage_temp_min, storage_temp_max, shelf_life_days,
                 is_active, created_at, updated_at`,
      params
    );
    return result.rows[0] || null;
  },

  async delete(id: string) {
    await query(
      'UPDATE items SET is_deleted = true, is_active = false, updated_at = NOW() WHERE item_id = $1',
      [id]
    );
  },
};

// ─── Partners ────────────────────────────────────────────────────────────────

export interface PartnerRow {
  id: string;
  partner_code: string;
  partner_name: string;
  partner_type: string;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  rating: string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

const PARTNER_SELECT = `
  SELECT partner_id::text AS id, partner_code, partner_name, partner_type,
         contact_person, phone, email, address, rating, is_active, created_at, updated_at
  FROM partners WHERE is_deleted = false`;

export const partnersRepository = {
  async findAll({ offset, limit, partnerType }: { offset: number; limit: number; partnerType?: string }) {
    const conditions: string[] = ['is_active = true', 'is_deleted = false'];
    const params: unknown[] = [];
    let idx = 1;

    if (partnerType) {
      conditions.push(`partner_type = $${idx++}`);
      params.push(partnerType);
    }

    const where = `WHERE ${conditions.join(' AND ')}`;

    const countResult = await query<{ count: string }>(
      `SELECT COUNT(*) FROM partners ${where}`,
      params
    );

    const dataParams = [...params, limit, offset];
    const dataResult = await query<PartnerRow>(
      `SELECT partner_id::text AS id, partner_code, partner_name, partner_type,
              contact_person, phone, email, address, rating, is_active, created_at, updated_at
       FROM partners ${where}
       ORDER BY partner_name ASC
       LIMIT $${idx++} OFFSET $${idx++}`,
      dataParams
    );

    return {
      data: dataResult.rows,
      total: parseInt(countResult.rows[0].count, 10),
    };
  },

  async findById(id: string) {
    const result = await query<PartnerRow>(
      `${PARTNER_SELECT} AND partner_id = $1`,
      [id]
    );
    return result.rows[0] || null;
  },

  async create(data: {
    partner_code: string; partner_name: string; partner_type: string;
    contact_person?: string | null; phone?: string | null; email?: string | null;
    address?: string | null; rating?: string;
  }) {
    const result = await query<PartnerRow>(
      `INSERT INTO partners (partner_code, partner_name, partner_type, contact_person, phone, email, address, rating)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       RETURNING partner_id::text AS id, partner_code, partner_name, partner_type,
                 contact_person, phone, email, address, rating, is_active, created_at, updated_at`,
      [
        data.partner_code, data.partner_name, data.partner_type,
        data.contact_person ?? null, data.phone ?? null, data.email ?? null,
        data.address ?? null, data.rating ?? 'B',
      ]
    );
    return result.rows[0];
  },

  async update(id: string, data: Partial<{
    partner_name: string; partner_type: string; contact_person: string | null;
    phone: string | null; email: string | null; address: string | null;
    rating: string; is_active: boolean;
  }>) {
    const sets: string[] = [];
    const params: unknown[] = [];
    let idx = 1;

    const fields = ['partner_name', 'partner_type', 'contact_person', 'phone', 'email', 'address', 'rating', 'is_active'];
    for (const field of fields) {
      if ((data as Record<string, unknown>)[field] !== undefined) {
        sets.push(`${field} = $${idx++}`);
        params.push((data as Record<string, unknown>)[field]);
      }
    }

    if (sets.length === 0) return this.findById(id);
    sets.push('updated_at = NOW()');
    params.push(id);

    const result = await query<PartnerRow>(
      `UPDATE partners SET ${sets.join(', ')} WHERE partner_id = $${idx} AND is_deleted = false
       RETURNING partner_id::text AS id, partner_code, partner_name, partner_type,
                 contact_person, phone, email, address, rating, is_active, created_at, updated_at`,
      params
    );
    return result.rows[0] || null;
  },
};

// ─── Equipment ───────────────────────────────────────────────────────────────

export interface EquipmentRow {
  id: string;
  equipment_code: string;
  equipment_name: string;
  equipment_type: string;
  location: string | null;
  status: string;
  install_date: Date | null;
  next_inspect_dt: Date | null;
  sensor_id: string | null;
  created_at: Date;
  updated_at: Date;
}

const EQUIP_SELECT = `
  SELECT equipment_id::text AS id, equipment_code, equipment_name, equipment_type,
         location, status, install_date, next_inspect_dt, sensor_id, created_at, updated_at
  FROM equipment WHERE is_deleted = false`;

export const equipmentRepository = {
  async findAll({ offset, limit, equipmentType }: { offset: number; limit: number; equipmentType?: string }) {
    const conditions: string[] = ['is_deleted = false'];
    const params: unknown[] = [];
    let idx = 1;

    if (equipmentType) {
      conditions.push(`equipment_type = $${idx++}`);
      params.push(equipmentType);
    }

    const where = `WHERE ${conditions.join(' AND ')}`;
    const countResult = await query<{ count: string }>(`SELECT COUNT(*) FROM equipment ${where}`, params);
    const dataParams = [...params, limit, offset];
    const dataResult = await query<EquipmentRow>(
      `SELECT equipment_id::text AS id, equipment_code, equipment_name, equipment_type,
              location, status, install_date, next_inspect_dt, sensor_id, created_at, updated_at
       FROM equipment ${where}
       ORDER BY equipment_code ASC
       LIMIT $${idx++} OFFSET $${idx++}`,
      dataParams
    );

    return {
      data: dataResult.rows,
      total: parseInt(countResult.rows[0].count, 10),
    };
  },

  async findById(id: string) {
    const result = await query<EquipmentRow>(
      `${EQUIP_SELECT} AND equipment_id = $1`,
      [id]
    );
    return result.rows[0] || null;
  },

  async create(data: {
    equipment_code: string; equipment_name: string; equipment_type: string;
    location?: string | null; status?: string; install_date?: Date | null;
    next_inspect_dt?: Date | null; sensor_id?: string | null;
  }) {
    const result = await query<EquipmentRow>(
      `INSERT INTO equipment (equipment_code, equipment_name, equipment_type, location, status, install_date, next_inspect_dt, sensor_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       RETURNING equipment_id::text AS id, equipment_code, equipment_name, equipment_type,
                 location, status, install_date, next_inspect_dt, sensor_id, created_at, updated_at`,
      [
        data.equipment_code, data.equipment_name, data.equipment_type,
        data.location ?? null, data.status ?? 'NORMAL', data.install_date ?? null,
        data.next_inspect_dt ?? null, data.sensor_id ?? null,
      ]
    );
    return result.rows[0];
  },

  async update(id: string, data: Partial<{
    equipment_name: string; equipment_type: string; location: string | null;
    status: string; next_inspect_dt: Date | null; sensor_id: string | null;
  }>) {
    const sets: string[] = [];
    const params: unknown[] = [];
    let idx = 1;

    const fields = ['equipment_name', 'equipment_type', 'location', 'status', 'next_inspect_dt', 'sensor_id'];
    for (const field of fields) {
      if ((data as Record<string, unknown>)[field] !== undefined) {
        sets.push(`${field} = $${idx++}`);
        params.push((data as Record<string, unknown>)[field]);
      }
    }

    if (sets.length === 0) return this.findById(id);
    sets.push('updated_at = NOW()');
    params.push(id);

    const result = await query<EquipmentRow>(
      `UPDATE equipment SET ${sets.join(', ')} WHERE equipment_id = $${idx} AND is_deleted = false
       RETURNING equipment_id::text AS id, equipment_code, equipment_name, equipment_type,
                 location, status, install_date, next_inspect_dt, sensor_id, created_at, updated_at`,
      params
    );
    return result.rows[0] || null;
  },
};

// ─── BOM ──────────────────────────────────────────────────────────────────────

export const bomRepository = {
  async findByProductId(productId: string) {
    const result = await query(
      `SELECT b.bom_id::text AS id, b.parent_item_id::text, b.child_item_id::text,
              b.quantity, b.unit, b.loss_rate_pct, b.effective_from, b.effective_to,
              i.item_code, i.item_name
       FROM bom b
       JOIN items i ON i.item_id = b.child_item_id
       WHERE b.parent_item_id = $1 AND b.is_active = true
         AND (b.effective_to IS NULL OR b.effective_to >= CURRENT_DATE)
       ORDER BY b.bom_id ASC`,
      [productId]
    );
    return result.rows;
  },

  async upsertBom(
    productId: string,
    components: Array<{ childItemId: string; quantity: number; unit: string; lossRatePct?: number }>
  ) {
    return transaction(async (client: PoolClient) => {
      await client.query(
        `UPDATE bom SET is_active = false, effective_to = CURRENT_DATE, updated_at = NOW()
         WHERE parent_item_id = $1 AND is_active = true`,
        [productId]
      );

      const rows = [];
      for (const comp of components) {
        const res = await client.query(
          `INSERT INTO bom (parent_item_id, child_item_id, quantity, unit, loss_rate_pct)
           VALUES ($1,$2,$3,$4,$5)
           RETURNING bom_id::text AS id, parent_item_id::text, child_item_id::text,
                     quantity, unit, loss_rate_pct`,
          [productId, comp.childItemId, comp.quantity, comp.unit, comp.lossRatePct ?? 0]
        );
        rows.push(res.rows[0]);
      }

      return rows;
    });
  },
};
