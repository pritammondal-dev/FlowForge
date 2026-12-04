'use strict';

const mongoose = require('mongoose');

const STEP_STATUSES = Object.freeze(['running', 'completed', 'failed', 'skipped']);

const stepErrorSchema = new mongoose.Schema(
  {
    message: { type: String, default: null },
    code: { type: String, default: null },
  },
  { _id: false }
);

const executionStepLogSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
    },
    executionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Execution',
      required: true,
    },
    nodeId: {
      type: String,
      required: true,
      trim: true,
    },
    nodeType: {
      type: String,
      required: true,
      trim: true,
    },
    actionType: {
      type: String,
      trim: true,
      default: null,
    },
    status: {
      type: String,
      enum: STEP_STATUSES,
      required: true,
    },
    attempt: {
      type: Number,
      default: 1,
      min: 1,
    },
    input: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    output: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    error: {
      type: stepErrorSchema,
      default: null,
    },
    startedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    finishedAt: {
      type: Date,
      default: null,
    },
    durationMs: {
      type: Number,
      default: null,
      min: 0,
    },
  },
  {
    collection: 'execution_step_logs',
    timestamps: false,
  }
);

executionStepLogSchema.index({ executionId: 1, startedAt: 1 });
executionStepLogSchema.index({ workspaceId: 1, executionId: 1 });

const ExecutionStepLog = mongoose.model('ExecutionStepLog', executionStepLogSchema);
ExecutionStepLog.STATUSES = STEP_STATUSES;

module.exports = ExecutionStepLog;
