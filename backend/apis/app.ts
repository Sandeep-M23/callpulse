import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

import router from './routes';
import { requestId } from './middlewares/request-id';
import { errorHandler, notFound } from './middlewares/error-handler';
import { env } from '../shared/config/env';
import { logger } from '../shared/config/logger';
import { sequelize } from '../shared/models';

export const createApp = () => {
  const app = express();

  // Respect proxy headers when deployed behind a proxy/load balancer
  if (env.trustProxy) {
    app.set('trust proxy', 1);
  }

  if (env.nodeEnv === 'local') {
    app.use(
      morgan('dev', {
        stream: { write: (message: string) => logger.info(message.trim()) },
      })
    );
  }

  app.use(helmet());
  app.use(cors({ origin: env.corsOrigins.length ? env.corsOrigins : true }));
  app.use(requestId);

  // Liveness only (no database): for keep-alive pings, so Neon can suspend.
  app.get('/health/live', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok' });
  });

  app.get('/health', async (_req: Request, res: Response) => {
    try {
      await sequelize.authenticate();
      res.status(200).json({ status: 'ok' });
    } catch {
      res.status(503).json({ status: 'degraded', db: 'unreachable' });
    }
  });

  // Routers own their body parsing: webhooks need the raw body for HMAC.
  app.use(router);

  app.use(notFound);
  app.use(errorHandler);

  return app;
};
