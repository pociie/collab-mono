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
  ROUTE_INSTRUCTION_REQUEST,
  type RouteInstructionRequest,
} from '../application/ports/inbound/chat-conversation-use-case-ports.js';
import {
  MERGE_DYNAMIC_WORKFLOW_CONSENSUS,
  PREPARE_COMPANION_AGENT_TURN,
  PREPARE_DYNAMIC_WORKFLOW_EXECUTION,
  PREPARE_RUNTIME_EXECUTION,
  RUN_NEGOTIATION_SESSION,
  SELECT_OPERATING_SHAPE,
  type MergeDynamicWorkflowConsensus,
  type PrepareCompanionAgentTurn,
  type PrepareDynamicWorkflowExecution,
  type PrepareRuntimeExecution,
  type RunNegotiationSession,
  type SelectOperatingShape,
  type OpenRuntimeRouteSession,
  type CloseRuntimeRouteSession,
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
  PromptRunSubmissionCollaborations,
  type PromptRouteCollaborationDependencies,
  type PromptRouteExecutionCollaborationInput,
  type PromptRunExecutionCollaborationInput,
  type PromptRunFailureCollaborationInput,
  type PromptRunOpeningCollaborationFactoryInput,
  type PromptRunQualityViewInput,
} from '../application/use-cases/chat-prompt/prompt-run/submission/prompt-run-submission-collaborators.js';
import { PromptRunSubmissionWorkflows } from '../application/use-cases/chat-prompt/prompt-run/submission/prompt-run-submission-workflows.service.js';
import { NegotiationRegistryService } from '../application/use-cases/negotiation/registry/negotiation-registry.service.js';
import { RunRegistryService } from '../application/use-cases/chat-prompt/run/run-registry.service.js';
import {
  CLOSE_RUNTIME_ROUTE_SESSION,
  CONTEXT_REQUIRED_WORKFLOW,
  OPEN_RUNTIME_ROUTE_SESSION,
  PROMPT_RUN_CANCELLATION_SESSION_REGISTRY,
  PROMPT_RUN_SHADOW_MODE_OBSERVER,
  RUNTIME_CONTEXT_DISCLOSURE_SHADOW_OBSERVER,
  RUNTIME_MODE_USE_CASES_COMPOSITION,
} from './chat-gateway.tokens.js';
import type { ContextRequiredWorkflow } from '../application/ports/outbound/hitl/context-required-workflow.js';
import type { RuntimeContextDisclosureShadowObserver } from '../application/ports/outbound/runtime/runtime-context-disclosure-shadow-observer.js';
import type { RuntimeModeUseCases } from '@collab/feature-agent-runtime/composition';
import type { PromptRunCancellationSessionRegistry } from '../application/ports/outbound/run/prompt-run-cancellation-session-registry.js';
import {
  PROMPT_RUN_SHADOW_LEGACY_AUTO_ROUTE_OBSERVER,
  type PromptRunShadowLegacyAutoRouteObserver,
} from '../application/ports/outbound/run/prompt-run-shadow-mode-observation-recorder.js';
import type { PromptRunShadowModeObserver } from '../application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness-collaborators.js';
import { PromptRunShadowModeBindingLifetimeOwner } from '../application/use-cases/chat-prompt/prompt-run/lifetime/prompt-run-shadow-mode-binding-lifetime-owner.js';
import { PromptRunShadowModeContinuationTransferCoordinator } from '../application/use-cases/chat-prompt/prompt-run/context/prompt-run-shadow-mode-continuation-transfer-coordinator.js';
import { PromptRunShadowModeContinuationReadiness } from '../application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-shadow-mode-readiness.js';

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
  selectOperatingShape: SelectOperatingShape,
  runtimeModeUseCasesComposition: RuntimeModeUseCases,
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
  runtimeContextDisclosureShadowObserver: RuntimeContextDisclosureShadowObserver,
  legacyAutoRouteObserver: PromptRunShadowLegacyAutoRouteObserver,
  contextRequiredWorkflow: ContextRequiredWorkflow,
): PromptRunSubmissionWorkflows =>
  new PromptRunSubmissionWorkflows(
    PromptRunSubmissionCollaborations.from({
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
        selectOperatingShape,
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
        runtimeContextDisclosureShadowObserver,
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
        executeBoundedModelLoop: runtimeModeUseCasesComposition.executeBoundedModelLoop,
        contextRequiredWorkflow,
      }),
      failure: promptRunFailureCollaboration({
        runs,
        clientPublisher,
      }),
      quality: promptRunQualityView({
        approvals,
        runs,
      }),
    }),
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

const promptRunFailureCollaboration = (
  input: PromptRunFailureCollaborationInput,
): PromptRunFailureCollaborationInput => input;

const promptRunQualityView = (input: PromptRunQualityViewInput): PromptRunQualityViewInput => input;

export const PROMPT_RUN_SUBMISSION_PROVIDERS: Provider[] = [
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
      SELECT_OPERATING_SHAPE,
      RUNTIME_MODE_USE_CASES_COMPOSITION,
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
      RUNTIME_CONTEXT_DISCLOSURE_SHADOW_OBSERVER,
      PROMPT_RUN_SHADOW_LEGACY_AUTO_ROUTE_OBSERVER,
      CONTEXT_REQUIRED_WORKFLOW,
    ],
    useFactory: createPromptRunSubmissionWorkflows,
  },
];
