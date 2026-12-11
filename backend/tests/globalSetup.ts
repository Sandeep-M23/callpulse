import { Client } from 'pg';
import { TEST_DATABASE_URL } from './setupEnv';

// Creates the test database if needed and applies migrations once per run
export default async function globalSetup() {
  const url = new URL(TEST_DATABASE_URL);
  const database = url.pathname.slice(1);
  url.pathname = '/postgres';

  // Connect to the maintenance database and create the test one if missing
  const admin = new Client({ connectionString: url.toString() });
  try {
    await admin.connect();
  } catch (error) {
    throw new Error(
      `Cannot reach Postgres for tests at ${url.host}. Start it with "docker compose up -d --wait postgres". (${(error as Error).message})`
    );
  }
  const { rowCount } = await admin.query(
    'SELECT 1 FROM pg_database WHERE datname = $1',
    [database]
  );
  if (!rowCount) {
    await admin.query(`CREATE DATABASE "${database}"`);
  }
  await admin.end();

  // Imported only now, after setupEnv has pointed DATABASE_URL at the test database
  const { sequelize } = await import('../shared/config/db');
  const { runMigrations } = await import('../shared/db/migrate');
  await runMigrations(sequelize);
  await sequelize.close();
}
