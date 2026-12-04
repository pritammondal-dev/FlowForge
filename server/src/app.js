'use strict';

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const { env } = require('./config/env');
const apiV1Routes = require('./routes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

/**
 * Builds and configures the Express application instance.
 * @param {{ corsOrigin?: string, logLevel?: string }} [options]
 * @returns {import('express').Express}
 */
function createApp(options = {}) {
  const app = express();
  const corsOrigin = options.corsOrigin ?? env.CORS_ORIGIN;
  const logLevel = options.logLevel ?? env.LOG_LEVEL;

  const allowedOrigins = corsOrigin
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(
    cors({
      origin: allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins,
      credentials: true,
    })
  );

  if (env.NODE_ENV !== 'test' && logLevel !== 'silent') {
    app.use(morgan(logLevel));
  }

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));

  app.use('/api/v1', apiV1Routes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
