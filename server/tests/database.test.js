'use strict';

const mongoose = require('mongoose');
const { loadEnv } = require('../src/config/env');
const {
  connectDatabase,
  disconnectDatabase,
  getDatabaseStatus,
  redactMongoUri,
} = require('../src/config/database');
const { runMigrations, migrations } = require('../src/db/migrate');
const models = require('../src/models');

describe('Database configuration, connection, and migrations', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Environment validation', () => {
    it('accepts valid mongodb:// and mongodb+srv:// URIs', () => {
      const localEnv = loadEnv({ MONGODB_URI: 'mongodb://127.0.0.1:27017/flowforge' });
      const atlasEnv = loadEnv({ MONGODB_URI: 'mongodb+srv://cluster.example.net/flowforge' });

      expect(localEnv.MONGODB_URI).toBe('mongodb://127.0.0.1:27017/flowforge');
      expect(atlasEnv.MONGODB_URI).toBe('mongodb+srv://cluster.example.net/flowforge');
    });

    it('rejects non-MongoDB connection strings', () => {
      expect(() => loadEnv({ MONGODB_URI: 'postgres://localhost:5432/db' })).toThrow(
        /MONGODB_URI must start with mongodb:\/\//
      );
    });

    it('requires MONGODB_URI in production', () => {
      expect(() => loadEnv({ NODE_ENV: 'production' })).toThrow(
        /MONGODB_URI is required in production/
      );
    });
  });

  describe('URI redaction and connection lifecycle', () => {
    it('redacts embedded credentials from MongoDB URIs', () => {
      const redacted = redactMongoUri('mongodb+srv://admin:s3cr3tPass@cluster.example.net/db');
      expect(redacted).toBe('mongodb+srv://***:***@cluster.example.net/db');
      expect(redacted).not.toContain('admin');
      expect(redacted).not.toContain('s3cr3tPass');
    });

    it('reports disconnected state when no connection is open', () => {
      expect(getDatabaseStatus()).toBe('disconnected');
    });

    it('connects with safe options and propagates errors cleanly', async () => {
      const connectSpy = jest.spyOn(mongoose, 'connect').mockResolvedValueOnce(mongoose);

      await connectDatabase({ uri: 'mongodb://127.0.0.1:27017/flowforge_test' });

      expect(connectSpy).toHaveBeenCalledWith('mongodb://127.0.0.1:27017/flowforge_test', {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
        autoIndex: true,
      });

      connectSpy.mockRejectedValueOnce(new Error('ECONNREFUSED'));
      await expect(
        connectDatabase({ uri: 'mongodb://127.0.0.1:27017/flowforge_test' })
      ).rejects.toThrow('ECONNREFUSED');
    });

    it('skips disconnect when already disconnected', async () => {
      const disconnectSpy = jest.spyOn(mongoose, 'disconnect').mockResolvedValueOnce();
      await disconnectDatabase();
      expect(disconnectSpy).not.toHaveBeenCalled();
    });
  });

  describe('Migration runner', () => {
    it('applies pending migrations and skips already-applied migrations', async () => {
      const appliedIds = new Set();
      const fakeCollection = {
        findOne: jest.fn(async ({ _id }) => (appliedIds.has(_id) ? { _id } : null)),
        insertOne: jest.fn(async ({ _id }) => {
          appliedIds.add(_id);
          return { acknowledged: true };
        }),
      };

      jest.spyOn(mongoose, 'connect').mockResolvedValue(mongoose);
      const originalDb = mongoose.connection.db;
      mongoose.connection.db = {
        collection: jest.fn(() => fakeCollection),
      };

      try {
        for (const Model of Object.values(models)) {
          jest.spyOn(Model, 'createCollection').mockResolvedValue({});
          jest.spyOn(Model, 'createIndexes').mockResolvedValue([]);
        }

        const firstRun = await runMigrations();
        expect(firstRun.applied).toEqual([migrations[0].id]);
        expect(firstRun.skipped).toEqual([]);

        const secondRun = await runMigrations();
        expect(secondRun.applied).toEqual([]);
        expect(secondRun.skipped).toEqual([migrations[0].id]);
      } finally {
        mongoose.connection.db = originalDb;
      }
    });
  });
});
