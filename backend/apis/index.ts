import { connectDb, sequelize } from '../shared/config/db';
import { env } from '../shared/config/env';
import { logger } from '../shared/config/logger';
import { runMigrations } from '../shared/db/migrate';
import { errorMessage } from '../shared/utils/helpers/errors';
import { projectorSignal } from '../shared/services/projectorSignal';
import { createProjector } from '../workers/projector';
import { createApp } from './app';
import { runHub, runListHub } from './services/live';
import { SHUTDOWN_TIMEOUT_MS } from './utils/constants/server';

// Connects, migrates, serves HTTP, runs the projector and handles shutdown
const startServer = async () => {
  try {
    // Announce startup
    logger.info('Starting server');

    // Connect to Postgres before anything else touches the DB
    await connectDb();

    // Apply pending migrations when enabled (e.g. on deploy)
    if (env.migrateOnStart) {
      await runMigrations(sequelize);
    }

    // Build the Express app and start accepting HTTP traffic
    const app = createApp();

    const server = app.listen(env.port, () => {
      logger.info(`${env.projectName} server is running on port ${env.port}`);
    });

    // Run the projector in-process unless it is disabled (e.g. a separate worker owns it)
    const projector = env.projectorEnabled
      ? createProjector({
          signal: projectorSignal,
          pollMs: env.projectorPollMs,
          idleAfterMs: env.projectorIdleAfterMs,
        })
      : null;

    projector?.start();

    // Close live streams, drain HTTP, stop the projector, then the DB; force exit after the timeout
    const shutdown = (signal: string) => {
      logger.info(`Received ${signal}, shutting down gracefully`);
      runHub.close();
      runListHub.close();
      server.close(async () => {
        await projector?.stop();
        await sequelize.close();
        process.exit(0);
      });
      setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS).unref();
    };

    // Shut down cleanly on container stop or Ctrl+C
    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (error) {
    // Any startup failure is fatal: log it and exit non-zero
    logger.error('Failed to start server', {
      error: errorMessage(error),
    });
    process.exit(1);
  }
};

// Boot
startServer();
