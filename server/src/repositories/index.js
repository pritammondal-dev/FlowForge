'use strict';

module.exports = {
  userRepository: require('./user.repository'),
  workspaceRepository: require('./workspace.repository'),
  workspaceMembershipRepository: require('./workspaceMembership.repository'),
  workflowRepository: require('./workflow.repository'),
  workflowVersionRepository: require('./workflowVersion.repository'),
  executionRepository: require('./execution.repository'),
  executionStepLogRepository: require('./executionStepLog.repository'),
  leadRepository: require('./lead.repository'),
  credentialRepository: require('./credential.repository'),
};
