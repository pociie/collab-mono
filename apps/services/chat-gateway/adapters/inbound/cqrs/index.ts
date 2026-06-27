import { ResolveWorkspaceApprovalHandler } from './handlers/resolve-workspace-approval.handler.js';
import {
  WorkspaceApprovalAcceptedHandler,
  WorkspaceApprovalRejectedHandler,
} from './handlers/workspace-approval-events.handler.js';

export const chatCommandHandlers = [
  ResolveWorkspaceApprovalHandler,
];

export const chatEventHandlers = [
  WorkspaceApprovalAcceptedHandler,
  WorkspaceApprovalRejectedHandler,
];
