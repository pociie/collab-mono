import type {
  McpDescriptorApprovalCache,
} from '../../../../ports/outbound/agent-artifact/mcp-descriptor-approval-cache.js';
import type {
  ChatContextReviewerFactory,
} from '../../../../ports/outbound/context/context-reviewer.js';
import type {
  TeamModelSettingsReader,
} from '../../../../ports/outbound/model-settings/team-model-settings.js';
import type {
  ReplyErrorPublisher,
} from '../../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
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
  ModelClientFactory,
} from '../../../../ports/outbound/runtime/runtime-model-client.js';
import type {
  RuntimeModelInteractions,
} from '../../../../ports/outbound/runtime/runtime-model-interactions.js';
import type {
  RouteInstructionRequest,
} from '../../../../ports/inbound/chat-conversation-use-case-ports.js';
import type {
  CloseRuntimeRouteSession,
  OpenRuntimeRouteSession,
} from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import {
  type PromptRouteCollaborationAvailability,
  type PromptRouteCollaborationInput,
  PromptRunRouteCollaborationReadiness,
} from '../route/prompt-run-route-collaboration-readiness.js';

export interface PromptRouteCollaborationDependencies {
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
}

export class PromptRouteCollaboration {
  private constructor(private readonly routeReadiness: PromptRunRouteCollaborationReadiness) {}

  static from(input: PromptRouteCollaborationDependencies): PromptRouteCollaboration {
    return new PromptRouteCollaboration(PromptRunRouteCollaborationReadiness.from({
      agentRuntimeProfileReader: input.agentRuntimeProfileReader,
      teamModelSettingsReader: input.teamModelSettingsReader,
      runtimeArtifactReader: input.runtimeArtifactReader,
      mcpDescriptorApprovalCache: input.mcpDescriptorApprovalCache,
      routingKnowledgeRetriever: input.routingKnowledgeRetriever,
      modelClientFactory: input.modelClientFactory,
      contextReviewerFactory: input.contextReviewerFactory,
      runtimeModelInteractions: input.runtimeModelInteractions,
      clientPublisher: input.clientPublisher,
      routeInstructionRequest: input.routeInstructionRequest,
      openRuntimeRouteSession: input.openRuntimeRouteSession,
      closeRuntimeRouteSession: input.closeRuntimeRouteSession,
    }));
  }

  readiness(input: PromptRouteCollaborationInput): Promise<PromptRouteCollaborationAvailability> {
    return this.routeReadiness.readiness(input);
  }
}
