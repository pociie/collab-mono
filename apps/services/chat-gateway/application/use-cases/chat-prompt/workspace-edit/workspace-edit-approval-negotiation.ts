import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  PromptRunRequestRef,
} from '../../../../domain/prompt-run/index.js';
import type {
  CoordinationNegotiationSessionRecord,
} from '../../../../domain/coordination/index.js';
import type {
  OrchestratorRun,
  SubAgentRun,
  ConsensusReport,
} from '../../../../domain/prompt-run/index.js';
import type {
  DynamicWorkflowConsensusMergeDecision,
  RunNegotiationSession,
} from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  NegotiationCoordinationPublisher,
} from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  NegotiationSessions,
} from '../prompt-run/collaboration/prompt-run-negotiation-collaborations.js';
import type {
  RunTraceCollaboration,
} from '../../../ports/outbound/run/run-state-collaboration.js';
import {
  openNegotiationSession,
} from '../negotiation/negotiation-session-opening.js';
import {
  WorkspaceEditApprovalNegotiation,
} from '../../../../domain/prompt-run/index.js';
import type {
  PromptRouteControl,
} from '../prompt-route/index.js';

interface WorkspaceEditApprovalNegotiationDependencies {
  readonly runNegotiationSession: RunNegotiationSession;
  readonly negotiations: NegotiationSessions;
  readonly runs: RunTraceCollaboration;
  readonly clientPublisher: NegotiationCoordinationPublisher;
}

export interface WorkspaceEditApprovalNegotiationCommand extends WorkspaceEditApprovalNegotiationDependencies {
  readonly client: ChatPromptClientPort;
  readonly requestRef: PromptRunRequestRef;
  readonly orchestratorRun: OrchestratorRun;
  readonly primaryRun: SubAgentRun;
  readonly companionRuns: readonly SubAgentRun[];
  readonly routeControl: PromptRouteControl;
  readonly gate: DynamicWorkflowConsensusMergeDecision;
  readonly consensus?: ConsensusReport;
  readonly consensusTraceId?: string;
  readonly negotiation?: WorkspaceEditApprovalNegotiation;
  readonly requiresWorkspaceApproval?: boolean;
  readonly requiredRuntimeApprovals?: readonly string[];
}

export function openWorkspaceEditApprovalNegotiation(
  command: WorkspaceEditApprovalNegotiationCommand,
): CoordinationNegotiationSessionRecord {
  const permissionGate = command.routeControl.permissionGate();
  const artifactExpectations = command.routeControl.artifactExpectations();
  const negotiation = command.negotiation ?? WorkspaceEditApprovalNegotiation.from({
    gate: command.gate,
    consensus: command.consensus,
    requiresWorkspaceApproval: command.requiresWorkspaceApproval ?? false,
    requiredRuntimeApprovals: command.requiredRuntimeApprovals,
  });
  const description = negotiation.description();
  return openNegotiationSession({
    runNegotiationSession: command.runNegotiationSession,
    negotiations: command.negotiations,
    runs: command.runs,
    clientPublisher: command.clientPublisher,
    client: command.client,
    requestRef: command.requestRef,
    orchestratorRun: command.orchestratorRun,
    primaryRun: command.primaryRun,
    subAgentRuns: command.companionRuns,
    title: description.title,
    summary: command.gate.summary,
    kind: negotiation.kind(),
    requestedPermissions: negotiation.requestedPermissions(),
    risks: command.consensus?.unresolvedRisks,
    consensus: command.consensus,
    traceEventIds: command.consensusTraceId ? [command.consensusTraceId] : undefined,
    ...(permissionGate ? { controlSurface: permissionGate } : {}),
    ...(artifactExpectations.length ? { artifactExpectations } : {}),
  });
}
