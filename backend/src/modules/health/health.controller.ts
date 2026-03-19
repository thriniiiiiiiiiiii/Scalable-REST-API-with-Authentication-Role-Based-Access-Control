import { Request, Response } from 'express';
import { prisma } from '../../config/prisma';
import { redis } from '../../config/redis';

/**
 * @swagger
 * /api/v1/health:
 *   get:
 *     tags: [Health]
 *     summary: Health check
 *     description: Returns operational readiness — pings DB and Redis
 *     responses:
 *       200:
 *         description: All systems healthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   enum: [ok, degraded]
 *                 db:
 *                   type: string
 *                   enum: [connected, error]
 *                 redis:
 *                   type: string
 *                   enum: [connected, error]
 *                 uptime:
 *                   type: number
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *       503:
 *         description: Service degraded
 */
export async function healthCheck(req: Request, res: Response): Promise<void> {
  let dbStatus: 'connected' | 'error' = 'error';
  let redisStatus: 'connected' | 'error' = 'error';

  // Check database
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbStatus = 'connected';
  } catch {
    dbStatus = 'error';
  }

  // Check Redis
  try {
    const pong = await redis.ping();
    redisStatus = pong === 'PONG' ? 'connected' : 'error';
  } catch {
    redisStatus = 'error';
  }

  const status = dbStatus === 'connected' && redisStatus === 'connected' ? 'ok' : 'degraded';
  const statusCode = status === 'ok' ? 200 : 503;

  res.status(statusCode).json({
    status,
    db: dbStatus,
    redis: redisStatus,
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
}
