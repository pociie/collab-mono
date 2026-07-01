import type {
  WorkspaceEditApprovalResolutionCommand,
  WorkspaceEditApprovalResolution,
} from '../../../../domain/prompt-run/index.js';

export const WORKSPACE_APPROVAL_RESOLUTION_REQUESTER = Symbol('WORKSPACE_APPROVAL_RESOLUTION_REQUESTER');

export interface WorkspaceApprovalResolutionRequester {
  resolve(request: WorkspaceEditApprovalResolutionCommand): Promise<WorkspaceEditApprovalResolution>;
}
