import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { config } from '../../../config/env';
import { authRepository, UserRow } from './auth.repository';
import { UnauthorizedError } from '../../../utils/AppError';
import { JwtPayload } from '../../../middlewares/auth';

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function generateTokens(payload: JwtPayload): { accessToken: string; refreshToken: string } {
  const accessToken = jwt.sign(payload, config.JWT_SECRET, {
    expiresIn: config.JWT_ACCESS_EXPIRES as jwt.SignOptions['expiresIn'],
  });

  const refreshToken = jwt.sign(
    { id: payload.id },
    config.JWT_REFRESH_SECRET,
    { expiresIn: config.JWT_REFRESH_EXPIRES as jwt.SignOptions['expiresIn'] }
  );

  return { accessToken, refreshToken };
}

function buildPayload(user: UserRow): JwtPayload {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    factoryId: user.factory_id,
  };
}

export const authService = {
  async login(email: string, password: string) {
    const user = await authRepository.findUserByEmail(email);
    if (!user) {
      throw new UnauthorizedError('이메일 또는 비밀번호가 올바르지 않습니다');
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      throw new UnauthorizedError('이메일 또는 비밀번호가 올바르지 않습니다');
    }

    const payload = buildPayload(user);
    const { accessToken, refreshToken } = generateTokens(payload);

    const tokenHash = hashToken(refreshToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await authRepository.saveRefreshToken(user.id, tokenHash, expiresAt);
    await authRepository.updateLastLogin(user.id);

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        factoryId: user.factory_id,
        phone: user.phone,
        lastLoginAt: user.last_login_at,
      },
    };
  },

  async refresh(refreshToken: string) {
    let decoded: { id: string };
    try {
      decoded = jwt.verify(refreshToken, config.JWT_REFRESH_SECRET) as { id: string };
    } catch {
      throw new UnauthorizedError('유효하지 않은 리프레시 토큰입니다');
    }

    const tokenHash = hashToken(refreshToken);
    const exists = await authRepository.findRefreshToken(decoded.id, tokenHash);
    if (!exists) {
      throw new UnauthorizedError('만료되었거나 사용된 토큰입니다');
    }

    const user = await authRepository.findUserById(decoded.id);
    if (!user) {
      throw new UnauthorizedError('사용자를 찾을 수 없습니다');
    }

    // Rotate: delete old, issue new
    await authRepository.deleteRefreshToken(decoded.id, tokenHash);

    const payload = buildPayload(user);
    const tokens = generateTokens(payload);

    const newTokenHash = hashToken(tokens.refreshToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await authRepository.saveRefreshToken(user.id, newTokenHash, expiresAt);

    return tokens;
  },

  async logout(userId: string, refreshToken: string): Promise<void> {
    const tokenHash = hashToken(refreshToken);
    await authRepository.deleteRefreshToken(userId, tokenHash);
  },

  async logoutAll(userId: string): Promise<void> {
    await authRepository.deleteAllRefreshTokens(userId);
  },
};
