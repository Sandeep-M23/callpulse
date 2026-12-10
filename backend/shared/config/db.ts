import { Sequelize } from 'sequelize';
import { env } from './env';
import { logger } from './logger';

export const sequelize = new Sequelize(env.databaseUrl, {
  dialect: 'postgres',
  define: {
    freezeTableName: true,
    underscored: true,
  },
  logging: false,
  dialectOptions: env.dbSsl
    ? { ssl: { require: true, rejectUnauthorized: false } }
    : {},
  pool: {
    max: 10,
    min: 0,
    idle: 10000,
    acquire: 30000,
  },
});

export const connectDb = async (): Promise<void> => {
  await sequelize.authenticate();
  logger.info('Database connection established');
};
