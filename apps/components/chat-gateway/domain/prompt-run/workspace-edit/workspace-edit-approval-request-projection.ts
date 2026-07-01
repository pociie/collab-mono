import {
  WorkspaceEditApprovalPatch,
} from './workspace-edit-approval-patch.js';
import {
  WorkspaceEditApprovalReason,
} from './workspace-edit-approval-reason.js';
import {
  WorkspaceEditApprovalAuthority,
  WorkspaceEditApprovalRuntimeDecisionSet,
} from './workspace-edit-approval-runtime-decisions.js';
import type {
  WorkspaceEditApprovalRequestProjectionInput,
  WorkspaceEditApprovalRequestProjectionSnapshot,
} from './workspace-edit-approval-request-types.js';
import {
  WorkspaceEditApprovalManifest,
} from './workspace-edit-approval-request-types.js';

export type {
  PendingWorkspaceEditApproval,
  WorkspaceEditApprovalResolution,
  WorkspaceEditApprovalFilePlan,
  WorkspaceEditApprovalManifestSnapshot,
  WorkspaceEditApprovalPlanSnapshot,
  WorkspaceEditApprovalRequest,
  WorkspaceEditApprovalRequestProjectionInput,
  WorkspaceEditApprovalRequestProjectionSnapshot,
  WorkspaceEditApprovalRequestRef,
  WorkspaceEditApprovalRequestRunRef,
  WorkspaceEditApprovalResolutionCommand,
  WorkspaceEditApprovalRuntimeDecision,
  WorkspaceEditApprovalRuntimeDecisionKind,
  WorkspaceEditApprovalRuntimeDecisionStatus,
  WorkspaceEditApprovalStatus,
} from './workspace-edit-approval-request-types.js';
export {
  WorkspaceEditApprovalPatch,
} from './workspace-edit-approval-patch.js';
export {
  WorkspaceEditApprovalManifest,
} from './workspace-edit-approval-request-types.js';
export {
  WorkspaceEditApprovalReason,
} from './workspace-edit-approval-reason.js';
export {
  WorkspaceEditApprovalAuthority,
  WorkspaceEditApprovalRuntimeDecisionSet,
} from './workspace-edit-approval-runtime-decisions.js';

export class WorkspaceEditApprovalRequestProjection {
  static from(
    input: WorkspaceEditApprovalRequestProjectionInput,
  ): WorkspaceEditApprovalRequestProjectionSnapshot {
    const runtimeDecisionSet = WorkspaceEditApprovalRuntimeDecisionSet.forRequest({
      manifest: input.manifest,
      consensus: input.consensus,
      consensusSummary: input.gateSummary,
      routeExecutionAuthority: input.routeExecutionAuthority,
    });
    return {
      id: input.approvalId,
      orchestratorRunId: input.orchestratorRun.id,
      subAgentRunId: input.subAgentRun.id,
      requestRefId: input.requestRef.id,
      title: '워크스페이스 파일 작성 승인',
      summary: input.plan.summary || `${input.plan.files.length}개 파일을 작성/수정하려고 합니다.`,
      reason: WorkspaceEditApprovalReason.forRequest({
        toolPolicy: input.toolPolicy,
        consensus: input.consensus,
        gateSummary: input.gateSummary,
      }).text(),
      action: 'workspace_edit',
      status: 'pending',
      requestedAt: input.requestedAt,
      files: input.plan.files.map(file => WorkspaceEditApprovalPatch.forFile(file).snapshot()),
      detail: {
        route: 'workspace_edit_plan',
        manifestSnapshotId: input.manifest.id,
        handoffPackageIds: input.handoffPackageIds,
        contextRefCount: input.contextRefCount,
        toolPolicy: input.toolPolicy,
        requiredApprovals: runtimeDecisionSet.requiredApprovals(),
        decisions: runtimeDecisionSet.decisions(),
        consensus: input.consensus,
      },
    };
  }
}
