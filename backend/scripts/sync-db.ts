import { sequelize } from '../shared/models';
import { logger } from '../shared/config/logger';

const syncDb = async () => {
  await sequelize.sync({ alter: true });
  logger.info('Database schema synced');
  await sequelize.close();
};

syncDb().catch(error => {
  logger.error('Database sync failed', {
    error: error instanceof Error ? error.message : error,
  });
  process.exit(1);
});
