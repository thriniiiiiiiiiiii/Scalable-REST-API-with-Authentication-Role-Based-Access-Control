import { prisma } from '../../config/prisma';
import { cacheService } from '../../services/cache.service';
import { Role, Status } from '@prisma/client';
import { Response } from 'express';

interface TaskData {
  title: string;
  description?: string | null;
  status?: Status;
}

export class TasksService {
  async list(
    userId: string,
    role: Role,
    page: number,
    limit: number,
    res: Response
  ) {
    const cacheKey = role === 'ADMIN'
      ? `tasks:admin:${page}:${limit}`
      : `tasks:${userId}:${page}:${limit}`;

    // Check cache
    const cached = await cacheService.get<{ data: unknown[]; pagination: unknown }>(cacheKey, res);
    if (cached) {
      return cached;
    }

    const where = {
      deletedAt: null,
      ...(role !== 'ADMIN' ? { userId } : {}),
    };

    const [tasks, total] = await Promise.all([
      prisma.task.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          user: {
            select: { id: true, email: true, role: true },
          },
        },
      }),
      prisma.task.count({ where }),
    ]);

    const result = {
      data: tasks,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };

    // Cache for 60 seconds
    await cacheService.set(cacheKey, result, 60);

    return result;
  }

  async getById(id: string, userId: string, role: Role) {
    const task = await prisma.task.findFirst({
      where: { id, deletedAt: null },
      include: {
        user: {
          select: { id: true, email: true, role: true },
        },
      },
    });

    if (!task) {
      throw Object.assign(new Error('Task not found'), { statusCode: 404 });
    }

    // Ownership check
    if (role !== 'ADMIN' && task.userId !== userId) {
      throw Object.assign(new Error('Access denied'), { statusCode: 403 });
    }

    return task;
  }

  async create(data: TaskData, userId: string) {
    const task = await prisma.task.create({
      data: {
        title: data.title,
        description: data.description || null,
        status: data.status || 'TODO',
        userId,
      },
      include: {
        user: {
          select: { id: true, email: true, role: true },
        },
      },
    });

    // Invalidate cache for this user
    await cacheService.invalidatePattern(`tasks:${userId}:*`);
    await cacheService.invalidatePattern('tasks:admin:*');

    return task;
  }

  async update(id: string, data: TaskData, userId: string, role: Role) {
    // First check ownership
    const existing = await prisma.task.findFirst({
      where: { id, deletedAt: null },
    });

    if (!existing) {
      throw Object.assign(new Error('Task not found'), { statusCode: 404 });
    }

    if (role !== 'ADMIN' && existing.userId !== userId) {
      throw Object.assign(new Error('Access denied'), { statusCode: 403 });
    }

    const task = await prisma.task.update({
      where: { id },
      data: {
        ...(data.title !== undefined && { title: data.title }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.status !== undefined && { status: data.status }),
      },
      include: {
        user: {
          select: { id: true, email: true, role: true },
        },
      },
    });

    // Invalidate cache
    await cacheService.invalidatePattern(`tasks:${existing.userId}:*`);
    await cacheService.invalidatePattern('tasks:admin:*');

    return task;
  }

  async delete(id: string, userId: string, role: Role) {
    const existing = await prisma.task.findFirst({
      where: { id, deletedAt: null },
    });

    if (!existing) {
      throw Object.assign(new Error('Task not found'), { statusCode: 404 });
    }

    if (role !== 'ADMIN' && existing.userId !== userId) {
      throw Object.assign(new Error('Access denied'), { statusCode: 403 });
    }

    // Soft delete
    await prisma.task.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    // Invalidate cache
    await cacheService.invalidatePattern(`tasks:${existing.userId}:*`);
    await cacheService.invalidatePattern('tasks:admin:*');
  }
}

export const tasksService = new TasksService();
