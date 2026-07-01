import type { ConsensusReport } from '../../../domain/confidence/index.js';
import type {
  RuntimePolicyHookResult,
} from '../../runtime-policy-hooks.js';

export type NegotiationSessionKind =
  | 'permission_gate'
  | 'context_request'
  | 'agent_disagreement'
  | 'scope_adjustment'
  | 'tool_policy_adjustment'
  | 'handoff_review';

export type NegotiationSessionStatus =
  | 'open'
  | 'resolved'
  | 'rejected'
  | 'expired';

export type NegotiationDecisionOwner =
  | 'user'
  | 'orchestrator'
  | 'quorum'
  | 'policy';

export type NegotiationProposalStance =
  | 'approve'
  | 'reject'
  | 'request_context'
  | 'modify_scope'
  | 'defer';

export type NegotiationEvidenceKind =
  | 'missing_context'
  | 'approval_required'
  | 'scope_mismatch'
  | 'policy_blocked'
  | 'agent_disagreement'
  | 'risk_unresolved'
  | 'output_ready'
  | 'output_error';

export interface NegotiationEvidence {
  readonly kind: NegotiationEvidenceKind;
  readonly source: 'trigger' | 'consensus' | 'guardrail' | 'sub_agent_output' | 'runtime_trace';
  readonly severity?: 'info' | 'warning' | 'blocking';
  readonly summary: string;
  readonly traceEventId?: string;
}

export type NegotiationResolutionAction =
  | 'promote_to_approval'
  | 'apply_scope_change'
  | 'request_context'
  | 'resume_without_approval'
  | 'reject_and_cancel';

export interface NegotiationParticipant {
  readonly runId: string;
  readonly label: string;
  readonly role: 'orchestrator' | 'sub_agent' | 'policy' | 'tool';
}

export interface NegotiationProposal {
  readonly id: string;
  readonly participantRunId: string;
  readonly participantLabel: string;
  readonly stance: NegotiationProposalStance;
  readonly confidence: number;
  readonly rationale: string;
  readonly requestedPermissions: readonly string[];
  readonly suggestedChanges?: unknown;
  readonly risks: readonly string[];
  readonly traceEventIds: readonly string[];
  readonly evidence?: readonly NegotiationEvidence[];
  readonly createdAt: number;
}

export interface NegotiationRound {
  readonly id: string;
  readonly index: number;
  readonly status: 'collecting' | 'ready' | 'closed';
  readonly proposals: readonly NegotiationProposal[];
  readonly summary: string;
  readonly createdAt: number;
  readonly closedAt?: number;
}

export interface NegotiationResponse {
  readonly id: string;
  readonly responderId: string;
  readonly response: unknown;
  readonly createdAt: number;
}

export interface NegotiationSession {
  readonly id: string;
  readonly requestRefId: string;
  readonly orchestratorRunId: string;
  readonly subAgentRunIds: readonly string[];
  readonly kind: NegotiationSessionKind;
  readonly status: NegotiationSessionStatus;
  readonly title: string;
  readonly summary: string;
  readonly decisionOwner: NegotiationDecisionOwner;
  readonly participants: readonly NegotiationParticipant[];
  readonly rounds: readonly NegotiationRound[];
  readonly responses: readonly NegotiationResponse[];
  readonly recommendedAction: NegotiationResolutionAction;
  readonly consensus?: ConsensusReport;
  readonly createdAt: number;
  readonly updatedAt: number;
  readonly resolvedAt?: number;
}

export interface RunNegotiationSessionInput {
  readonly id: string;
  readonly requestRefId: string;
  readonly orchestratorRunId: string;
  readonly primarySubAgentRunId?: string;
  readonly subAgentRuns: readonly {
    readonly id: string;
    readonly label: string;
    readonly evidence?: readonly NegotiationEvidence[];
    readonly output?: {
      readonly kind: string;
      readonly summary: string;
      readonly content?: string;
      readonly data?: unknown;
    };
  }[];
  readonly trigger: {
    readonly kind: NegotiationSessionKind;
    readonly title: string;
    readonly summary: string;
    readonly requestedPermissions?: readonly string[];
    readonly risks?: readonly string[];
    readonly evidence?: readonly NegotiationEvidence[];
  };
  readonly consensus?: ConsensusReport;
  readonly evidence?: readonly NegotiationEvidence[];
  readonly guardrails?: readonly RuntimePolicyHookResult[];
  readonly traceEventIds?: readonly string[];
  readonly createdAt?: number;
}

export interface RunNegotiationSession {
  conduct(input: RunNegotiationSessionInput): NegotiationSession;
}
