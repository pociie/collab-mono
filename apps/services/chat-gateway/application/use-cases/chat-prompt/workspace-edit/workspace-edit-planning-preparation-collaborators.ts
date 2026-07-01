import type {
  ChatPromptClientConnectionPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  WorkspaceEditPlan,
} from '../../../../domain/prompt-run/index.js';
import type {
  EvaluateContextSufficiency,
  GenerateStructuredOutput,
  PrepareRuntimeExecution,
  RunNegotiationSession,
} from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  WorkspaceEditApprovalPublisher,
} from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  HandoffReloadRequestStore,
} from '../../../ports/outbound/session/handoff-reload-request-store.js';
import type {
  WorkspaceEditPlanningPreparationCollaboration,
} from '../../../ports/outbound/run/workspace-edit-run-collaboration.js';
import type {
  NegotiationSessions,
} from '../prompt-run/collaboration/prompt-run-negotiation-collaborations.js';
import type {
  PromptRunLookup,
} from '../../../ports/outbound/run/prompt-run-lookup.js';
import {
  type WorkspaceEditPreExecutionInterruptionInput,
  WorkspaceEditPreExecutionInterruptionResponse,
} from '../pre-execution/workspace-edit-pre-execution-interruption-response.js';
import {
  type WorkspaceEditPlanCreationInput,
  WorkspaceEditPlanCreation,
} from './workspace-edit-plan-creation.js';
import {
  type WorkspaceEditRunOpeningInput,
  WorkspaceEditPlanningRunOpening,
} from './workspace-edit-planning-run-opening.js';
import {
  type WorkspaceEditRouteControlNegotiationInput,
  WorkspaceEditRouteControlNegotiationOpening,
} from './workspace-edit-route-control-negotiation-opening.js';
import {
  type WorkspaceEditRuntimePreparationInput,
  WorkspaceEditRuntimePreparation,
} from './workspace-edit-runtime-preparation.js';
import type {
  ManifestPreparationResult,
} from '../runtime-manifest/runtime-manifest-preparation.js';

export interface WorkspaceEditPlanningRunOpener {
  open(input: WorkspaceEditRunOpeningInput): SubAgentRun;
}

export interface WorkspaceEditPlanningRouteControlNegotiator {
  open(input: WorkspaceEditRouteControlNegotiationInput): void;
}

export interface WorkspaceEditRuntimePreparer {
  prepare(input: WorkspaceEditRuntimePreparationInput): ManifestPreparationResult;
}

export interface WorkspaceEditPlanCreator {
  create(input: WorkspaceEditPlanCreationInput): Promise<{
    readonly plan: WorkspaceEditPlan;
    readonly subAgentRun: SubAgentRun;
  }>;
}

export interface WorkspaceEditPreExecutionInterruptionPublisher {
  publish(input: WorkspaceEditPreExecutionInterruptionInput): void;
}

export interface WorkspaceEditPlanningPreparationContext {
  readonly runOpening: WorkspaceEditPlanningRunOpener;
  readonly routeControlNegotiation: WorkspaceEditPlanningRouteControlNegotiator;
  readonly runtimePreparation: WorkspaceEditRuntimePreparer;
  readonly planCreation: WorkspaceEditPlanCreator;
  readonly preExecutionInterruptionResponse: WorkspaceEditPreExecutionInterruptionPublisher;
}

export interface WorkspaceEditPlanningPreparationContextInput {
  readonly client: ChatPromptClientConnectionPort;
  readonly runs: WorkspaceEditPlanningPreparationCollaboration;
  readonly promptRunLookup: PromptRunLookup;
  readonly runNegotiationSession: RunNegotiationSession;
  readonly negotiations: NegotiationSessions;
  readonly clientPublisher: WorkspaceEditApprovalPublisher;
  readonly prepareRuntimeExecution: PrepareRuntimeExecution;
  readonly evaluateSufficiency: EvaluateContextSufficiency;
  readonly handoffReloadRequests?: HandoffReloadRequestStore;
  readonly generateStructuredOutput: GenerateStructuredOutput;
  readonly runOpening?: WorkspaceEditPlanningRunOpener;
  readonly routeControlNegotiation?: WorkspaceEditPlanningRouteControlNegotiator;
  readonly runtimePreparation?: WorkspaceEditRuntimePreparer;
  readonly planCreation?: WorkspaceEditPlanCreator;
  readonly preExecutionInterruptionResponse?: WorkspaceEditPreExecutionInterruptionPublisher;
}

export const createWorkspaceEditPlanningPreparationContext = (
  input: WorkspaceEditPlanningPreparationContextInput,
): WorkspaceEditPlanningPreparationContext => ({
  runOpening: input.runOpening ?? WorkspaceEditPlanningRunOpening.from({
    client: input.client,
    runs: input.runs,
    promptRunLookup: input.promptRunLookup,
  }),
  routeControlNegotiation: input.routeControlNegotiation ?? WorkspaceEditRouteControlNegotiationOpening.from({
    runNegotiationSession: input.runNegotiationSession,
    negotiations: input.negotiations,
    runs: input.runs,
    clientPublisher: input.clientPublisher,
    client: input.client,
  }),
  runtimePreparation: input.runtimePreparation ?? WorkspaceEditRuntimePreparation.from({
    client: input.client,
    runs: input.runs,
    prepareRuntimeExecution: input.prepareRuntimeExecution,
    evaluateSufficiency: input.evaluateSufficiency,
    handoffReloadRequests: input.handoffReloadRequests,
  }),
  planCreation: input.planCreation ?? WorkspaceEditPlanCreation.from({
    client: input.client,
    clientPublisher: input.clientPublisher,
    runs: input.runs,
    generateStructuredOutput: input.generateStructuredOutput,
  }),
  preExecutionInterruptionResponse: input.preExecutionInterruptionResponse
    ?? WorkspaceEditPreExecutionInterruptionResponse.from({
      runNegotiationSession: input.runNegotiationSession,
      negotiations: input.negotiations,
      runs: input.runs,
      clientPublisher: input.clientPublisher,
      client: input.client,
    }),
});
