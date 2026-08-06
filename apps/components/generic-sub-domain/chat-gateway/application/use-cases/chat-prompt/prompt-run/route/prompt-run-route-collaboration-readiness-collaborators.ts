import type {
  McpDescriptorApprovalCache,
} from '../../../../ports/outbound/agent-artifact/mcp-descriptor-approval-cache.js';
import type {
  ChatContextReviewerFactory,
} from '../../../../ports/outbound/context/context-reviewer.js';
import type {
  RoutingKnowledgeRetriever,
} from '../../../../ports/outbound/routing/routing-knowledge-retriever.js';
import type {
  AgentRuntimeProfileReader,
} from '../../../../ports/outbound/runtime/agent-runtime-profile-reader.js';
import type {
  RuntimeArtifactReader,
} from '../../../../ports/outbound/runtime/runtime-artifact-reader.js';
import type {
  TeamModelSettingsReader,
} from '../../../../ports/outbound/model-settings/team-model-settings.js';
import type {
  ModelClientFactory,
} from '../../../../ports/outbound/runtime/runtime-model-client.js';
import type {
  ReplyErrorPublisher,
} from '../../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  RuntimeModelInteractions,
} from '../../../../ports/outbound/runtime/runtime-model-interactions.js';
import type {
  RouteInstructionRequest,
} from '../../../../ports/inbound/chat-conversation-use-case-ports.js';
import {
  PromptRunAvailableModelExecution,
} from '../../../../../domain/prompt-run/index.js';
import {
  PromptRunModelReadiness,
  type PromptRunModelReadinessInput,
} from '../model/prompt-run-model-readiness.js';
import type {
  PromptRunModelExecutionReadiness,
} from '../model/prompt-run-model-execution-collaboration.js';
import {
  PromptRunRuntimeMaterialReadiness,
  type PromptRunRuntimeMaterialReadinessInput,
  type PromptRunRuntimeMaterialReadinessSnapshot,
} from '../runtime/prompt-run-runtime-material-readiness.js';
import {
  PromptRunStructuredRouteReadiness,
  type PromptRunStructuredRouteReadinessInput,
} from '../readiness/prompt-run-structured-route-readiness.js';
import type {
  RoutedPromptRequest,
} from '../../prompt-route/index.js';
import type {
  CloseRuntimeRouteSession,
  OpenRuntimeRouteSession,
} from '../../../../ports/inbound/chat-runtime-use-case-ports.js';

export interface PromptRunRuntimeMaterialPreparer {
  prepare(input: PromptRunRuntimeMaterialReadinessInput): Promise<PromptRunRuntimeMaterialReadinessSnapshot>;
}

export interface PromptRunModelPreparer {
  prepare(input: PromptRunModelReadinessInput): PromptRunModelExecutionReadiness;
}

export interface PromptRunStructuredRoutePreparer {
  prepare(input: PromptRunStructuredRouteReadinessInput): Promise<RoutedPromptRequest>;
}

export interface PromptRunRouteCollaborationReadinessContext {
  readonly runtimeMaterialReadiness: PromptRunRuntimeMaterialPreparer;
  readonly modelReadiness: PromptRunModelPreparer;
  readonly structuredRouteReadiness: PromptRunStructuredRoutePreparer;
  readonly resolveAvailableModelExecution: (
    readiness: PromptRunModelExecutionReadiness,
  ) => PromptRunAvailableModelExecution<PromptRunModelExecutionReadiness>;
  readonly openRuntimeRouteSession: OpenRuntimeRouteSession;
  readonly closeRuntimeRouteSession: CloseRuntimeRouteSession;
}

export interface PromptRunRouteCollaborationReadinessContextInput {
  readonly agentRuntimeProfileReader: AgentRuntimeProfileReader;
  readonly teamModelSettingsReader: TeamModelSettingsReader;
  readonly runtimeArtifactReader: RuntimeArtifactReader;
  readonly mcpDescriptorApprovalCache: McpDescriptorApprovalCache;
  readonly routingKnowledgeRetriever: RoutingKnowledgeRetriever;
  readonly modelClientFactory: ModelClientFactory;
  readonly contextReviewerFactory: ChatContextReviewerFactory;
  readonly runtimeModelInteractions: RuntimeModelInteractions;
  readonly clientPublisher: ReplyErrorPublisher;
  readonly routeInstructionRequest: RouteInstructionRequest;
  readonly openRuntimeRouteSession: OpenRuntimeRouteSession;
  readonly closeRuntimeRouteSession: CloseRuntimeRouteSession;
  readonly runtimeMaterialReadiness?: PromptRunRuntimeMaterialPreparer;
  readonly modelReadiness?: PromptRunModelPreparer;
  readonly structuredRouteReadiness?: PromptRunStructuredRoutePreparer;
  readonly resolveAvailableModelExecution?: (
    readiness: PromptRunModelExecutionReadiness,
  ) => PromptRunAvailableModelExecution<PromptRunModelExecutionReadiness>;
}

export const createPromptRunRouteCollaborationReadinessContext = (
  input: PromptRunRouteCollaborationReadinessContextInput,
): PromptRunRouteCollaborationReadinessContext => ({
  runtimeMaterialReadiness: input.runtimeMaterialReadiness ?? PromptRunRuntimeMaterialReadiness.from({
    agentRuntimeProfileReader: input.agentRuntimeProfileReader,
    teamModelSettingsReader: input.teamModelSettingsReader,
    runtimeArtifactReader: input.runtimeArtifactReader,
    mcpDescriptorApprovalCache: input.mcpDescriptorApprovalCache,
    routingKnowledgeRetriever: input.routingKnowledgeRetriever,
  }),
  modelReadiness: input.modelReadiness ?? PromptRunModelReadiness.from({
    modelClientFactory: input.modelClientFactory,
    contextReviewerFactory: input.contextReviewerFactory,
    runtimeModelInteractions: input.runtimeModelInteractions,
    clientPublisher: input.clientPublisher,
  }),
  structuredRouteReadiness: input.structuredRouteReadiness ?? PromptRunStructuredRouteReadiness.from({
    routeInstructionRequest: input.routeInstructionRequest,
  }),
  resolveAvailableModelExecution: input.resolveAvailableModelExecution
    ?? (readiness => PromptRunAvailableModelExecution.from(readiness)),
  openRuntimeRouteSession: input.openRuntimeRouteSession,
  closeRuntimeRouteSession: input.closeRuntimeRouteSession,
});
