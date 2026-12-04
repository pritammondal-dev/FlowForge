'use strict';

const express = require('express');
const request = require('supertest');
const ApiError = require('../src/utils/ApiError');
const errorHandler = require('../src/middleware/errorHandler');
const { loadEnv } = require('../src/config/env');

describe('Centralized error handling and env validation', () => {
  it('handles ApiError with custom status, code, and details', async () => {
    const app = express();
    app.get('/boom', (_req, _res, next) => {
      next(new ApiError(422, 'VALIDATION_ERROR', 'Invalid input', { field: 'name' }));
    });
    app.use(errorHandler);

    const res = await request(app).get('/boom');

    expect(res.status).toBe(422);
    expect(res.body).toEqual({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid input',
        details: { field: 'name' },
      },
    });
  });

  it('returns 400 INVALID_JSON on malformed JSON payload', async () => {
    const app = express();
    app.use(express.json());
    app.post('/echo', (req, res) => res.json(req.body));
    app.use(errorHandler);

    const res = await request(app)
      .post('/echo')
      .set('Content-Type', 'application/json')
      .send('{"broken":');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      success: false,
      error: {
        code: 'INVALID_JSON',
        message: 'Malformed JSON request body',
      },
    });
  });

  it('masks unexpected error messages in production', async () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    try {
      const app = express();
      app.get('/crash', () => {
        throw new Error('sensitive internal detail');
      });
      app.use(errorHandler);

      const res = await request(app).get('/crash');

      expect(res.status).toBe(500);
      expect(res.body).toEqual({
        success: false,
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Internal server error',
        },
      });
      expect(consoleErrorSpy).toHaveBeenCalledWith('[Error]', 'sensitive internal detail');
    } finally {
      consoleErrorSpy.mockRestore();
      process.env.NODE_ENV = originalEnv;
    }
  });

  it('throws clear error on invalid environment variables', () => {
    expect(() => loadEnv({ PORT: 'not-a-port' })).toThrow(/Invalid environment configuration/);
  });
});
