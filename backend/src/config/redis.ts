import Redis from 'ioredis';
import { env } from './env';

let redis: Redis | null = null;

export const connectRedis = async (): Promise<void> => {
  if (!redis) {
    redis = new Redis(env.REDIS_URL, { maxRetriesPerRequest: 2 });
  }
  await redis.ping();
  console.log('Redis connected');
};

export const getRedisClient = (): Redis | null => redis;
