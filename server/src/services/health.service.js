'use strict';

const { version } = require('../../package.json');
const { getDatabaseStatus } = require('../config/database');

/**
 * Builds the service health payload without exposing sensitive configuration.
 * @param {string} nodeEnv
 * @returns {{ status: string, service: string, version: string, environment: string, database: string, uptimeSeconds: number, timestamp: string }}
 */
function getHealthStatus(nodeEnv) {
  return {
    status: 'ok',
    service: 'flowforge-server',
    version,
    environment: nodeEnv,
    database: getDatabaseStatus(),
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  };
}

module.exports = {
  getHealthStatus,
};
