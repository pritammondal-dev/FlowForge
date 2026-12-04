'use strict';

const mongoose = require('mongoose');

const TRIGGER_TYPES = Object.freeze(['manual', 'webhook']);
const EXECUTION_STATUSES = Object.freeze(['queued', 'running', 'completed', 'failed', 'cancelled']);

const executionErrorSchema = new mongoose.Schema(
  {
    message: { type: String, default: null },
    code: { type: String, default: null },
    nodeId: { type: String, default: null },
  },
  { _id: false }
);

const executionSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
    },
    workflowId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workflow',
      required: true,
    },
    workflowVersionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'WorkflowVersion',
      required: true,
    },
    triggerType: {
      type: String,
      enum: TRIGGER_TYPES,
      required: true,
    },
    triggerPayload: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    idempotencyKey: {
      type: String,
      trim: true,
      default: undefined,
    },
    status: {
      type: String,
      enum: EXECUTION_STATUSES,
      default: 'queued',
    },
    error: {
      type: executionErrorSchema,
      default: null,
    },
    startedAt: {
      type: Date,
      default: null,
    },
    finishedAt: {
      type: Date,
      default: null,
    },
  },
  {
    collection: 'executions',
    timestamps: true,
  }
);

executionSchema.index({ workspaceId: 1, createdAt: -1 });
executionSchema.index({ workflowId: 1, createdAt: -1 });
executionSchema.index({ workspaceId: 1, idempotencyKey: 1 }, { unique: true, sparse: true });

const Execution = mongoose.model('Execution', executionSchema);
Execution.TRIGGER_TYPES = TRIGGER_TYPES;
Execution.STATUSES = EXECUTION_STATUSES;

module.exports = Execution;
