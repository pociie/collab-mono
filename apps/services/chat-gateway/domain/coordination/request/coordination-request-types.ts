import type {
  AgentCoordinationProposal,
  CoordinationRequest,
} from './coordination-conversation-snapshots.js';

export interface NegotiationCoordinationSession {
  readonly id: string;
  readonly orchestratorRunId: string;
  readonly subAgentRunIds: readonly string[];
  readonly requestRefId: string;
  readonly kind: CoordinationRequest['kind'];
  readonly status: CoordinationRequest['status'];
  readonly title: string;
  readonly summary: string;
  readonly decisionOwner: 'user' | 'orchestrator' | 'quorum' | 'policy';
  readonly participants?: readonly unknown[];
  readonly rounds: readonly {
    readonly id?: string;
    readonly index?: number;
    readonly status?: 'collecting' | 'ready' | 'closed';
    readonly proposals: readonly {
      readonly id: string;
      readonly participantRunId: string;
      readonly participantLabel: string;
      readonly stance: AgentCoordinationProposal['stance'];
      readonly confidence: number;
      readonly rationale: string;
      readonly requestedPermissions?: readonly string[];
      readonly suggestedChanges?: unknown;
      readonly risks?: readonly string[];
      readonly traceEventIds?: readonly string[];
      readonly evidence?: readonly unknown[];
      readonly createdAt: number;
    }[];
    readonly summary?: string;
    readonly createdAt?: number;
    readonly closedAt?: number;
  }[];
  readonly responses: CoordinationRequest['responses'];
  readonly recommendedAction: CoordinationRequest['recommendedAction'];
  readonly consensus?: unknown;
  readonly controlSurface?: CoordinationRequest['controlSurface'];
  readonly artifactExpectations?: CoordinationRequest['artifactExpectations'];
  readonly createdAt: number;
  readonly updatedAt: number;
  readonly resolvedAt?: number;
}
