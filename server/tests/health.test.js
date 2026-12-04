'use strict';

const request = require('supertest');
const createApp = require('../src/app');

describe('GET /api/v1/health', () => {
  const app = createApp();

  it('returns 200 and standardized health payload', async () => {
    const res = await request(app).get('/api/v1/health');

    expect(res.status).toBe(200);
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.body).toEqual({
      success: true,
      data: {
        status: 'ok',
        service: 'flowforge-server',
        version: expect.any(String),
        environment: expect.any(String),
        database: expect.any(String),
        uptimeSeconds: expect.any(Number),
        timestamp: expect.any(String),
      },
    });
  });

  it('includes security headers from helmet', async () => {
    const res = await request(app).get('/api/v1/health');

    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('returns 404 with standardized error format for unknown routes', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      success: false,
      error: {
        code: 'ROUTE_NOT_FOUND',
        message: 'Route GET /api/v1/does-not-exist not found',
      },
    });
  });
});
