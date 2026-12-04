'use strict';

const User = require('../models/User');
const { handleDbError } = require('./base.repository');

async function createUser(data) {
  try {
    return await User.create(data);
  } catch (err) {
    return handleDbError(err);
  }
}

async function findUserById(userId) {
  try {
    return await User.findById(userId).exec();
  } catch (err) {
    return handleDbError(err);
  }
}

async function findUserByEmail(email, { includePasswordHash = false } = {}) {
  try {
    const query = User.findOne({ email: String(email).toLowerCase().trim() });
    if (includePasswordHash) {
      query.select('+passwordHash');
    }
    return await query.exec();
  } catch (err) {
    return handleDbError(err);
  }
}

module.exports = {
  createUser,
  findUserById,
  findUserByEmail,
};
