import type { Provider } from '@nestjs/common';
import {
  CHAT_PROMPT_CLIENT_PUBLISHER,
  type ChatPromptClientPublisher,
  type RunStatusProjectionPublisher,
  type SessionSearchPublisher,
} from '../application/ports/outbound/publisher/chat-prompt-client-publisher.js';
import {
  RUN_SESSION_PERSISTENCE_RESOLVER,
  type SessionPersistenceResolver,
} from '../application/ports/outbound/session/session-persistence.js';
import {
  SEARCH_SESSION_MEMORY,
  type SearchSessionMemory,
} from '../application/ports/inbound/session-memory-use-case-ports.js';
import { INSPECT_RUNTIME } from '../application/ports/inbound/runtime-inspection-use-case-ports.js';
import { CANCEL_PROMPT_RUN } from '../application/ports/inbound/prompt-run-cancellation-use-case-ports.js';
import { SUBMIT_PROMPT } from '../application/ports/inbound/prompt-submission-use-case-ports.js';
import { SETTLE_ROUTING_RECOMMENDATION } from '../application/ports/inbound/routing-recommendation-use-case-ports.js';
import { ApprovalRegistryService } from '../application/use-cases/approvals/registry/approval-registry.service.js';
import { ChatPromptWorkflowService } from '../application/use-cases/chat-prompt/chat-prompt-workflow.service.js';
import { PromptRunShadowModeContinuationTransferCoordinator } from '../application/use-cases/chat-prompt/prompt-run/context/prompt-run-shadow-mode-continuation-transfer-coordinator.js';
import { PromptRunSubmissionWorkflows } from '../application/use-cases/chat-prompt/prompt-run/submission/prompt-run-submission-workflows.service.js';
import { RoutingRecommendationWorkflowService } from '../application/use-cases/chat-prompt/routing/routing-recommendation-workflow.service.js';
import { RunCancellationWorkflowService } from '../application/use-cases/chat-prompt/run/run-cancellation-workflow.service.js';
import { RunRegistryService } from '../application/use-cases/chat-prompt/run/run-registry.service.js';
import { RunStatusWorkflowService } from '../application/use-cases/chat-prompt/run/run-status-workflow.service.js';
import { SessionSearchWorkflowService } from '../application/use-cases/chat-prompt/session/session-search-workflow.service.js';
import { NegotiationRegistryService } from '../application/use-cases/negotiation/registry/negotiation-registry.service.js';
import { InMemoryPromptRunCancellationSessionRegistry } from '../adapters/outbound/memory/in-memory-prompt-run-cancellation-session-registry.js';
import type { CloseRuntimeRouteSession } from '../application/ports/inbound/chat-runtime-use-case-ports.js';
import type { PromptRunCancellationSessionRegistry } from '../application/ports/outbound/run/prompt-run-cancellation-session-registry.js';
import {
  CLOSE_RUNTIME_ROUTE_SESSION,
  PROMPT_RUN_CANCELLATION_SESSION_REGISTRY,
} from './chat-gateway.tokens.js';

export const PROMPT_RUN_WORKFLOW_PROVIDERS: Provider[] = [
  {
    provide: PROMPT_RUN_CANCELLATION_SESSION_REGISTRY,
    inject: [CLOSE_RUNTIME_ROUTE_SESSION],
    useFactory: (
      closeRuntimeRouteSession: CloseRuntimeRouteSession,
    ): PromptRunCancellationSessionRegistry =>
      new InMemoryPromptRunCancellationSessionRegistry(closeRuntimeRouteSession),
  },
  {
    provide: ChatPromptWorkflowService,
    inject: [
      CHAT_PROMPT_CLIENT_PUBLISHER,
      PromptRunSubmissionWorkflows,
      PromptRunShadowModeContinuationTransferCoordinator,
    ],
    useFactory: (
      clientPublisher: ChatPromptClientPublisher,
      submissions: PromptRunSubmissionWorkflows,
      continuationTransfer: PromptRunShadowModeContinuationTransferCoordinator,
    ) => new ChatPromptWorkflowService(clientPublisher, submissions, continuationTransfer),
  },
  {
    provide: SUBMIT_PROMPT,
    useExisting: ChatPromptWorkflowService,
  },
  {
    provide: RunStatusWorkflowService,
    inject: [
      ApprovalRegistryService,
      NegotiationRegistryService,
      RunRegistryService,
      CHAT_PROMPT_CLIENT_PUBLISHER,
    ],
    useFactory: (
      approvals: ApprovalRegistryService,
      negotiations: NegotiationRegistryService,
      runs: RunRegistryService,
      clientPublisher: RunStatusProjectionPublisher,
    ) => new RunStatusWorkflowService(approvals, negotiations, runs, clientPublisher),
  },
  {
    provide: INSPECT_RUNTIME,
    useExisting: RunStatusWorkflowService,
  },
  {
    provide: RunCancellationWorkflowService,
    inject: [
      RunRegistryService,
      ApprovalRegistryService,
      ChatPromptWorkflowService,
      CHAT_PROMPT_CLIENT_PUBLISHER,
      PROMPT_RUN_CANCELLATION_SESSION_REGISTRY,
    ],
    useFactory: (
      runs: RunRegistryService,
      approvals: ApprovalRegistryService,
      chatPrompts: ChatPromptWorkflowService,
      clientPublisher: ChatPromptClientPublisher,
      cancellationSessions: PromptRunCancellationSessionRegistry,
    ) =>
      new RunCancellationWorkflowService(
        runs,
        approvals,
        chatPrompts,
        clientPublisher,
        cancellationSessions,
      ),
  },
  {
    provide: CANCEL_PROMPT_RUN,
    useExisting: RunCancellationWorkflowService,
  },
  {
    provide: RoutingRecommendationWorkflowService,
    inject: [RunRegistryService, RunStatusWorkflowService, CHAT_PROMPT_CLIENT_PUBLISHER],
    useFactory: (
      runs: RunRegistryService,
      runStatus: RunStatusWorkflowService,
      clientPublisher: ChatPromptClientPublisher,
    ) => new RoutingRecommendationWorkflowService(runs, runStatus, clientPublisher),
  },
  {
    provide: SETTLE_ROUTING_RECOMMENDATION,
    useExisting: RoutingRecommendationWorkflowService,
  },
  {
    provide: SEARCH_SESSION_MEMORY,
    inject: [RUN_SESSION_PERSISTENCE_RESOLVER, CHAT_PROMPT_CLIENT_PUBLISHER],
    useFactory: (
      sessionPersistenceResolver: SessionPersistenceResolver,
      clientPublisher: SessionSearchPublisher,
    ): SearchSessionMemory =>
      new SessionSearchWorkflowService(sessionPersistenceResolver, clientPublisher),
  },
];
