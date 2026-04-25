import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(4000),

  // PostgreSQL
  DATABASE_URL: z.string().optional(),
  POSTGRES_HOST: z.string().default('localhost'),
  POSTGRES_PORT: z.coerce.number().default(5432),
  POSTGRES_USER: z.string().default('kkotsuni'),
  POSTGRES_PASSWORD: z.string().default(''),
  POSTGRES_DB: z.string().default('kkotsuni_mes'),

  // Redis
  REDIS_URL: z.string().optional(),
  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.coerce.number().default(6379),
  REDIS_PASSWORD: z.string().optional(),

  // JWT
  JWT_SECRET: z.string().min(32).default('change-me-in-production-at-least-32-chars!!'),
  JWT_REFRESH_SECRET: z.string().min(32).default('change-refresh-secret-in-production!!'),
  JWT_ACCESS_EXPIRES: z.string().default('15m'),
  JWT_REFRESH_EXPIRES: z.string().default('7d'),

  // AI Service
  AI_SERVICE_URL: z.string().url().default('http://localhost:8000'),
  INTERNAL_TOKEN: z.string().default('internal-service-token'),

  // MQTT (선택 — 설비 센서 연동 시 설정)
  MQTT_URL: z.string().optional(),
  MQTT_USERNAME: z.string().optional(),
  MQTT_PASSWORD: z.string().optional(),
  MQTT_SENSOR_TOPIC_PREFIX: z.string().default('kkotsuni/sensors'),

  // CORS
  CORS_ORIGIN: z.string().default('http://localhost:3000'),

  // Logging
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'http', 'debug']).default('debug'),
  LOG_FORMAT: z.enum(['pretty', 'json']).default('pretty'),

  // File upload
  MAX_FILE_SIZE_MB: z.coerce.number().default(10),
  UPLOAD_DIR: z.string().default('./uploads'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:');
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const data = parsed.data;

if (data.NODE_ENV === 'production') {
  const insecureDefaults = [
    ['JWT_SECRET', data.JWT_SECRET, 'change-me-in-production-at-least-32-chars!!'],
    ['JWT_REFRESH_SECRET', data.JWT_REFRESH_SECRET, 'change-refresh-secret-in-production!!'],
    ['INTERNAL_TOKEN', data.INTERNAL_TOKEN, 'internal-service-token'],
  ] as const;

  for (const [name, value, defaultVal] of insecureDefaults) {
    if (value === defaultVal) {
      console.error(`❌ ${name} must be set to a secure value in production`);
      process.exit(1);
    }
  }
}

export const config = data;
export type Config = typeof config;
