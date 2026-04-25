import Redis from 'ioredis';
import { config } from './env';
import { logger } from './logger';

const MAX_RETRIES = 5;

const retryStrategy = (times: number): number | null => {
  if (times >= MAX_RETRIES) {
    logger.warn('Redis: max retries reached, running without cache');
    return null;
  }
  return Math.min(times * 500, 3000);
};

const baseConfig = {
  lazyConnect: true,
  enableOfflineQueue: false,
  retryStrategy,
};

export const redis: Redis = config.REDIS_URL
  ? new Redis(config.REDIS_URL, baseConfig)
  : new Redis({
      host: config.REDIS_HOST,
      port: config.REDIS_PORT,
      password: config.REDIS_PASSWORD || undefined,
      ...baseConfig,
    });

redis.on('connect', () => logger.info('Redis connected'));
redis.on('ready', () => logger.info('Redis ready'));
redis.on('error', (err: Error) => {
  if (redis.status !== 'end') {
    logger.error('Redis error', { error: err.message });
  }
});
