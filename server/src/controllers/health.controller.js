'use strict';

const { env } = require('../config/env');
const { getHealthStatus } = require('../services/health.service');
const { sendSuccess } = require('../utils/apiResponse');

/**
 * GET /api/v1/health
 * @param {import('express').Request} _req
 * @param {import('express').Response} res
 */
function getHealth(_req, res) {
  const health = getHealthStatus(env.NODE_ENV);
  return sendSuccess(res, 200, health);
}

module.exports = {
  getHealth,
};
