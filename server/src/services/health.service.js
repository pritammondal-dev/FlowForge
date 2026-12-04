'use strict';

const { version } = require('../../package.json');

/**
 * Builds the service health payload without exposing sensitive configuration.
 * @param {string} nodeEnv
 * @returns {{ status: string, service: string, version: string, environment: string, uptimeSeconds: number, timestamp: string }}
 */
function getHealthStatus(nodeEnv) {
  return {
    status: 'ok',
    service: 'flowforge-server',
    version,
    environment: nodeEnv,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  };
}

module.exports = {
  getHealthStatus,
};
