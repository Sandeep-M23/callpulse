import cors from 'cors';
import express, { Request, Response } from 'express';
import helmet from 'helmet';
import morgan from 'morgan';

import { env } from '../shared/config/env';
import { logger } from '../shared/config/logger';
import { corsOriginOption } from '../shared/utils/helpers/cors';
import { sequelize } from '../shared/models';
import { errorHandler } from './middlewares/errorHandler';
import { notFound } from './middlewares/notFound';
import { requestId } from './middlewares/requestId';
import router from './routes';

// Builds the Express app; tests call this without listening
export const createApp = () => {
  // Fresh app instance
  const app = express();

  // Trust the first proxy hop so req.ip and protocol come from X-Forwarded-* headers
  if (env.trustProxy) {
    app.set('trust proxy', 1);
  }

  // Log each request through the app logger, only when running locally
  if (env.nodeEnv === 'local') {
    app.use(
      morgan('dev', {
        stream: { write: (message: string) => logger.info(message.trim()) },
      })
    );
  }

  // Security headers, CORS (configured origins, or any origin when none are set), and a per-request id
  app.use(helmet());
  app.use(cors({ origin: corsOriginOption(env.corsOrigins) }));
  app.use(requestId);

  // Liveness: the process is up, no dependencies checked
  app.get('/health/live', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok' });
  });

  // Readiness: also confirms the database is reachable, 503 if not
  app.get('/health', async (_req: Request, res: Response) => {
    try {
      await sequelize.authenticate();
      res.status(200).json({ status: 'ok' });
    } catch {
      res.status(503).json({ status: 'degraded', db: 'unreachable' });
    }
  });

  // Application routes
  app.use(router);

  // Unmatched routes become 404s; errorHandler goes last to catch anything thrown above
  app.use(notFound);
  app.use(errorHandler);

  return app;
};
