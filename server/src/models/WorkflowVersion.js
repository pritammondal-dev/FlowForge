'use strict';

const mongoose = require('mongoose');

const versionGraphSchema = new mongoose.Schema(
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

const workflowVersionSchema = new mongoose.Schema(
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
    versionNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    graph: {
      type: versionGraphSchema,
      required: true,
    },
    triggerConfig: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    publishedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    publishedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    collection: 'workflow_versions',
    timestamps: false,
  }
);

workflowVersionSchema.index({ workflowId: 1, versionNumber: -1 }, { unique: true });
workflowVersionSchema.index({ workspaceId: 1, workflowId: 1 });

/**
 * Enforces immutability of published workflow versions (AGENTS.md Rule 11).
 */
function blockVersionMutation() {
  return new Error('Published WorkflowVersion documents are immutable and cannot be modified');
}

workflowVersionSchema.pre('save', function guardImmutableSave() {
  if (!this.isNew) {
    throw blockVersionMutation();
  }
});

workflowVersionSchema.pre(
  ['updateOne', 'updateMany', 'findOneAndUpdate', 'replaceOne', 'findOneAndReplace'],
  function guardImmutableUpdate() {
    throw blockVersionMutation();
  }
);

module.exports = mongoose.model('WorkflowVersion', workflowVersionSchema);
