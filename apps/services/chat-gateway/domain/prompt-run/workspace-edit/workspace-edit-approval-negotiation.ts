import type {
  ConsensusReport,
} from '../runtime/prompt-run-runtime-snapshots.js';
import type {
  WorkspaceEditApprovalGateDecision,
} from './workspace-edit-approval-gate.js';
import {
  WorkspaceEditApprovalGateOutcome,
} from './workspace-edit-approval-gate-outcome.js';
import type {
  RouteExecutionAuthorityAssessment,
} from '../route/route-execution-authority-assessment.js';

export type WorkspaceEditApprovalNegotiationKind =
  | 'permission_gate'
  | 'context_request'
  | 'agent_disagreement';

export interface WorkspaceEditApprovalNegotiationDescription {
  readonly title: string;
}

export class WorkspaceEditApprovalNegotiation {
  private constructor(
    private readonly input: {
      readonly gate: WorkspaceEditApprovalGateDecision;
      readonly consensus?: ConsensusReport;
      readonly requiresWorkspaceApproval: boolean;
      readonly requiredRuntimeApprovals?: readonly string[];
    },
  ) {}

  static from(input: {
    readonly gate: WorkspaceEditApprovalGateDecision;
    readonly consensus?: ConsensusReport;
    readonly requiresWorkspaceApproval: boolean;
    readonly requiredRuntimeApprovals?: readonly string[];
  }): WorkspaceEditApprovalNegotiation {
    return new WorkspaceEditApprovalNegotiation(input);
  }

  static fromApprovalReview(input: {
    readonly gate: WorkspaceEditApprovalGateDecision;
    readonly consensus?: ConsensusReport;
    readonly routeExecutionAuthority: RouteExecutionAuthorityAssessment;
    readonly requiredRuntimeApprovals?: readonly string[];
  }): WorkspaceEditApprovalNegotiation {
    return new WorkspaceEditApprovalNegotiation({
      gate: input.gate,
      consensus: input.consensus,
      requiresWorkspaceApproval: input.routeExecutionAuthority.requiresWorkspaceApproval,
      requiredRuntimeApprovals: input.requiredRuntimeApprovals,
    });
  }

  kind(): WorkspaceEditApprovalNegotiationKind {
    const gateStep = WorkspaceEditApprovalGateOutcome.from(this.input.gate).step();
    if (gateStep.kind === 'closed_before_approval' && gateStep.reason === 'context_required') return 'context_request';
    if (this.input.consensus?.decision === 'stop') return 'agent_disagreement';
    return 'permission_gate';
  }

  description(): WorkspaceEditApprovalNegotiationDescription {
    return {
      title: '워크스페이스 파일 작성 권한 조정',
    };
  }

  requestedPermissions(): readonly string[] {
    return [
      ...(this.input.requiresWorkspaceApproval ? ['workspace.edit'] : []),
      ...(this.input.requiredRuntimeApprovals ?? []),
    ];
  }
}
