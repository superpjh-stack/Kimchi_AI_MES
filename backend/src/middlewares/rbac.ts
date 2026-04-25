import { Request, Response, NextFunction } from 'express';
import { ForbiddenError, UnauthorizedError } from '../utils/AppError';

export type Role = 'EXECUTIVE' | 'MANAGER' | 'QUALITY_MANAGER' | 'OPERATOR';

export const authorize =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new UnauthorizedError();
    }

    if (!roles.includes(req.user.role as Role)) {
      throw new ForbiddenError();
    }

    next();
  };
