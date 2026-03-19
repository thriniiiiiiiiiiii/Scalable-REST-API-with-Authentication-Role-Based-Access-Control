import { redis } from '../config/redis';
import { Response } from 'express';

export class CacheService {
  async get<T>(key: string, res?: Response): Promise<T | null> {
    try {
      const cached = await redis.get(key);
      if (cached) {
        if (res) {
          res.setHeader('X-Cache', 'HIT');
        }
        return JSON.parse(cached) as T;
      }
      if (res) {
        res.setHeader('X-Cache', 'MISS');
      }
      return null;
    } catch {
      if (res) {
        res.setHeader('X-Cache', 'MISS');
      }
      return null;
    }
  }

  async set(key: string, value: unknown, ttlSeconds: number = 60): Promise<void> {
    try {
      await redis.set(key, JSON.stringify(value), 'EX', ttlSeconds);
    } catch (err) {
      console.error('Cache set error:', err);
    }
  }

  async del(key: string): Promise<void> {
    try {
      await redis.del(key);
    } catch (err) {
      console.error('Cache del error:', err);
    }
  }

  async invalidatePattern(pattern: string): Promise<void> {
    try {
      let cursor = '0';
      do {
        const [nextCursor, keys] = await redis.scan(
          cursor,
          'MATCH',
          pattern,
          'COUNT',
          100
        );
        cursor = nextCursor;
        if (keys.length > 0) {
          await redis.del(...keys);
        }
      } while (cursor !== '0');
    } catch (err) {
      console.error('Cache invalidation error:', err);
    }
  }
}

export const cacheService = new CacheService();
