'use strict';

const mongoose = require('mongoose');
const { env } = require('./env');

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

/**
 * Redacts embedded credentials from a MongoDB URI before logging.
 * @param {string} uri
 * @returns {string}
 */
function redactMongoUri(uri) {
  if (!uri || typeof uri !== 'string') {
    return '[invalid-uri]';
  }
  return uri.replace(/\/\/([^@/]+)@/, '//***:***@');
}

/**
 * Returns the current Mongoose connection state as a readable string.
 * @returns {string}
 */
function getDatabaseStatus() {
  return READY_STATE_LABELS[mongoose.connection.readyState] || 'unknown';
}

/**
 * Connects to MongoDB using validated configuration and safe defaults.
 * Reuses an existing active connection when already connected.
 * @param {{ uri?: string, maxPoolSize?: number, serverSelectionTimeoutMS?: number, autoIndex?: boolean }} [options]
 * @returns {Promise<import('mongoose').Connection>}
 */
async function connectDatabase(options = {}) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const uri = options.uri || env.MONGODB_URI;
  const maxPoolSize = options.maxPoolSize ?? env.MONGODB_MAX_POOL_SIZE;
  const serverSelectionTimeoutMS =
    options.serverSelectionTimeoutMS ?? env.MONGODB_SERVER_SELECTION_TIMEOUT_MS;
  const autoIndex = options.autoIndex ?? env.NODE_ENV !== 'production';

  mongoose.set('strictQuery', true);

  try {
    await mongoose.connect(uri, {
      maxPoolSize,
      serverSelectionTimeoutMS,
      autoIndex,
    });

    if (env.NODE_ENV !== 'test') {
      console.info(`[DB] Connected to MongoDB (${redactMongoUri(uri)})`);
    }

    return mongoose.connection;
  } catch (err) {
    if (env.NODE_ENV !== 'test') {
      console.error(`[DB] Connection failed (${redactMongoUri(uri)}): ${err.message}`);
    }
    throw err;
  }
}

/**
 * Gracefully closes the MongoDB connection if open.
 * @returns {Promise<void>}
 */
async function disconnectDatabase() {
  if (mongoose.connection.readyState === 0) {
    return;
  }

  await mongoose.disconnect();

  if (env.NODE_ENV !== 'test') {
    console.info('[DB] Disconnected from MongoDB');
  }
}

module.exports = {
  connectDatabase,
  disconnectDatabase,
  getDatabaseStatus,
  redactMongoUri,
};
