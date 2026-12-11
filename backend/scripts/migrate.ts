import { sequelize } from '../shared/config/db';
import { logger } from '../shared/config/logger';
import { runMigrations } from '../shared/db/migrate';
import { errorMessage } from '../shared/utils/helpers/errors';

// Applies pending migrations, reports how many, and closes the connection
const migrate = async () => {
  const applied = await runMigrations(sequelize);
  logger.info(
    applied.length
      ? `Applied ${applied.length} migration(s)`
      : 'Schema is up to date'
  );
  await sequelize.close();
};

// Exit non-zero on failure so deploys stop
migrate().catch(error => {
  logger.error('Migration failed', {
    error: errorMessage(error),
  });
  process.exit(1);
});
