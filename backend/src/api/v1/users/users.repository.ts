import bcrypt from 'bcryptjs';
import { query } from '../../../config/database';

export interface UserRow {
  id: string;
  email: string;
  name: string;
  role: string;
  phone: string | null;
  is_active: boolean;
  last_login_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

const USER_SELECT = `
  SELECT user_id::text AS id, username AS email, full_name AS name,
         role, phone, is_active, last_login_at, created_at, updated_at
  FROM users WHERE is_deleted = false`;

interface FindAllParams {
  page: number;
  limit: number;
  offset: number;
  role?: string;
}

interface CreateUserInput {
  email: string;
  password: string;
  name: string;
  role: string;
  phone?: string;
  employeeNo?: string;
  department?: string;
}

interface UpdateUserInput {
  name?: string;
  role?: string;
  phone?: string;
  isActive?: boolean;
}

export const usersRepository = {
  async findAll({ offset, limit, role }: FindAllParams): Promise<{ data: UserRow[]; total: number }> {
    const conditions: string[] = ['is_active = true', 'is_deleted = false'];
    const params: unknown[] = [];
    let idx = 1;

    if (role) {
      conditions.push(`role = $${idx++}`);
      params.push(role);
    }

    const where = `WHERE ${conditions.join(' AND ')}`;

    const countResult = await query<{ count: string }>(
      `SELECT COUNT(*) FROM users ${where}`,
      params
    );

    const dataParams = [...params, limit, offset];
    const dataResult = await query<UserRow>(
      `SELECT user_id::text AS id, username AS email, full_name AS name,
              role, phone, is_active, last_login_at, created_at, updated_at
       FROM users ${where}
       ORDER BY created_at DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      dataParams
    );

    return {
      data: dataResult.rows,
      total: parseInt(countResult.rows[0].count, 10),
    };
  },

  async findById(id: string): Promise<UserRow | null> {
    const result = await query<UserRow>(
      `${USER_SELECT} AND user_id = $1`,
      [id]
    );
    return result.rows[0] || null;
  },

  async findByEmail(email: string): Promise<UserRow | null> {
    const result = await query<UserRow>(
      `${USER_SELECT} AND username = $1`,
      [email]
    );
    return result.rows[0] || null;
  },

  async create(input: CreateUserInput): Promise<UserRow> {
    const passwordHash = await bcrypt.hash(input.password, 12);
    const result = await query<UserRow>(
      `INSERT INTO users (username, password_hash, full_name, role, phone, employee_no, department)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING user_id::text AS id, username AS email, full_name AS name,
                 role, phone, is_active, last_login_at, created_at, updated_at`,
      [
        input.email,
        passwordHash,
        input.name,
        input.role,
        input.phone || null,
        input.employeeNo || null,
        input.department || null,
      ]
    );
    return result.rows[0];
  },

  async update(id: string, fields: UpdateUserInput): Promise<UserRow | null> {
    const setClauses: string[] = [];
    const params: unknown[] = [];
    let idx = 1;

    if (fields.name !== undefined) {
      setClauses.push(`full_name = $${idx++}`);
      params.push(fields.name);
    }
    if (fields.role !== undefined) {
      setClauses.push(`role = $${idx++}`);
      params.push(fields.role);
    }
    if (fields.phone !== undefined) {
      setClauses.push(`phone = $${idx++}`);
      params.push(fields.phone);
    }
    if (fields.isActive !== undefined) {
      setClauses.push(`is_active = $${idx++}`);
      params.push(fields.isActive);
    }

    if (setClauses.length === 0) return this.findById(id);

    setClauses.push(`updated_at = NOW()`);
    params.push(id);

    const result = await query<UserRow>(
      `UPDATE users SET ${setClauses.join(', ')}
       WHERE user_id = $${idx} AND is_deleted = false
       RETURNING user_id::text AS id, username AS email, full_name AS name,
                 role, phone, is_active, last_login_at, created_at, updated_at`,
      params
    );
    return result.rows[0] || null;
  },

  async delete(id: string): Promise<void> {
    await query(
      'UPDATE users SET is_deleted = true, is_active = false, updated_at = NOW() WHERE user_id = $1',
      [id]
    );
  },

  async updatePassword(id: string, hashedPassword: string): Promise<void> {
    await query(
      'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE user_id = $2',
      [hashedPassword, id]
    );
  },

  async findPasswordHash(id: string): Promise<string | null> {
    const result = await query<{ password_hash: string }>(
      'SELECT password_hash FROM users WHERE user_id = $1 AND is_deleted = false',
      [id]
    );
    return result.rows[0]?.password_hash || null;
  },
};
