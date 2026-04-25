import { Client } from 'pg';
import { c } from './_colors.js';
import { migrate } from './migrate.js';

if (process.env.NODE_ENV === 'production') {
  console.error(c.red('ERROR: db:reset is not allowed in production.'));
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

async function reset(): Promise<void> {
  console.log(c.bold(c.yellow('\n⚠️  DEV ONLY: 모든 테이블을 삭제하고 재생성합니다.\n')));

  const client = new Client(clientConfig);
  try {
    await client.connect();
    console.log(c.cyan('Connected to PostgreSQL'));

    console.log(c.yellow('[DROP] DROP SCHEMA public CASCADE...'));
    await client.query('DROP SCHEMA public CASCADE');
    await client.query('CREATE SCHEMA public');

    const user = process.env.POSTGRES_USER || 'kkotsuni';
    await client.query(`GRANT ALL ON SCHEMA public TO "${user}"`);
    await client.query('GRANT ALL ON SCHEMA public TO public');
    console.log(c.green('[OK]   Schema recreated'));

    await migrate(client);

    console.log(c.bold(c.green('\nReset complete.')));
  } finally {
    await client.end();
  }
}

reset().catch((err) => {
  console.error(c.red('Reset failed:'), err);
  process.exit(1);
});
