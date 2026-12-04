'use strict';

const mongoose = require('mongoose');
const { connectDatabase, disconnectDatabase } = require('../config/database');
const models = require('../models');

const MIGRATION_COLLECTION = 'schema_migrations';

const migrations = [
  {
    id: '001_initial_collections_and_indexes',
    description: 'Create core collections and synchronize schema indexes',
    async up() {
      const modelList = Object.values(models);
      const results = [];

      for (const Model of modelList) {
        await Model.createCollection();
        const dropped = await Model.syncIndexes();
        results.push({
          model: Model.modelName,
          collection: Model.collection.collectionName,
          droppedIndexes: dropped,
        });
      }

      return results;
    },
  },
];

/**
 * Runs pending database migrations idempotently and records applied versions.
 * @returns {Promise<{ applied: string[], skipped: string[] }>}
 */
async function runMigrations() {
  const connection = await connectDatabase({ autoIndex: false });
  const migrationCol = connection.db.collection(MIGRATION_COLLECTION);

  const applied = [];
  const skipped = [];

  for (const migration of migrations) {
    const existing = await migrationCol.findOne({ _id: migration.id });
    if (existing) {
      skipped.push(migration.id);
      continue;
    }

    const details = await migration.up();
    await migrationCol.insertOne({
      _id: migration.id,
      description: migration.description,
      details,
      appliedAt: new Date(),
    });
    applied.push(migration.id);
  }

  return { applied, skipped };
}

/* istanbul ignore next */
if (require.main === module) {
  runMigrations()
    .then(async (summary) => {
      console.info('[DB Migrate] Completed:', JSON.stringify(summary));
      await disconnectDatabase();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('[DB Migrate] Failed:', err.message);
      await mongoose.disconnect().catch(() => {});
      process.exit(1);
    });
}

module.exports = {
  MIGRATION_COLLECTION,
  migrations,
  runMigrations,
};
