'use strict';

const mongoose = require('mongoose');

const leadSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
    },
    name: {
      type: String,
      trim: true,
      default: '',
      maxlength: 160,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    phone: {
      type: String,
      trim: true,
      default: '',
      maxlength: 40,
    },
    budget: {
      type: Number,
      default: null,
      min: 0,
    },
    source: {
      type: String,
      trim: true,
      default: '',
      maxlength: 120,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    sourceExecutionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Execution',
      default: null,
    },
    idempotencyKey: {
      type: String,
      trim: true,
      default: undefined,
    },
  },
  {
    collection: 'leads',
    timestamps: true,
  }
);

leadSchema.index({ workspaceId: 1, createdAt: -1 });
leadSchema.index({ workspaceId: 1, email: 1 });
leadSchema.index({ workspaceId: 1, idempotencyKey: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model('Lead', leadSchema);
