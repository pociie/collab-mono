import type {
  ConsensusReport,
  WorkflowAIToolPolicy,
} from '../runtime/prompt-run-runtime-snapshots.js';
import type {
  PromptRunRequestRef,
  PromptRunTaskRef,
} from '../snapshot/prompt-run-ref.js';
import type {
  RouteExecutionAuthorityAssessment,
} from '../route/route-execution-authority-assessment.js';
import type {
  WorkspaceEditPlan,
} from './workspace-edit-plan.js';
import type {
  RuntimeManifestLoadedContext,
} from '../runtime/prompt-run-runtime-manifest.js';

export type WorkspaceEditApprovalRuntimeDecisionKind =
  | 'context'
  | 'skill'
  | 'mcp'
  | 'assistant_hook'
  | 'runtime_policy_hook'
  | 'tool'
  | 'consensus';

export type WorkspaceEditApprovalRuntimeDecisionStatus =
  | 'selected'
  | 'allowed'
  | 'blocked'
  | 'requires_approval'
  | 'warning'
  | 'not_applicable';

export interface WorkspaceEditApprovalRuntimeDecision {
  readonly kind: WorkspaceEditApprovalRuntimeDecisionKind;
  readonly name: string;
  readonly status: WorkspaceEditApprovalRuntimeDecisionStatus;
  readonly source?: string;
  readonly reason?: string;
}

export type WorkspaceEditApprovalStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

export interface WorkspaceEditApprovalResolutionCommand {
  readonly approvalId: string;
  readonly approved: boolean;
  readonly resolvedAt: number;
}

export interface WorkspaceEditApprovalRequest {
  readonly id: string;
  readonly orchestratorRunId: string;
  readonly subAgentRunId: string;
  readonly requestRefId: string;
  readonly title: string;
  readonly summary: string;
  readonly reason: string;
  readonly action: 'workspace_edit' | 'tool_use' | 'shell_command';
  readonly status: WorkspaceEditApprovalStatus;
  readonly requestedAt: number;
  readonly resolvedAt?: number;
  readonly files?: readonly { readonly path: string; readonly action: 'create' | 'update'; readonly patch?: string }[];
  readonly detail?: {
    readonly route: string;
    readonly manifestSnapshotId?: string;
    readonly handoffPackageIds?: readonly string[];
    readonly contextRefCount?: number;
    readonly toolPolicy?: unknown;
    readonly requiredApprovals?: readonly string[];
    readonly decisions: readonly WorkspaceEditApprovalRuntimeDecision[];
    readonly consensus?: {
      readonly decision: string;
      readonly agreementScore: number;
      readonly quorumStatus: string;
      readonly dissentCount: number;
      readonly unresolvedRisks: readonly string[];
      readonly recommendations: readonly string[];
    };
  };
}

export interface PendingWorkspaceEditApproval {
  readonly approval: WorkspaceEditApprovalRequest;
  readonly socketId: string;
  readonly workspacePath: string;
  readonly teamId?: string;
  readonly userId?: string;
  readonly mcpDescriptorApprovalPins?: readonly {
    readonly agentId: string;
    readonly serverName: string;
    readonly descriptorHash?: string;
    readonly source?: string;
    readonly version?: string;
    readonly approvedAt: number;
    readonly approvalId?: string;
  }[];
  readonly plan: WorkspaceEditPlan;
  readonly requestRef: PromptRunRequestRef;
  readonly taskRef?: PromptRunTaskRef;
}

export type WorkspaceEditApprovalResolution =
  | { readonly outcome: 'missing' }
  | {
      readonly outcome: 'accepted';
      readonly approval: WorkspaceEditApprovalRequest;
      readonly pending: PendingWorkspaceEditApproval;
    }
  | {
      readonly outcome: 'rejected';
      readonly approval: WorkspaceEditApprovalRequest;
      readonly pending: PendingWorkspaceEditApproval;
    };

export interface WorkspaceEditApprovalRequestRunRef {
  readonly id: string;
}

export interface WorkspaceEditApprovalRequestRef {
  readonly id: string;
}

export interface WorkspaceEditApprovalFilePlan {
  readonly path: string;
  readonly action: 'create' | 'update';
  readonly content?: string;
}

export interface WorkspaceEditApprovalPlanSnapshot {
  readonly summary: string;
  readonly files: readonly WorkspaceEditApprovalFilePlan[];
}

export interface WorkspaceEditApprovalManifestSnapshot {
  readonly id: string;
  readonly loadedContext?: readonly RuntimeManifestLoadedContext[];
  readonly skills: readonly {
    readonly name: string;
    readonly source: string;
    readonly description?: string;
    readonly loadMode?: string;
  }[];
  readonly mcps: readonly {
    readonly name: string;
    readonly transport?: string;
    readonly description?: string;
    readonly capabilitySnapshot?: {
      readonly requiresConsent?: boolean;
      readonly descriptorHash?: string;
      readonly approvedDescriptorHash?: string;
      readonly source?: string;
      readonly approvedSource?: string;
      readonly version?: string;
      readonly approvedVersion?: string;
    };
  }[];
  readonly assistantHooks?: readonly {
    readonly name: string;
    readonly source: string;
    readonly description?: string;
    readonly trigger?: string;
  }[];
  readonly assembly?: {
    readonly selectedRuntimePolicyHookNames?: readonly string[];
    readonly requiredApprovals?: readonly string[];
  };
}

export class WorkspaceEditApprovalManifest {
  private constructor(private readonly manifest: WorkspaceEditApprovalManifestSnapshot) {}

  static from(manifest: WorkspaceEditApprovalManifestSnapshot): WorkspaceEditApprovalManifest {
    return new WorkspaceEditApprovalManifest(manifest);
  }

  requiredRuntimeApprovals(): readonly string[] {
    return this.manifest.assembly?.requiredApprovals ?? [];
  }

  selectedRuntimePolicyHookNames(): readonly string[] {
    return this.manifest.assembly?.selectedRuntimePolicyHookNames ?? [];
  }

  loadedContextItems(): readonly NonNullable<WorkspaceEditApprovalManifestSnapshot['loadedContext']>[number][] {
    return this.manifest.loadedContext ?? [];
  }
}

export interface WorkspaceEditApprovalRequestProjectionInput {
  readonly approvalId: string;
  readonly requestedAt: number;
  readonly orchestratorRun: WorkspaceEditApprovalRequestRunRef;
  readonly subAgentRun: WorkspaceEditApprovalRequestRunRef;
  readonly requestRef: WorkspaceEditApprovalRequestRef;
  readonly plan: WorkspaceEditApprovalPlanSnapshot;
  readonly manifest: WorkspaceEditApprovalManifestSnapshot;
  readonly handoffPackageIds: readonly string[];
  readonly contextRefCount: number;
  readonly toolPolicy: WorkflowAIToolPolicy;
  readonly routeExecutionAuthority: RouteExecutionAuthorityAssessment;
  readonly consensus?: ConsensusReport;
  readonly gateSummary: string;
}

export interface WorkspaceEditApprovalRequestProjectionSnapshot {
  readonly id: string;
  readonly orchestratorRunId: string;
  readonly subAgentRunId: string;
  readonly requestRefId: string;
  readonly title: string;
  readonly summary: string;
  readonly reason: string;
  readonly action: 'workspace_edit';
  readonly status: 'pending';
  readonly requestedAt: number;
  readonly files: readonly {
    readonly path: string;
    readonly action: 'create' | 'update';
    readonly patch: string;
  }[];
  readonly detail: {
    readonly route: 'workspace_edit_plan';
    readonly manifestSnapshotId: string;
    readonly handoffPackageIds: readonly string[];
    readonly contextRefCount: number;
    readonly toolPolicy: WorkflowAIToolPolicy;
    readonly requiredApprovals: readonly string[];
    readonly decisions: readonly WorkspaceEditApprovalRuntimeDecision[];
    readonly consensus?: ConsensusReport;
  };
}
