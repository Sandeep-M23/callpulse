import { existsSync, readdirSync, readFileSync } from 'fs';
import path from 'path';
import { QueryTypes, Sequelize } from 'sequelize';
import { logger } from '../config/logger';
import { MIGRATION_LOCK_KEY } from '../utils/constants/db';

// Finds migrations/ from source (shared/db) or from the build (dist/shared/db)
const findMigrationsDir = (): string => {
  const candidates = [
    path.resolve(__dirname, '..', '..', 'migrations'),
    path.resolve(__dirname, '..', '..', '..', 'migrations'),
  ];
  const dir = candidates.find(candidate => existsSync(candidate));
  if (!dir) {
    throw new Error(
      `migrations directory not found in ${candidates.join(', ')}`
    );
  }
  return dir;
};

// Applies unapplied migrations/NNN_*.sql files in name order, in one transaction, under an advisory lock
export const runMigrations = async (
  sequelize: Sequelize
): Promise<string[]> => {
  const dir = findMigrationsDir();
  const files = readdirSync(dir)
    .filter(file => /^\d+_.+\.sql$/.test(file))
    .sort();

  const applied: string[] = [];
  await sequelize.transaction(async lockTransaction => {
    // Two instances booting together wait here instead of migrating twice
    await sequelize.query('SELECT pg_advisory_xact_lock(:key)', {
      replacements: { key: MIGRATION_LOCK_KEY },
      transaction: lockTransaction,
    });

    // Load the versions already recorded
    await sequelize.query(
      `CREATE TABLE IF NOT EXISTS schema_migrations (
         version text PRIMARY KEY,
         applied_at timestamptz NOT NULL DEFAULT now()
       )`,
      { transaction: lockTransaction }
    );
    const rows = await sequelize.query<{ version: string }>(
      'SELECT version FROM schema_migrations',
      { type: QueryTypes.SELECT, transaction: lockTransaction }
    );
    const done = new Set(rows.map(row => row.version));

    // Run each new file and record it; Postgres DDL is transactional, so a failure leaves the schema untouched
    for (const file of files) {
      if (done.has(file)) continue;
      const sql = readFileSync(path.join(dir, file), 'utf8');
      await sequelize.query(sql, { transaction: lockTransaction });
      await sequelize.query(
        'INSERT INTO schema_migrations (version) VALUES (:version)',
        { replacements: { version: file }, transaction: lockTransaction }
      );
      applied.push(file);
      logger.info('Applied migration', { migration: file });
    }
  });

  return applied;
};
