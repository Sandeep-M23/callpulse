import { sequelize } from '../shared/config/db';
import { logger } from '../shared/config/logger';
import { runMigrations } from '../shared/db/migrate';

const migrate = async () => {
  const applied = await runMigrations(sequelize);
  logger.info(
    applied.length
      ? `Applied ${applied.length} migration(s)`
      : 'Schema is up to date'
  );
  await sequelize.close();
};

migrate().catch(error => {
  logger.error('Migration failed', {
    error: error instanceof Error ? error.message : error,
  });
  process.exit(1);
});
