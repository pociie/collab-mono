import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  PromptRunRequestRef,
} from '../../../../domain/prompt-run/index.js';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  NegotiationCoordinationPublisher,
} from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  RunNegotiationSession,
} from '../../../ports/inbound/chat-runtime-use-case-ports.js';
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
  openRouteControlSurfaceNegotiations,
  type OpenRouteControlSurfaceNegotiationsInput,
} from '../negotiation/negotiation-session-opening.js';

export interface RouteControlSurfaceNegotiationOpener {
  (input: OpenRouteControlSurfaceNegotiationsInput): void;
}

export interface WorkspaceEditRouteControlNegotiationInput {
  readonly requestRef: PromptRunRequestRef;
  readonly orchestratorRun: OrchestratorRun;
  readonly primaryRun: SubAgentRun;
  readonly routeControl: PromptRouteControl;
  readonly includePermissionGates?: boolean;
}

export class WorkspaceEditRouteControlNegotiationOpening {
  private constructor(private readonly context: {
    readonly client: ChatPromptClientPort;
    readonly runNegotiationSession: RunNegotiationSession;
    readonly negotiations: NegotiationSessions;
    readonly runs: RunTraceCollaboration;
    readonly clientPublisher: NegotiationCoordinationPublisher;
    readonly openRouteControlSurfaces: RouteControlSurfaceNegotiationOpener;
  }) {}

  static from(input: {
    readonly client: ChatPromptClientPort;
    readonly runNegotiationSession: RunNegotiationSession;
    readonly negotiations: NegotiationSessions;
    readonly runs: RunTraceCollaboration;
    readonly clientPublisher: NegotiationCoordinationPublisher;
    readonly openRouteControlSurfaces?: RouteControlSurfaceNegotiationOpener;
  }): WorkspaceEditRouteControlNegotiationOpening {
    return new WorkspaceEditRouteControlNegotiationOpening({
      client: input.client,
      runNegotiationSession: input.runNegotiationSession,
      negotiations: input.negotiations,
      runs: input.runs,
      clientPublisher: input.clientPublisher,
      openRouteControlSurfaces: input.openRouteControlSurfaces ?? openRouteControlSurfaceNegotiations,
    });
  }

  open(input: WorkspaceEditRouteControlNegotiationInput): void {
    this.context.openRouteControlSurfaces({
      runNegotiationSession: this.context.runNegotiationSession,
      negotiations: this.context.negotiations,
      runs: this.context.runs,
      clientPublisher: this.context.clientPublisher,
      client: this.context.client,
      requestRef: input.requestRef,
      orchestratorRun: input.orchestratorRun,
      primaryRun: input.primaryRun,
      routeControl: input.routeControl,
      includePermissionGates: input.includePermissionGates,
    });
  }
}
