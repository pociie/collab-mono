import type { Provider } from '@nestjs/common';
import {
  MCP_DESCRIPTOR_APPROVAL_CACHE,
  type McpDescriptorApprovalCache,
} from '../application/ports/outbound/agent-artifact/mcp-descriptor-approval-cache.js';
import {
  CHAT_CONTEXT_REVIEWER_FACTORY,
  type ChatContextReviewerFactory,
} from '../application/ports/outbound/context/context-reviewer.js';
import {
  WORKSPACE_CONTEXT_LOADER,
  type WorkspaceContextLoader,
} from '../application/ports/outbound/context/workspace-context-loader.js';
import {
  DECIDE_CONVERSATION_PURPOSE,
  ROUTE_INSTRUCTION_REQUEST,
  type DecideConversationPurpose,
  type RouteInstructionRequest,
} from '../application/ports/inbound/chat-conversation-use-case-ports.js';
import {
  DERIVE_RUNTIME_EXECUTION_PROFILE,
  MERGE_DYNAMIC_WORKFLOW_CONSENSUS,
  PREPARE_RUNTIME_MODE_MODEL_EXECUTION,
  PREPARE_COMPANION_AGENT_TURN,
  PREPARE_DYNAMIC_WORKFLOW_EXECUTION,
  PREPARE_RUNTIME_EXECUTION,
  RUN_NEGOTIATION_SESSION,
  type MergeDynamicWorkflowConsensus,
  type PrepareCompanionAgentTurn,
  type PrepareDynamicWorkflowExecution,
  type PrepareRuntimeExecution,
  type RunNegotiationSession,
  type OpenRuntimeRouteSession,
  type CloseRuntimeRouteSession,
  type DeriveRuntimeExecutionProfile,
  type PrepareRuntimeModeModelExecution,
} from '../application/ports/inbound/chat-runtime-use-case-ports.js';
import {
  RUNTIME_MODEL_INTERACTIONS,
  type RuntimeModelInteractions,
} from '../application/ports/outbound/runtime/runtime-model-interactions.js';
import {
  TEAM_MODEL_SETTINGS_READER,
  type TeamModelSettingsReader,
} from '../application/ports/outbound/model-settings/team-model-settings.js';
import {
  CHAT_PROMPT_CLIENT_PUBLISHER,
  type ChatPromptClientPublisher,
} from '../application/ports/outbound/publisher/chat-prompt-client-publisher.js';
import {
  ROUTING_KNOWLEDGE_RETRIEVER,
  type RoutingKnowledgeRetriever,
} from '../application/ports/outbound/routing/routing-knowledge-retriever.js';
import {
  AGENT_RUNTIME_DRIVER_FACTORY,
  MODEL_CLIENT_FACTORY,
  type AgentRuntimeDriverFactoryPort,
  type ModelClientFactory,
} from '../application/ports/outbound/runtime/runtime-model-client.js';
import {
  AGENT_RUNTIME_PROFILE_READER,
  type AgentRuntimeProfileReader,
} from '../application/ports/outbound/runtime/agent-runtime-profile-reader.js';
import {
  RUNTIME_ARTIFACT_READER,
  type RuntimeArtifactReader,
} from '../application/ports/outbound/runtime/runtime-artifact-reader.js';
import {
  RUNTIME_EXECUTION_ENVIRONMENT,
  type RuntimeExecutionEnvironment,
} from '../application/ports/outbound/runtime/runtime-execution-environment.js';
import {
  HANDOFF_RELOAD_REQUEST_STORE,
  type HandoffReloadRequestStore,
} from '../application/ports/outbound/session/handoff-reload-request-store.js';
import {
  RUN_SESSION_PERSISTENCE_RESOLVER,
  type SessionPersistenceResolver,
} from '../application/ports/outbound/session/session-persistence.js';
import {
  WORKSPACE_DOCUMENT_READER,
  type WorkspaceDocumentReader,
} from '../application/ports/outbound/workspace/workspace-document-reader.js';
import {
  WORKSPACE_EDIT_APPLIER,
  type WorkspaceEditApplier,
} from '../application/ports/outbound/workspace/workspace-edit-applier.js';
import {
  WORKSPACE_ROOT_RESOLVER,
  type WorkspaceRootResolver,
} from '../application/ports/outbound/workspace/workspace-root-resolver.js';
import {
  WORKSPACE_WRITE_ACCESS_RESOLVER,
  type WorkspaceWriteAccessResolver,
} from '../application/ports/outbound/workspace/workspace-write-access-resolver.js';
import { ApprovalRegistryService } from '../application/use-cases/approvals/registry/approval-registry.service.js';
import {
  PromptRunFailureCollaboration,
  PromptRunSubmissionCollaborations,
  type PromptRouteCollaborationDependencies,
  type PromptRouteExecutionCollaborationInput,
  type PromptRunExecutionCollaborationInput,
  type PromptRunOpeningCollaborationFactoryInput,
  type PromptRunQualityViewInput,
} from '../application/use-cases/chat-prompt/prompt-run/submission/prompt-run-submission-collaborators.js';
import { PromptRunSubmissionWorkflows } from '../application/use-cases/chat-prompt/prompt-run/submission/prompt-run-submission-workflows.service.js';
import { NegotiationRegistryService } from '../application/use-cases/negotiation/registry/negotiation-registry.service.js';
import { RunRegistryService } from '../application/use-cases/chat-prompt/run/run-registry.service.js';
import {
  CLOSE_RUNTIME_ROUTE_SESSION,
  OPEN_RUNTIME_ROUTE_SESSION,
  PROMPT_RUN_CANCELLATION_SESSION_REGISTRY,
  PROMPT_RUN_SHADOW_MODE_BINDING_SEED_ISSUER,
  PROMPT_RUN_SHADOW_MODE_OBSERVER,
} from './chat-gateway.tokens.js';
import type { PromptRunCancellationSessionRegistry } from '../application/ports/outbound/run/prompt-run-cancellation-session-registry.js';
import {
  PROMPT_RUN_SHADOW_LEGACY_AUTO_ROUTE_OBSERVER,
  type PromptRunShadowLegacyAutoRouteObserver,
} from '../application/ports/outbound/run/prompt-run-shadow-mode-observation-recorder.js';
import type { PromptRunShadowModeObserver } from '../application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness-collaborators.js';
import { PromptRunShadowModeBindingLifetimeOwner } from '../application/use-cases/chat-prompt/prompt-run/lifetime/prompt-run-shadow-mode-binding-lifetime-owner.js';
import { PromptRunShadowModeContinuationTransferCoordinator } from '../application/use-cases/chat-prompt/prompt-run/context/prompt-run-shadow-mode-continuation-transfer-coordinator.js';
import { PromptRunShadowModeContinuationReadiness } from '../application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-shadow-mode-readiness.js';
import type { PromptRunShadowModeBindingSeedIssuer } from '../application/ports/outbound/run/prompt-run-shadow-mode-binding-registry.js';
import { PromptRunCommunicationModelPreparation } from '../application/use-cases/chat-prompt/prompt-run/communication/prompt-run-communication-model-preparation.js';
import { PromptRunCommunicationDirectExecution } from '../application/use-cases/chat-prompt/prompt-run/communication/prompt-run-communication-direct-execution.js';
import { PromptRunCommunicationActivation } from '../application/use-cases/chat-prompt/prompt-run/communication/prompt-run-communication-activation.js';
import { PromptRunStartedResponse } from '../application/use-cases/chat-prompt/prompt-run/response/prompt-run-started-response.js';
import { PromptRunFinalAnswerResponseCompletion } from '../application/use-cases/chat-prompt/prompt-run/response/prompt-run-final-answer-response-completion.js';

export const PROMPT_RUN_COMMUNICATION_MODE_SETTING = 'COLLAB_PROMPT_RUN_COMMUNICATION_MODE';
export const PROMPT_RUN_COMMUNICATION_MODE_ENVIRONMENT = Symbol(
  'PROMPT_RUN_COMMUNICATION_MODE_ENVIRONMENT',
);
export type PromptRunCommunicationModeEnvironment = Readonly<Record<string, string | undefined>>;

export const createPromptRunSubmissionWorkflows = (
  approvals: ApprovalRegistryService,
  negotiations: NegotiationRegistryService,
  runs: RunRegistryService,
  teamModelSettingsReader: TeamModelSettingsReader,
  modelClientFactory: ModelClientFactory,
  agentRuntimeDriverFactory: AgentRuntimeDriverFactoryPort,
  agentRuntimeProfileReader: AgentRuntimeProfileReader,
  runtimeArtifactReader: RuntimeArtifactReader,
  runtimeExecutionEnvironment: RuntimeExecutionEnvironment,
  mcpDescriptorApprovalCache: McpDescriptorApprovalCache,
  clientPublisher: ChatPromptClientPublisher,
  contextReviewerFactory: ChatContextReviewerFactory,
  documentReader: WorkspaceDocumentReader,
  workspaceEditApplier: WorkspaceEditApplier,
  workspaceRootResolver: WorkspaceRootResolver,
  workspaceWriteAccessResolver: WorkspaceWriteAccessResolver,
  workspaceContextLoader: WorkspaceContextLoader,
  routingKnowledgeRetriever: RoutingKnowledgeRetriever,
  sessionPersistenceResolver: SessionPersistenceResolver,
  handoffReloadRequests: HandoffReloadRequestStore,
  routeInstructionRequest: RouteInstructionRequest,
  prepareRuntimeExecution: PrepareRuntimeExecution,
  prepareCompanionAgentTurn: PrepareCompanionAgentTurn,
  prepareDynamicWorkflowExecution: PrepareDynamicWorkflowExecution,
  mergeDynamicWorkflowConsensus: MergeDynamicWorkflowConsensus,
  runNegotiationSession: RunNegotiationSession,
  runtimeModelInteractions: RuntimeModelInteractions,
  openRuntimeRouteSession: OpenRuntimeRouteSession,
  closeRuntimeRouteSession: CloseRuntimeRouteSession,
  cancellationSessions: PromptRunCancellationSessionRegistry,
  shadowModeObserver: PromptRunShadowModeObserver,
  shadowBindingLifetime: PromptRunShadowModeBindingLifetimeOwner,
  continuationTransfer: PromptRunShadowModeContinuationTransferCoordinator,
  continuationReadiness: PromptRunShadowModeContinuationReadiness,
  legacyAutoRouteObserver: PromptRunShadowLegacyAutoRouteObserver,
  decideConversationPurpose: DecideConversationPurpose,
  deriveRuntimeExecutionProfile: DeriveRuntimeExecutionProfile,
  prepareRuntimeModeModelExecution: PrepareRuntimeModeModelExecution,
  seedIssuer: PromptRunShadowModeBindingSeedIssuer,
  communicationEnvironment: PromptRunCommunicationModeEnvironment,
): PromptRunSubmissionWorkflows =>
  new PromptRunSubmissionWorkflows(
    (() => {
      const failure = PromptRunFailureCollaboration.from({ runs, clientPublisher });
      const modelPreparation = PromptRunCommunicationModelPreparation.from(
        prepareRuntimeModeModelExecution,
      );
      const communicationActivation = PromptRunCommunicationActivation.from({
        decideConversationPurpose,
        deriveRuntimeExecutionProfile,
        seedIssuer,
        bindingLifetime: shadowBindingLifetime,
        teamModelSettingsReader,
        modelPreparation,
        openRuntimeRouteSession,
        closeRuntimeRouteSession,
        runs,
        failureResponse: failure,
        directExecutionFor: client => {
          const finalResponse = PromptRunFinalAnswerResponseCompletion.from({
            client,
            runs,
            clientPublisher,
          });
          return PromptRunCommunicationDirectExecution.compose({
            modelPreparation,
            modelClientFactory,
            cancellationSessions,
            closeRuntimeRouteSession,
            runs,
            streamPublisher: clientPublisher,
            startedResponse: PromptRunStartedResponse.from({ clientPublisher }),
            failureResponse: failure,
            finalResponse: {
              complete(input) {
                return input.commit(() => {
                  finalResponse.complete({
                    orchestratorRun: input.orchestratorRun,
                    requestRef: input.requestRef,
                    ...(input.taskRef === undefined ? {} : { taskRef: input.taskRef }),
                    reply: input.reply,
                  });
                });
              },
            },
          });
        },
      });
      return PromptRunSubmissionCollaborations.from({
        communicationModeEnabled:
          communicationEnvironment[PROMPT_RUN_COMMUNICATION_MODE_SETTING] === 'enabled',
        communicationActivation,
        tracePublisher: clientPublisher,
        closeRuntimeRouteSession,
        cancellationSessions,
        shadowBindingLifetime,
        continuationTransfer,
        continuationReadiness,
        opening: promptRunOpeningCollaboration({
          workspaceRootResolver,
          workspaceWriteAccessResolver,
          routeInstructionRequest,
          shadowModeObserver,
          shadowModeOpeningSeedStager: shadowBindingLifetime,
        }),
        route: promptRunRouteCollaboration({
          agentRuntimeProfileReader,
          teamModelSettingsReader,
          runtimeArtifactReader,
          mcpDescriptorApprovalCache,
          routingKnowledgeRetriever,
          modelClientFactory,
          contextReviewerFactory,
          runtimeModelInteractions,
          clientPublisher,
          routeInstructionRequest,
          openRuntimeRouteSession,
          closeRuntimeRouteSession,
        }),
        routeExecution: promptRunRouteExecutionCollaboration({
          sessionPersistenceResolver,
          handoffReloadRequests,
          documentReader,
          workspaceEditApplier,
          workspaceContextLoader,
          runs,
          runtimeExecutionEnvironment,
          legacyAutoRouteObserver,
        }),
        runExecution: promptRunExecutionCollaboration({
          approvals,
          negotiations,
          runs,
          clientPublisher,
          agentRuntimeDriverFactory,
          handoffReloadRequests,
          prepareRuntimeExecution,
          prepareCompanionAgentTurn,
          prepareDynamicWorkflowExecution,
          mergeDynamicWorkflowConsensus,
          runNegotiationSession,
        }),
        failure: { runs, clientPublisher },
        quality: promptRunQualityView({
          approvals,
          runs,
        }),
      });
    })(),
  );

const promptRunOpeningCollaboration = (
  input: PromptRunOpeningCollaborationFactoryInput,
): PromptRunOpeningCollaborationFactoryInput => input;

const promptRunRouteCollaboration = (
  input: PromptRouteCollaborationDependencies,
): PromptRouteCollaborationDependencies => input;

const promptRunRouteExecutionCollaboration = (
  input: PromptRouteExecutionCollaborationInput,
): PromptRouteExecutionCollaborationInput => input;

const promptRunExecutionCollaboration = (
  input: PromptRunExecutionCollaborationInput,
): PromptRunExecutionCollaborationInput => input;

const promptRunQualityView = (input: PromptRunQualityViewInput): PromptRunQualityViewInput => input;

export const PROMPT_RUN_SUBMISSION_PROVIDERS: Provider[] = [
  {
    provide: PROMPT_RUN_COMMUNICATION_MODE_ENVIRONMENT,
    useFactory: (): PromptRunCommunicationModeEnvironment => process.env,
  },
  {
    provide: PromptRunSubmissionWorkflows,
    inject: [
      ApprovalRegistryService,
      NegotiationRegistryService,
      RunRegistryService,
      TEAM_MODEL_SETTINGS_READER,
      MODEL_CLIENT_FACTORY,
      AGENT_RUNTIME_DRIVER_FACTORY,
      AGENT_RUNTIME_PROFILE_READER,
      RUNTIME_ARTIFACT_READER,
      RUNTIME_EXECUTION_ENVIRONMENT,
      MCP_DESCRIPTOR_APPROVAL_CACHE,
      CHAT_PROMPT_CLIENT_PUBLISHER,
      CHAT_CONTEXT_REVIEWER_FACTORY,
      WORKSPACE_DOCUMENT_READER,
      WORKSPACE_EDIT_APPLIER,
      WORKSPACE_ROOT_RESOLVER,
      WORKSPACE_WRITE_ACCESS_RESOLVER,
      WORKSPACE_CONTEXT_LOADER,
      ROUTING_KNOWLEDGE_RETRIEVER,
      RUN_SESSION_PERSISTENCE_RESOLVER,
      HANDOFF_RELOAD_REQUEST_STORE,
      ROUTE_INSTRUCTION_REQUEST,
      PREPARE_RUNTIME_EXECUTION,
      PREPARE_COMPANION_AGENT_TURN,
      PREPARE_DYNAMIC_WORKFLOW_EXECUTION,
      MERGE_DYNAMIC_WORKFLOW_CONSENSUS,
      RUN_NEGOTIATION_SESSION,
      RUNTIME_MODEL_INTERACTIONS,
      OPEN_RUNTIME_ROUTE_SESSION,
      CLOSE_RUNTIME_ROUTE_SESSION,
      PROMPT_RUN_CANCELLATION_SESSION_REGISTRY,
      PROMPT_RUN_SHADOW_MODE_OBSERVER,
      PromptRunShadowModeBindingLifetimeOwner,
      PromptRunShadowModeContinuationTransferCoordinator,
      PromptRunShadowModeContinuationReadiness,
      PROMPT_RUN_SHADOW_LEGACY_AUTO_ROUTE_OBSERVER,
      DECIDE_CONVERSATION_PURPOSE,
      DERIVE_RUNTIME_EXECUTION_PROFILE,
      PREPARE_RUNTIME_MODE_MODEL_EXECUTION,
      PROMPT_RUN_SHADOW_MODE_BINDING_SEED_ISSUER,
      PROMPT_RUN_COMMUNICATION_MODE_ENVIRONMENT,
    ],
    useFactory: createPromptRunSubmissionWorkflows,
  },
];
