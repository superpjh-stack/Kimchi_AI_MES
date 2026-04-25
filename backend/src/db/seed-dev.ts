import { Client } from 'pg';
import fs from 'fs';
import path from 'path';
import { c } from './_colors.js';

if (process.env.NODE_ENV === 'production') {
  console.error(c.red('ERROR: db:seed:dev is not allowed in production.'));
  process.exit(1);
}

const clientConfig = process.env.DATABASE_URL
  ? { connectionString: process.env.DATABASE_URL }
  : {
      host:     process.env.POSTGRES_HOST     || 'localhost',
      port:     parseInt(process.env.POSTGRES_PORT || '5432', 10),
      user:     process.env.POSTGRES_USER     || 'kkotsuni',
      password: process.env.POSTGRES_PASSWORD || '',
      database: process.env.POSTGRES_DB       || 'kkotsuni_mes',
    };

const V3_PATH = path.resolve(__dirname, '../../../database/migrations/V3__seed_dev_data.sql');

async function seedDev(): Promise<void> {
  console.log(c.bold(c.cyan('\n꽃순이김치 AI MES — Dev Seed\n')));

  if (!fs.existsSync(V3_PATH)) {
    console.error(c.red(`V3 seed file not found: ${V3_PATH}`));
    process.exit(1);
  }

  const sql = fs.readFileSync(V3_PATH, 'utf8');
  const client = new Client(clientConfig);

  try {
    await client.connect();
    console.log(c.cyan('Connected to PostgreSQL'));
    console.log(c.yellow('[RUN]  V3__seed_dev_data.sql...'));

    const result = await client.query(sql);

    // Last query is the summary SELECT — print it
    const summary = Array.isArray(result) ? result[result.length - 1] : result;
    if (summary?.rows?.length) {
      console.log('');
      console.log(c.bold('  Table                Rows'));
      console.log('  ' + '─'.repeat(30));
      for (const row of summary.rows) {
        const name = String(row.tbl).padEnd(20);
        console.log(`  ${name}  ${row.cnt}`);
      }
    }

    console.log(c.bold(c.green('\nDev seed complete.')));
  } finally {
    await client.end();
  }
}

seedDev().catch((err) => {
  console.error(c.red('Seed failed:'), err);
  process.exit(1);
});
