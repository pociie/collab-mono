import type {
  WorkspaceEditApprovalResolutionCommand,
  WorkspaceEditApprovalResolution,
} from '../../../domain/prompt-run/index.js';

export const RESOLVE_WORKSPACE_APPROVAL_REQUEST = Symbol('RESOLVE_WORKSPACE_APPROVAL_REQUEST');

export interface ResolveWorkspaceApprovalRequest {
  resolve(request: WorkspaceEditApprovalResolutionCommand): WorkspaceEditApprovalResolution;
}
