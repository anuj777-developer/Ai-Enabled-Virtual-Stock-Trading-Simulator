import { getRedisClient } from '../config/redis';

class CacheService {
  async get(key: string): Promise<string | null> {
    const redis = getRedisClient();
    if (!redis) return null;
    return redis.get(key);
  }

  async set(key: string, value: string, ttlSeconds: number): Promise<void> {
    const redis = getRedisClient();
    if (!redis) return;
    await redis.set(key, value, 'EX', ttlSeconds);
  }

  async del(key: string): Promise<void> {
    const redis = getRedisClient();
    if (!redis) return;
    await redis.del(key);
  }
}

export const cacheService = new CacheService();
