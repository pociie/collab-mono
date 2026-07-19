import type { Provider } from '@nestjs/common';
import { DaprClient } from '@dapr/dapr';
import {
  composeConversationModule,
  conversationEventPublishers,
  conversationShareSessionStores,
  conversationWorkflowRegistries,
  instructionRoutingUseCases,
} from '@collab/feature-conversation/composition';
import type {
  CloseDiscussion,
  ConfirmExecutionPlan,
  HaltExecution,
  OpenChatSession,
  PublishMessage,
  ReceiveInstruction,
  SubmitAdjustment,
} from '../application/ports/inbound/chat-conversation-use-case-ports.js';
import type {
  AdjustmentResponse,
  WorkflowDefinition,
} from '../application/ports/inbound/chat-conversation-use-case-ports.js';
import { ROUTE_INSTRUCTION_REQUEST } from '../application/ports/inbound/chat-conversation-use-case-ports.js';
import { GatewayOrchestratedInstructionProcessorService } from '../adapters/outbound/conversation/gateway-orchestrated-instruction-processor.service.js';
import {
  CHAT_COMPOSITION,
  CHAT_EVENT_PUBLISHER,
  CHAT_STATE_INSTRUCTION_PROCESSOR,
  CHAT_SHARE_SESSION_STORE,
  CHAT_WORKFLOW_REGISTRY,
  DAPR_CLIENT,
} from './chat-gateway.tokens.js';

export interface ChatComposition {
  readonly openChatSession: OpenChatSession;
  readonly publishMessage: PublishMessage;
  readonly receiveInstruction: ReceiveInstruction;
  readonly haltExecution: HaltExecution;
  readonly confirmExecutionPlan: ConfirmExecutionPlan;
  readonly submitAdjustment: SubmitAdjustment;
  readonly closeDiscussion: CloseDiscussion;
}

interface ChatInstructionProcessor {
  conductSingle(...args: unknown[]): void;
  conductPlan(...args: unknown[]): void;
  halt(executionId: string): void;
}

interface ChatWorkflowRegistry {
  findDefinition(workflowId: string): WorkflowDefinition | undefined;
}

interface ChatShareSessionRecorder {
  recordFeedback(input: {
    readonly adjustmentRequestId: string;
    readonly response: AdjustmentResponse;
    readonly responderId: string;
  }): void;
}

interface ChatEventPublisher {
  publish(event: { readonly kind: string }): void;
}

export const CONVERSATION_MODULE_PROVIDERS: Provider[] = [
  { provide: DAPR_CLIENT, useFactory: () => new DaprClient() },
  {
    provide: CHAT_EVENT_PUBLISHER,
    useFactory: (dapr: DaprClient) => conversationEventPublishers().dapr(dapr),
    inject: [DAPR_CLIENT],
  },
  {
    provide: CHAT_SHARE_SESSION_STORE,
    useFactory: () => conversationShareSessionStores().inMemory(),
  },
  {
    provide: CHAT_WORKFLOW_REGISTRY,
    useFactory: () => conversationWorkflowRegistries().goal([]),
  },
  {
    provide: CHAT_STATE_INSTRUCTION_PROCESSOR,
    useClass: GatewayOrchestratedInstructionProcessorService,
  },
  {
    provide: ROUTE_INSTRUCTION_REQUEST,
    useFactory: () => instructionRoutingUseCases().routeInstructionRequest,
  },
  {
    provide: CHAT_COMPOSITION,
    useFactory: (
      processor: ChatInstructionProcessor,
      registry: ChatWorkflowRegistry,
      sessionStore: ChatShareSessionRecorder,
      eventPublisher: ChatEventPublisher,
    ) => composeConversationModule(processor, registry, sessionStore, eventPublisher),
    inject: [
      CHAT_STATE_INSTRUCTION_PROCESSOR,
      CHAT_WORKFLOW_REGISTRY,
      CHAT_SHARE_SESSION_STORE,
      CHAT_EVENT_PUBLISHER,
    ],
  },
];
