import type { Provider } from '@nestjs/common';
import {
  WORKSPACE_APPROVAL_RESOLUTION_PROVIDERS,
  createWorkspaceApprovalResolutionEvents,
  createWorkspaceApprovalResolutionRequester,
} from './workspace-approval-resolution.providers.js';
import {
  WORKSPACE_APPROVAL_WORKFLOW_PROVIDERS,
} from './workspace-approval-workflow.providers.js';

export {
  createWorkspaceApprovalResolutionEvents,
  createWorkspaceApprovalResolutionRequester,
};

export const WORKSPACE_APPROVAL_PROVIDERS: Provider[] = [
  ...WORKSPACE_APPROVAL_WORKFLOW_PROVIDERS,
  ...WORKSPACE_APPROVAL_RESOLUTION_PROVIDERS,
];
