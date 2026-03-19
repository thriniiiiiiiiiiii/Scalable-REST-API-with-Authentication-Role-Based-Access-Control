import { Request, Response, NextFunction } from 'express';
import { Role } from '@prisma/client';
import { error } from '../utils/response';

export function checkRole(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      error(res, 'Authentication required', 401);
      return;
    }

    if (!roles.includes(req.user.role)) {
      error(res, 'Insufficient permissions', 403);
      return;
    }

    next();
  };
}
