import { Request, Response, NextFunction } from 'express';
import { tasksService } from './tasks.service';
import { success } from '../../utils/response';
import { taskQuerySchema } from './tasks.schema';

export class TasksController {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { page, limit } = taskQuerySchema.parse(req.query);
      const result = await tasksService.list(
        req.user!.id,
        req.user!.role,
        page,
        limit,
        res
      );
      res.status(200).json({
        success: true,
        ...result,
      });
    } catch (err) {
      next(err);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const task = await tasksService.getById(
        req.params.id,
        req.user!.id,
        req.user!.role
      );
      success(res, task, 200);
    } catch (err: unknown) {
      const error = err as Error & { statusCode?: number };
      if (error.statusCode) {
        res.status(error.statusCode).json({
          success: false,
          error: error.statusCode === 404 ? 'Not Found' : 'Forbidden',
          message: error.message,
          statusCode: error.statusCode,
        });
        return;
      }
      next(err);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const task = await tasksService.create(req.body, req.user!.id);
      success(res, task, 201);
    } catch (err) {
      next(err);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const task = await tasksService.update(
        req.params.id,
        req.body,
        req.user!.id,
        req.user!.role
      );
      success(res, task, 200);
    } catch (err: unknown) {
      const error = err as Error & { statusCode?: number };
      if (error.statusCode) {
        res.status(error.statusCode).json({
          success: false,
          error: error.statusCode === 404 ? 'Not Found' : 'Forbidden',
          message: error.message,
          statusCode: error.statusCode,
        });
        return;
      }
      next(err);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await tasksService.delete(
        req.params.id,
        req.user!.id,
        req.user!.role
      );
      res.status(204).send();
    } catch (err: unknown) {
      const error = err as Error & { statusCode?: number };
      if (error.statusCode) {
        res.status(error.statusCode).json({
          success: false,
          error: error.statusCode === 404 ? 'Not Found' : 'Forbidden',
          message: error.message,
          statusCode: error.statusCode,
        });
        return;
      }
      next(err);
    }
  }
}

export const tasksController = new TasksController();
