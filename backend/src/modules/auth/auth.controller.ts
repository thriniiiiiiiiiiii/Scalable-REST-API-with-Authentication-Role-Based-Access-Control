import { Request, Response, NextFunction } from 'express';
import { authService } from './auth.service';
import { success } from '../../utils/response';

export class AuthController {
  async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, password } = req.body;
      const result = await authService.register(email, password);
      success(res, result, 201);
    } catch (err: unknown) {
      const error = err as Error & { statusCode?: number };
      if (error.statusCode) {
        res.status(error.statusCode).json({
          success: false,
          error: error.statusCode === 409 ? 'Conflict' : 'Unauthorized',
          message: error.message,
          statusCode: error.statusCode,
        });
        return;
      }
      next(err);
    }
  }

  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, password } = req.body;
      const result = await authService.login(email, password);
      success(res, result, 200);
    } catch (err: unknown) {
      const error = err as Error & { statusCode?: number };
      if (error.statusCode) {
        res.status(error.statusCode).json({
          success: false,
          error: 'Unauthorized',
          message: error.message,
          statusCode: error.statusCode,
        });
        return;
      }
      next(err);
    }
  }

  async refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { refreshToken } = req.body;
      const result = await authService.refresh(refreshToken);
      success(res, result, 200);
    } catch (err: unknown) {
      const error = err as Error & { statusCode?: number };
      if (error.statusCode) {
        res.status(error.statusCode).json({
          success: false,
          error: 'Unauthorized',
          message: error.message,
          statusCode: error.statusCode,
        });
        return;
      }
      next(err);
    }
  }

  async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await authService.logout(req.user!.id);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  }

  async getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await authService.getMe(req.user!.id);
      success(res, user, 200);
    } catch (err: unknown) {
      const error = err as Error & { statusCode?: number };
      if (error.statusCode) {
        res.status(error.statusCode).json({
          success: false,
          error: 'Not Found',
          message: error.message,
          statusCode: error.statusCode,
        });
        return;
      }
      next(err);
    }
  }
}

export const authController = new AuthController();
