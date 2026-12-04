'use strict';

const mongoose = require('mongoose');

const WORKSPACE_ROLES = Object.freeze(['owner', 'admin', 'editor', 'viewer']);

const workspaceMembershipSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    role: {
      type: String,
      enum: WORKSPACE_ROLES,
      required: true,
    },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    collection: 'workspace_memberships',
    timestamps: true,
  }
);

workspaceMembershipSchema.index({ workspaceId: 1, userId: 1 }, { unique: true });
workspaceMembershipSchema.index({ userId: 1 });

const WorkspaceMembership = mongoose.model('WorkspaceMembership', workspaceMembershipSchema);
WorkspaceMembership.ROLES = WORKSPACE_ROLES;

module.exports = WorkspaceMembership;
