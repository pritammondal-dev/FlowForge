'use strict';

const { env } = require('./config/env');
const { connectDatabase, disconnectDatabase } = require('./config/database');
const createApp = require('./app');

let server = null;

/**
 * Starts the database connection and HTTP server.
 */
async function startServer() {
  try {
    await connectDatabase();
  } catch (err) {
    if (env.NODE_ENV === 'production') {
      console.error('[Server] Fatal database connection failure in production. Exiting.');
      process.exit(1);
    }
    console.warn(`[Server] Starting without active MongoDB connection: ${err.message}`);
  }

  const app = createApp();
  server = app.listen(env.PORT, () => {
    console.info(`FlowForge server listening on port ${env.PORT} (${env.NODE_ENV})`);
  });
}

/**
 * Gracefully shuts down the HTTP server and MongoDB connection.
 * @param {string} signal
 */
async function shutdown(signal) {
  console.info(`Received ${signal}. Shutting down gracefully...`);

  const closeHttp = () =>
    new Promise((resolve) => {
      if (!server) {
        resolve();
        return;
      }
      server.close(() => resolve());
    });

  try {
    await closeHttp();
    await disconnectDatabase();
    process.exit(0);
  } catch (err) {
    console.error('[Server] Error during shutdown:', err.message);
    process.exit(1);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
