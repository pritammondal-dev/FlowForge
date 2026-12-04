'use strict';

const mongoose = require('mongoose');

const CREDENTIAL_TYPES = Object.freeze(['smtp', 'http_bearer', 'http_api_key']);

const credentialSchema = new mongoose.Schema(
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
      maxlength: 120,
    },
    type: {
      type: String,
      enum: CREDENTIAL_TYPES,
      required: true,
    },
    encryptedData: {
      type: String,
      required: true,
      select: false,
    },
    iv: {
      type: String,
      required: true,
      select: false,
    },
    authTag: {
      type: String,
      required: true,
      select: false,
    },
    keyVersion: {
      type: Number,
      default: 1,
      min: 1,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    collection: 'credentials',
    timestamps: true,
  }
);

credentialSchema.index({ workspaceId: 1, name: 1 }, { unique: true });

const Credential = mongoose.model('Credential', credentialSchema);
Credential.TYPES = CREDENTIAL_TYPES;

module.exports = Credential;
