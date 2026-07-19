import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  RouteExecutionAuthorityAssessment,
} from '../../../../domain/prompt-run/index.js';
import type {
  NegotiationCoordinationPublisher,
  ReplyStreamPublisher,
} from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  RunNegotiationSession,
} from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  NegotiationSessions,
} from '../prompt-run/collaboration/prompt-run-negotiation-collaborations.js';
import type {
  WorkspaceEditAccessBoundaryCollaboration,
} from '../../../ports/outbound/run/workspace-edit-run-collaboration.js';
import {
  type WorkspaceEditAccessBoundaryBlockedResponseInput,
  WorkspaceEditAccessBoundaryResponse,
} from './workspace-edit-access-boundary-response.js';
import {
  type WorkspaceEditAccessBoundaryRunOpeningInput,
  WorkspaceEditAccessBoundaryRunOpening,
} from './workspace-edit-access-boundary-run-opening.js';
import {
  type WorkspaceEditRouteControlNegotiationInput,
  WorkspaceEditRouteControlNegotiationOpening,
} from './workspace-edit-route-control-negotiation-opening.js';

export interface WorkspaceEditAccessBoundaryRunOpener {
  open(input: WorkspaceEditAccessBoundaryRunOpeningInput): SubAgentRun;
}

export interface WorkspaceEditAccessBoundaryRouteControlNegotiator {
  open(input: WorkspaceEditRouteControlNegotiationInput): void;
}

export interface WorkspaceEditAccessBoundaryResponder {
  publishBlockedByExecutionAuthority<TPolicy extends RouteExecutionAuthorityAssessment>(
    input: WorkspaceEditAccessBoundaryBlockedResponseInput<TPolicy>,
  ): SubAgentRun;
}

export interface WorkspaceEditAccessBoundaryResolutionContext {
  readonly runOpening: WorkspaceEditAccessBoundaryRunOpener;
  readonly routeControlNegotiation: WorkspaceEditAccessBoundaryRouteControlNegotiator;
  readonly accessBoundaryResponse: WorkspaceEditAccessBoundaryResponder;
}

export interface WorkspaceEditAccessBoundaryResolutionContextInput {
  readonly client: ChatPromptClientPort;
  readonly runs: WorkspaceEditAccessBoundaryCollaboration;
  readonly runNegotiationSession: RunNegotiationSession;
  readonly negotiations: NegotiationSessions;
  readonly clientPublisher: NegotiationCoordinationPublisher & ReplyStreamPublisher;
  readonly runOpening?: WorkspaceEditAccessBoundaryRunOpener;
  readonly routeControlNegotiation?: WorkspaceEditAccessBoundaryRouteControlNegotiator;
  readonly accessBoundaryResponse?: WorkspaceEditAccessBoundaryResponder;
}

export const createWorkspaceEditAccessBoundaryResolutionContext = (
  input: WorkspaceEditAccessBoundaryResolutionContextInput,
): WorkspaceEditAccessBoundaryResolutionContext => ({
  runOpening: input.runOpening ?? WorkspaceEditAccessBoundaryRunOpening.from({
    client: input.client,
    runs: input.runs,
  }),
  routeControlNegotiation: input.routeControlNegotiation ?? WorkspaceEditRouteControlNegotiationOpening.from({
    runNegotiationSession: input.runNegotiationSession,
    negotiations: input.negotiations,
    runs: input.runs,
    clientPublisher: input.clientPublisher,
    client: input.client,
  }),
  accessBoundaryResponse: input.accessBoundaryResponse ?? WorkspaceEditAccessBoundaryResponse.from({
    client: input.client,
    runs: input.runs,
    clientPublisher: input.clientPublisher,
  }),
});
