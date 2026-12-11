import { Sequelize } from 'sequelize';
import { env } from './env';
import { logger } from './logger';

// Postgres connection with statement and idle-in-transaction timeouts, and SSL when DB_SSL is set
export const sequelize = new Sequelize(env.databaseUrl, {
  dialect: 'postgres',
  define: {
    freezeTableName: true,
    underscored: true,
  },
  logging: false,
  dialectOptions: {
    statement_timeout: env.dbTimeoutMs,
    idle_in_transaction_session_timeout: env.dbTimeoutMs * 5,
    ...(env.dbSsl && { ssl: { require: true, rejectUnauthorized: false } }),
  },
  pool: {
    max: 10,
    min: 0,
    idle: 10000,
    acquire: env.dbTimeoutMs,
  },
});

// Fails fast at startup when the database is unreachable
export const connectDb = async (): Promise<void> => {
  await sequelize.authenticate();
  logger.info('Database connection established');
};
