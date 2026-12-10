import winston from 'winston';
import { env } from './env';

const developmentFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.printf(({ level, message, timestamp, ...meta }) => {
    const metaString = Object.keys(meta).length
      ? ` | Meta: ${JSON.stringify(meta)}`
      : '';
    return `${timestamp} [${level}]: ${message}${metaString}`;
  })
);

// Structured JSON outside local so the host's log drain can index fields.
const productionFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

export const logger = winston.createLogger({
  level: env.debugMode ? 'debug' : 'info',
  defaultMeta: { service: env.projectName },
  format: env.nodeEnv === 'local' ? developmentFormat : productionFormat,
  transports: [new winston.transports.Console()],
  silent: env.nodeEnv === 'test',
});
