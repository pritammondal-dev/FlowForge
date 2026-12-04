'use strict';

const { env } = require('./config/env');
const createApp = require('./app');

const app = createApp();

const server = app.listen(env.PORT, () => {
  console.info(`FlowForge server listening on port ${env.PORT} (${env.NODE_ENV})`);
});

/**
 * Gracefully shuts down the HTTP server on termination signals.
 * @param {string} signal
 */
function shutdown(signal) {
  console.info(`Received ${signal}. Shutting down gracefully...`);
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
