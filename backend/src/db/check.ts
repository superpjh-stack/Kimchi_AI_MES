import { Client } from 'pg';
import Redis from 'ioredis';
import { c } from './_colors.js';

const pgConfig = process.env.DATABASE_URL
  ? { connectionString: process.env.DATABASE_URL }
  : {
      host:     process.env.POSTGRES_HOST     || 'localhost',
      port:     parseInt(process.env.POSTGRES_PORT || '5432', 10),
      user:     process.env.POSTGRES_USER     || 'kkotsuni',
      password: process.env.POSTGRES_PASSWORD || '',
      database: process.env.POSTGRES_DB       || 'kkotsuni_mes',
    };

async function checkPostgres(): Promise<boolean> {
  const client = new Client(pgConfig);
  const start = Date.now();
  try {
    await client.connect();
    await client.query('SELECT 1');
    const ms = Date.now() - start;
    const host = process.env.POSTGRES_HOST || 'localhost';
    const db   = process.env.POSTGRES_DB   || 'kkotsuni_mes';
    console.log(c.green(`[PostgreSQL] ✓ connected`) + `  ${host}/${db}  ${ms}ms`);
    return true;
  } catch (err) {
    console.log(c.red(`[PostgreSQL] ✗ ${(err as Error).message}`));
    return false;
  } finally {
    await client.end().catch(() => {});
  }
}

async function checkRedis(): Promise<boolean> {
  const url  = process.env.REDIS_URL;
  const host = process.env.REDIS_HOST || 'localhost';
  const port = parseInt(process.env.REDIS_PORT || '6379', 10);
  const pass = process.env.REDIS_PASSWORD || undefined;

  const redis = url
    ? new Redis(url, { lazyConnect: true, enableOfflineQueue: false })
    : new Redis({ host, port, password: pass, lazyConnect: true, enableOfflineQueue: false });

  const start = Date.now();
  try {
    await redis.connect();
    await redis.ping();
    const ms = Date.now() - start;
    console.log(c.green(`[Redis]      ✓ connected`) + `  ${host}:${port}  ${ms}ms`);
    return true;
  } catch (err) {
    console.log(c.red(`[Redis]      ✗ ${(err as Error).message}`));
    return false;
  } finally {
    redis.disconnect();
  }
}

async function check(): Promise<void> {
  console.log(c.bold('\n꽃순이김치 AI MES — Service Check\n'));
  const [pg, rd] = await Promise.all([checkPostgres(), checkRedis()]);
  console.log('');
  if (pg && rd) {
    console.log(c.bold(c.green('All services connected.')));
  } else {
    console.log(c.bold(c.red('Some services failed.')));
    process.exit(1);
  }
}

check().catch((err) => {
  console.error(c.red('Check failed:'), err);
  process.exit(1);
});
