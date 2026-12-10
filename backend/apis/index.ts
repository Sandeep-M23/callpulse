import { createApp } from './app';
import { runHub } from './services/live';
import { connectDb, sequelize } from '../shared/config/db';
import { env } from '../shared/config/env';
import { logger } from '../shared/config/logger';
import { runMigrations } from '../shared/db/migrate';
import { projectorSignal } from '../shared/services/projector-signal';
import { createProjector } from '../workers/projector';

const startServer = async () => {
  try {
    logger.info('Starting server');
    await connectDb();
    if (env.migrateOnStart) {
      await runMigrations(sequelize);
    }

    const app = createApp();
    const server = app.listen(env.port, () => {
      logger.info(`${env.projectName} server is running on port ${env.port}`);
    });

    // In-process by default: Render's free tier has no background workers.
    const projector = env.projectorEnabled
      ? createProjector({
          signal: projectorSignal,
          pollMs: env.projectorPollMs,
          idleAfterMs: env.projectorIdleAfterMs,
        })
      : null;
    projector?.start();

    const shutdown = (signal: string) => {
      logger.info(`Received ${signal}, shutting down gracefully`);
      // End live streams first; open SSE connections would block close().
      runHub.close();
      server.close(async () => {
        // Finish the in-flight projection before closing the pool.
        await projector?.stop();
        await sequelize.close();
        process.exit(0);
      });
      // Force exit if open connections still keep the server alive.
      setTimeout(() => process.exit(1), 10000).unref();
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (error) {
    logger.error('Failed to start server', {
      error: error instanceof Error ? error.message : error,
    });
    process.exit(1);
  }
};

startServer();
