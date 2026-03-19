import { Request, Response, NextFunction } from 'express';
import { adminService } from './admin.service';
import { success } from '../../utils/response';

export class AdminController {
  async listUsers(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const users = await adminService.listUsers();
      success(res, users, 200);
    } catch (err) {
      next(err);
    }
  }

  async updateUserRole(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { role } = req.body;

      if (!role || !['USER', 'ADMIN'].includes(role)) {
        res.status(400).json({
          success: false,
          error: 'Bad Request',
          message: 'Role must be USER or ADMIN',
          statusCode: 400,
        });
        return;
      }

      const user = await adminService.updateUserRole(id, role);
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

export const adminController = new AdminController();
