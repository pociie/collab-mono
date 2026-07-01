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
  WorkflowArtifactExpectation,
  WorkflowControlSurface,
} from '../../../../domain/prompt-run/index.js';
import type {
  NegotiationSessionKind,
} from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  NegotiationCoordinationPublisher,
} from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  RunNegotiationSession,
} from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import {
  coordinationFromNegotiation,
} from '../../../../domain/coordination/index.js';
import {
  PromptRunNegotiationOpeningProjection,
} from '../../../../domain/prompt-run/index.js';
import type {
  NegotiationSessions,
} from '../prompt-run/collaboration/prompt-run-negotiation-collaborations.js';
import type {
  RunTraceCollaboration,
} from '../../../ports/outbound/run/run-state-collaboration.js';
import type {
  PromptRouteControl,
} from '../prompt-route/index.js';
import {
  systemNegotiationSessionId,
  type NegotiationSessionIdProvider,
} from './negotiation-session-opening-collaborators.js';

export type {
  NegotiationSessionIdProvider,
} from './negotiation-session-opening-collaborators.js';

interface NegotiationSessionOpeningDependencies {
  readonly runNegotiationSession: RunNegotiationSession;
  readonly negotiations: NegotiationSessions;
  readonly runs: RunTraceCollaboration;
  readonly clientPublisher: NegotiationCoordinationPublisher;
  readonly sessionId?: NegotiationSessionIdProvider;
}

export interface OpenNegotiationSessionInput extends NegotiationSessionOpeningDependencies {
  readonly client: ChatPromptClientPort;
  readonly requestRef: PromptRunRequestRef;
  readonly orchestratorRun: OrchestratorRun;
  readonly primaryRun: SubAgentRun;
  readonly subAgentRuns: readonly SubAgentRun[];
  readonly title: string;
  readonly summary: string;
  readonly kind: NegotiationSessionKind;
  readonly requestedPermissions?: readonly string[];
  readonly risks?: readonly string[];
  readonly consensus?: ConsensusReport;
  readonly traceEventIds?: readonly string[];
  readonly controlSurface?: WorkflowControlSurface;
  readonly artifactExpectations?: readonly WorkflowArtifactExpectation[];
}

export interface OpenRouteControlSurfaceNegotiationsInput extends NegotiationSessionOpeningDependencies {
  readonly client: ChatPromptClientPort;
  readonly requestRef: PromptRunRequestRef;
  readonly orchestratorRun: OrchestratorRun;
  readonly primaryRun: SubAgentRun;
  readonly routeControl: PromptRouteControl;
  readonly includePermissionGates?: boolean;
}

export function openNegotiationSession(input: OpenNegotiationSessionInput): CoordinationNegotiationSessionRecord {
  const uniqueRuns = new Map<string, SubAgentRun>();
  uniqueRuns.set(input.primaryRun.id, input.primaryRun);
  for (const run of input.subAgentRuns) uniqueRuns.set(run.id, run);

  const session: CoordinationNegotiationSessionRecord = {
    ...input.runNegotiationSession.conduct({
      id: (input.sessionId ?? systemNegotiationSessionId)(),
      requestRefId: input.requestRef.id,
      orchestratorRunId: input.orchestratorRun.id,
      primarySubAgentRunId: input.primaryRun.id,
      subAgentRuns: [...uniqueRuns.values()].map(run => ({
        id: run.id,
        label: run.label,
        output: run.output,
      })),
      trigger: {
        kind: input.kind,
        title: input.title,
        summary: input.summary,
        requestedPermissions: input.requestedPermissions,
        risks: input.risks,
      },
      consensus: input.consensus,
      traceEventIds: input.traceEventIds,
    }),
    ...(input.controlSurface ? { controlSurface: input.controlSurface } : {}),
    ...(input.artifactExpectations?.length ? { artifactExpectations: input.artifactExpectations } : {}),
  };

  input.negotiations.open(session);
  input.clientPublisher.negotiationSessionStarted(input.client, session);
  input.clientPublisher.coordinationRequested(input.client, coordinationFromNegotiation(session));
  input.runs.emitRunTrace(input.client, PromptRunNegotiationOpeningProjection.openedTrace({
    runId: input.primaryRun.id,
    session,
  }));

  return session;
}

export function openRouteControlSurfaceNegotiations(input: OpenRouteControlSurfaceNegotiationsInput): void {
  for (const request of input.routeControl.negotiationRequests({ includePermissionGates: input.includePermissionGates })) {
    openNegotiationSession({
      ...input,
      subAgentRuns: [],
      title: request.title,
      summary: request.summary,
      kind: request.kind,
      controlSurface: request.controlSurface,
      artifactExpectations: request.artifactExpectations,
      requestedPermissions: request.requestedPermissions,
      risks: request.risks,
    });
  }
}
