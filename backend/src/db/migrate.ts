import { Client } from 'pg';
import fs from 'fs';
import path from 'path';
import { c } from './_colors.js';

const clientConfig = process.env.DATABASE_URL
  ? { connectionString: process.env.DATABASE_URL }
  : {
      host:     process.env.POSTGRES_HOST     || 'localhost',
      port:     parseInt(process.env.POSTGRES_PORT || '5432', 10),
      user:     process.env.POSTGRES_USER     || 'kkotsuni',
      password: process.env.POSTGRES_PASSWORD || '',
      database: process.env.POSTGRES_DB       || 'kkotsuni_mes',
    };

const MIGRATION_FILES = [
  'V1__init_schema.sql',
  'V2__seed_master_data.sql',
  'V3__seed_dev_data.sql',
  'V4__seed_test_data.sql',
  'V5__ai_tables.sql',
];

const migrationsDir = path.resolve(__dirname, '../../../database/migrations');

export async function migrate(client?: Client): Promise<void> {
  const ownClient = !client;
  const db = client ?? new Client(clientConfig);

  try {
    if (ownClient) {
      await db.connect();
      console.log(c.cyan('Connected to PostgreSQL'));
    }

    await db.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version    VARCHAR(255) PRIMARY KEY,
        applied_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
      )
    `);

    for (const filename of MIGRATION_FILES) {
      const filePath = path.join(migrationsDir, filename);

      const { rows } = await db.query(
        'SELECT version FROM schema_migrations WHERE version = $1',
        [filename]
      );
      if (rows.length > 0) {
        console.log(c.yellow(`[SKIP] ${filename}`));
        continue;
      }

      if (!fs.existsSync(filePath)) {
        console.warn(c.yellow(`[WARN] File not found: ${filePath}`));
        continue;
      }

      const sql = fs.readFileSync(filePath, 'utf8');
      console.log(c.cyan(`[RUN]  ${filename}...`));

      await db.query('BEGIN');
      try {
        await db.query(sql);
        await db.query('INSERT INTO schema_migrations (version) VALUES ($1)', [filename]);
        await db.query('COMMIT');
        console.log(c.green(`[OK]   ${filename}`));
      } catch (err) {
        await db.query('ROLLBACK');
        console.error(c.red(`[FAIL] ${filename}`), err);
        throw err;
      }
    }

    console.log(c.bold(c.green('\nMigration complete.')));
  } finally {
    if (ownClient) await db.end();
  }
}

// Run directly
migrate().catch((err) => {
  console.error(c.red('Migration failed:'), err);
  process.exit(1);
});
