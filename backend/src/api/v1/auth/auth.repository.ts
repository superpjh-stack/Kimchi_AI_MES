import { query } from '../../../config/database';
import { redis } from '../../../config/redis';
import { logger } from '../../../config/logger';

export interface UserRow {
  id: string;        // user_id aliased
  email: string;     // username aliased
  password_hash: string;
  name: string;      // full_name aliased
  role: string;
  factory_id: string | null;
  phone: string | null;
  is_active: boolean;
  last_login_at: Date | null;
  created_at: Date;
}

const REFRESH_TOKEN_TTL = 7 * 24 * 60 * 60; // 7 days in seconds

function refreshKey(userId: string, tokenHash: string): string {
  return `refresh:${userId}:${tokenHash}`;
}

export const authRepository = {
  async findUserByEmail(email: string): Promise<UserRow | null> {
    const result = await query<UserRow>(
      `SELECT user_id::text AS id, username AS email, password_hash, full_name AS name,
              role, phone, NULL::text AS factory_id, is_active, last_login_at, created_at
       FROM users WHERE username = $1 AND is_active = true AND is_deleted = false`,
      [email]
    );
    return result.rows[0] || null;
  },

  async findUserById(id: string): Promise<UserRow | null> {
    const result = await query<UserRow>(
      `SELECT user_id::text AS id, username AS email, password_hash, full_name AS name,
              role, phone, NULL::text AS factory_id, is_active, last_login_at, created_at
       FROM users WHERE user_id = $1 AND is_active = true AND is_deleted = false`,
      [id]
    );
    return result.rows[0] || null;
  },

  async updateLastLogin(id: string): Promise<void> {
    await query('UPDATE users SET last_login_at = NOW() WHERE user_id = $1', [id]);
  },

  async saveRefreshToken(userId: string, tokenHash: string, _expiresAt: Date): Promise<void> {
    try {
      await redis.setex(refreshKey(userId, tokenHash), REFRESH_TOKEN_TTL, '1');
    } catch (err) {
      logger.error('Failed to save refresh token to Redis', { error: (err as Error).message });
    }
  },

  async findRefreshToken(userId: string, tokenHash: string): Promise<boolean> {
    try {
      const val = await redis.get(refreshKey(userId, tokenHash));
      return val !== null;
    } catch (err) {
      logger.error('Failed to find refresh token in Redis', { error: (err as Error).message });
      return false;
    }
  },

  async deleteRefreshToken(userId: string, tokenHash: string): Promise<void> {
    try {
      await redis.del(refreshKey(userId, tokenHash));
    } catch (err) {
      logger.error('Failed to delete refresh token from Redis', { error: (err as Error).message });
    }
  },

  async deleteAllRefreshTokens(userId: string): Promise<void> {
    try {
      const pattern = `refresh:${userId}:*`;
      const keys = await redis.keys(pattern);
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    } catch (err) {
      logger.error('Failed to delete all refresh tokens from Redis', { error: (err as Error).message });
    }
  },
};
