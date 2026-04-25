import http from 'http';
import app, { setupApp } from './app';
import { config } from './config/env';
import { logger } from './config/logger';
import { pool } from './config/database';
import { redis } from './config/redis';
import { setupMqtt, closeMqtt } from './services/mqtt';

async function bootstrap(): Promise<void> {
  // Test database connection
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT NOW() as time');
    client.release();
    logger.info('PostgreSQL connected', { time: result.rows[0].time });
  } catch (err) {
    logger.error('PostgreSQL connection failed', { error: (err as Error).message });
    // Continue — allows running without DB for local dev
  }

  // Connect Redis
  try {
    await redis.connect();
    logger.info('Redis connected');
  } catch (err) {
    logger.warn('Redis connection failed — continuing without cache', {
      error: (err as Error).message,
    });
  }

  // Create HTTP server and attach Socket.io
  const server = http.createServer(app);
  setupApp(server);

  // Initialize MQTT (optional — disabled if MQTT_URL not set)
  setupMqtt();

  // Start listening
  server.listen(config.PORT, () => {
    logger.info(`Server running on port ${config.PORT}`, {
      env: config.NODE_ENV,
      port: config.PORT,
    });
  });

  // Graceful shutdown
  const shutdown = async (signal: string) => {
    logger.info(`Received ${signal}, shutting down gracefully...`);

    server.close(async () => {
      try {
        await pool.end();
        logger.info('PostgreSQL pool closed');
      } catch (err) {
        logger.error('Error closing PostgreSQL pool', { error: (err as Error).message });
      }

      try {
        redis.disconnect();
        logger.info('Redis disconnected');
      } catch (err) {
        logger.error('Error disconnecting Redis', { error: (err as Error).message });
      }

      closeMqtt();

      logger.info('Server shutdown complete');
      process.exit(0);
    });

    // Force shutdown after 10 seconds
    setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, 10000);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

bootstrap().catch((err) => {
  console.error('Fatal error during startup:', err);
  process.exit(1);
});
