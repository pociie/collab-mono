import {
  projectConversationRouteWorkflowExpectation,
} from '@collab/feature-conversation/read-model';
import type {
  AgentWorkflowRouteContract,
} from '../../../../ports/inbound/chat-conversation-use-case-ports.js';

export type PromptRunRouteWorkflowCoordinationKind =
  | 'approval_required'
  | 'missing_context'
  | 'review_required'
  | 'governance_blocked'
  | 'multi_agent_topology'
  | 'human_interrupt_topology';

export interface PromptRunRouteWorkflowExpectation {
  readonly routeId: string;
  readonly requestRefId: string;
  readonly routeKind: AgentWorkflowRouteContract['routeKind'];
  readonly topology: AgentWorkflowRouteContract['topology'];
  readonly workflowRefs: readonly string[];
  readonly routeLevelAgentRoles: readonly string[];
  readonly requiredEvidenceKinds: readonly string[];
  readonly outputContractKinds: readonly string[];
  readonly coordinationRequired: boolean;
  readonly coordinationKinds: readonly PromptRunRouteWorkflowCoordinationKind[];
  readonly findings: readonly string[];
  readonly source: 'gateway_route_handoff_projection';
}

export function projectPromptRunRouteWorkflowExpectation(input: {
  readonly contract: AgentWorkflowRouteContract;
  readonly workflowRefs?: readonly string[];
  readonly findings?: readonly string[];
}): PromptRunRouteWorkflowExpectation {
  const conversationProjection = projectConversationRouteWorkflowExpectation(input);
  return {
    ...conversationProjection,
    source: 'gateway_route_handoff_projection',
  };
}
