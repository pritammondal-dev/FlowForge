'use strict';

module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.js'],
  testPathIgnorePatterns: ['/node_modules/', 'database\\.integration\\.test\\.js$'],
  collectCoverageFrom: ['src/**/*.js', '!src/server.js'],
  clearMocks: true,
};
