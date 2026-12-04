'use strict';

const mongoose = require('mongoose');

const WORKFLOW_STATUSES = Object.freeze(['draft', 'published', 'archived']);

const graphSchema = new mongoose.Schema(
  {
    nodes: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    edges: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
  },
  { _id: false }
);

const workflowSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 160,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 1000,
    },
    status: {
      type: String,
      enum: WORKFLOW_STATUSES,
      default: 'draft',
    },
    draftGraph: {
      type: graphSchema,
      default: () => ({ nodes: [], edges: [] }),
    },
    activeVersionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'WorkflowVersion',
      default: null,
    },
    webhookToken: {
      type: String,
      trim: true,
      default: undefined,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    collection: 'workflows',
    timestamps: true,
  }
);

workflowSchema.index({ workspaceId: 1, updatedAt: -1 });
workflowSchema.index({ webhookToken: 1 }, { unique: true, sparse: true });

const Workflow = mongoose.model('Workflow', workflowSchema);
Workflow.STATUSES = WORKFLOW_STATUSES;

module.exports = Workflow;
