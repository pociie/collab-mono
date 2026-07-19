import type {
  AgentCoordinationProposal,
  CoordinationRequest,
  CoordinationRequiredDecision,
} from './coordination-conversation-snapshots.js';
import {
  coordinationWithDecisionSurface,
} from './coordination-adjustment.js';
import type {
  NegotiationCoordinationSession,
} from './coordination-request-types.js';

export type {
  NegotiationCoordinationSession,
} from './coordination-request-types.js';
export type {
  CoordinationRequest,
} from './coordination-conversation-snapshots.js';

function requiredDecisionFor(session: NegotiationCoordinationSession): CoordinationRequiredDecision {
  if (session.decisionOwner === 'user') return 'user';
  if (session.decisionOwner === 'orchestrator') return 'orchestrator';
  if (session.decisionOwner === 'quorum') return 'quorum';
  return 'orchestrator';
}

function proposalsFor(session: NegotiationCoordinationSession): readonly AgentCoordinationProposal[] {
  return session.rounds.flatMap(round => round.proposals.map(proposal => ({
    id: proposal.id,
    agentRunId: proposal.participantRunId,
    agentLabel: proposal.participantLabel,
    stance: proposal.stance,
    confidence: proposal.confidence,
    rationale: proposal.rationale,
    requestedPermissions: proposal.requestedPermissions,
    suggestedChanges: proposal.suggestedChanges,
    risks: proposal.risks,
    traceEventIds: proposal.traceEventIds,
    createdAt: proposal.createdAt,
  })));
}

export function coordinationFromNegotiation(session: NegotiationCoordinationSession): CoordinationRequest {
  return coordinationWithDecisionSurface({
    id: session.id,
    orchestratorRunId: session.orchestratorRunId,
    subAgentRunIds: session.subAgentRunIds,
    requestRefId: session.requestRefId,
    kind: session.kind,
    status: session.status,
    title: session.title,
    summary: session.summary,
    requiredDecision: requiredDecisionFor(session),
    proposals: proposalsFor(session),
    responses: session.responses,
    recommendedAction: session.recommendedAction,
    controlSurface: session.controlSurface,
    artifactExpectations: session.artifactExpectations,
    createdAt: session.createdAt,
    updatedAt: session.updatedAt,
    resolvedAt: session.resolvedAt,
  });
}

export function coordinationsFromNegotiations(
  sessions: readonly NegotiationCoordinationSession[],
): readonly CoordinationRequest[] {
  return sessions.map(coordinationFromNegotiation);
}
