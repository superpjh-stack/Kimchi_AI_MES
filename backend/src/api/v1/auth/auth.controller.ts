import { Request, Response } from 'express';
import { authService } from './auth.service';
import { asyncHandler } from '../../../utils/asyncHandler';
import { UnauthorizedError } from '../../../utils/AppError';

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

export const authController = {
  login: asyncHandler(async (req: Request, res: Response) => {
    const { email, password } = req.body as { email: string; password: string };
    const result = await authService.login(email, password);

    res.cookie('refreshToken', result.refreshToken, COOKIE_OPTIONS);

    res.status(200).json({
      success: true,
      data: {
        accessToken: result.accessToken,
        user: result.user,
      },
    });
  }),

  refresh: asyncHandler(async (req: Request, res: Response) => {
    const refreshToken =
      (req.cookies as Record<string, string>)?.refreshToken ||
      (req.body as Record<string, string>)?.refreshToken;

    if (!refreshToken) {
      throw new UnauthorizedError('리프레시 토큰이 없습니다');
    }

    const tokens = await authService.refresh(refreshToken);
    res.cookie('refreshToken', tokens.refreshToken, COOKIE_OPTIONS);

    res.status(200).json({
      success: true,
      data: {
        accessToken: tokens.accessToken,
      },
    });
  }),

  logout: asyncHandler(async (req: Request, res: Response) => {
    const refreshToken =
      (req.cookies as Record<string, string>)?.refreshToken ||
      (req.body as Record<string, string>)?.refreshToken;

    if (req.user && refreshToken) {
      await authService.logout(req.user.id, refreshToken);
    }

    res.clearCookie('refreshToken');
    res.status(200).json({
      success: true,
      data: { message: '로그아웃 되었습니다' },
    });
  }),

  me: asyncHandler(async (req: Request, res: Response) => {
    res.status(200).json({
      success: true,
      data: req.user,
    });
  }),
};
