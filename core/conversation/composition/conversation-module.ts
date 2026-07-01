export { bindWorkflowToChannel } from './bind-workflow-to-channel.js';
export type { WorkflowChannelBinding } from './bind-workflow-to-channel.js';

export { createGoalWorkflowRegistry }
  from '../adapters/outbound/goal/create-goal-workflow-registry.js';
export { createEngineAdjustmentResolver }
  from '../adapters/outbound/engine/create-engine-adjustment-resolver.js';
export type { EngineShareSessionRecorder }
  from '../adapters/outbound/engine/create-engine-adjustment-resolver.js';
export { InMemoryShareSessionStore }
  from '../adapters/outbound/in-memory/in-memory-share-session-store.js';
export { InProcessEventPublisher }
  from '../adapters/outbound/event/in-process-event-publisher.js';
export { DaprEventPublisher }
  from '../adapters/outbound/event/dapr-event-publisher.js';
export type { DaprPubSubClientLike }
  from '../adapters/outbound/event/dapr-event-publisher.js';
export { DaprShareSessionStore }
  from '../adapters/outbound/dapr/dapr-share-session-store.js';
export type { DaprStateClientLike }
  from '../adapters/outbound/dapr/dapr-share-session-store.js';
export { RedisShareSessionStore }
  from '../adapters/outbound/redis/redis-share-session-store.js';
export type { RedisClientLike, RedisFeedbackEntry }
  from '../adapters/outbound/redis/redis-share-session-store.js';
export { RedisChannelRepository }
  from '../adapters/outbound/redis/redis-channel-repository.js';
export { RedisExecutionRepository }
  from '../adapters/outbound/redis/redis-execution-repository.js';
export { InMemoryChannelRepository }
  from '../adapters/outbound/in-memory/in-memory-channel-repository.js';
export { InMemoryConversationRepository }
  from '../adapters/outbound/in-memory/in-memory-conversation-repository.js';
export { InMemoryExecutionRepository }
  from '../adapters/outbound/in-memory/in-memory-execution-repository.js';
export { InMemoryMemoryRepository }
  from '../adapters/outbound/in-memory/in-memory-memory-repository.js';
export { InMemoryThreadRepository }
  from '../adapters/outbound/in-memory/in-memory-thread-repository.js';

import {
  createCloseDiscussionUseCase,
} from '../application/use-cases/close-discussion-use-case.js';
import {
  createConfirmExecutionPlanUseCase,
} from '../application/use-cases/confirm-execution-plan-use-case.js';
import {
  createHaltExecutionUseCase,
} from '../application/use-cases/halt-execution-use-case.js';
import {
  createOpenChatSessionUseCase,
} from '../application/use-cases/open-chat-session-use-case.js';
import {
  createPublishMessageUseCase,
} from '../application/use-cases/publish-message-use-case.js';
import {
  createReceiveInstructionUseCase,
} from '../application/use-cases/receive-instruction-use-case.js';
import {
  createSubmitAdjustmentUseCase,
} from '../application/use-cases/submit-adjustment-use-case.js';
import type {
  CloseDiscussion,
} from '../application/ports/inbound/close-discussion.js';
import type {
  ConfirmExecutionPlan,
} from '../application/ports/inbound/confirm-execution-plan.js';
import type {
  EventPublisher,
} from '../application/ports/outbound/event-publisher.js';
import type {
  HaltExecution,
} from '../application/ports/inbound/halt-execution.js';
import type {
  InstructionProcessor,
} from '../application/ports/outbound/instruction-processor.js';
import type {
  OpenChatSession,
} from '../application/ports/inbound/open-chat-session.js';
import type {
  PublishMessage,
} from '../application/ports/inbound/publish-message.js';
import type {
  ReceiveInstruction,
} from '../application/ports/inbound/receive-instruction.js';
import type {
  SubmitAdjustment,
} from '../application/ports/inbound/submit-adjustment.js';
import type {
  WorkflowRegistry,
} from '../application/ports/outbound/workflow-registry.js';
import type { AdjustmentResponse } from '../domain/execution/adjustment-surface.js';
import {
  createEngineAdjustmentResolver,
} from '../adapters/outbound/engine/create-engine-adjustment-resolver.js';
import type {
  EngineShareSessionRecorder,
} from '../adapters/outbound/engine/create-engine-adjustment-resolver.js';
import {
  InMemoryChannelRepository,
} from '../adapters/outbound/in-memory/in-memory-channel-repository.js';
import {
  InMemoryConversationRepository,
} from '../adapters/outbound/in-memory/in-memory-conversation-repository.js';
import {
  InMemoryExecutionRepository,
} from '../adapters/outbound/in-memory/in-memory-execution-repository.js';
import {
  InMemoryMemoryRepository,
} from '../adapters/outbound/in-memory/in-memory-memory-repository.js';
import {
  InMemoryThreadRepository,
} from '../adapters/outbound/in-memory/in-memory-thread-repository.js';

export type ChatComposition = {
  openChatSession: OpenChatSession;
  publishMessage: PublishMessage;
  receiveInstruction: ReceiveInstruction;
  haltExecution: HaltExecution;
  confirmExecutionPlan: ConfirmExecutionPlan;
  submitAdjustment: SubmitAdjustment;
  closeDiscussion: CloseDiscussion;
};

export type ResumableConversationInstructionProcessor = InstructionProcessor & {
  resolveAdjustment(adjustmentId: string, response: AdjustmentResponse): void;
};

const canResolveAdjustments = (
  processor: InstructionProcessor,
): processor is ResumableConversationInstructionProcessor => (
  'resolveAdjustment' in processor &&
  typeof (processor as { resolveAdjustment?: unknown }).resolveAdjustment === 'function'
);

export const createChatComposition = (
  processor: InstructionProcessor,
  registry: WorkflowRegistry,
  recorder: EngineShareSessionRecorder,
  eventPublisher?: EventPublisher,
): ChatComposition => {
  const channelRepo = new InMemoryChannelRepository();
  const conversationRepo = new InMemoryConversationRepository();
  const executionRepo = new InMemoryExecutionRepository();
  const memoryRepo = new InMemoryMemoryRepository();
  const threadRepo = new InMemoryThreadRepository();
  const engineResolver = createEngineAdjustmentResolver(recorder);

  const resolver = canResolveAdjustments(processor)
    ? {
        resolve({ adjustmentId, response, responderId }: Parameters<typeof engineResolver.resolve>[0]) {
          engineResolver.resolve({ adjustmentId, response, responderId });
          processor.resolveAdjustment(adjustmentId, response);
        },
      }
    : engineResolver;

  return {
    openChatSession: createOpenChatSessionUseCase(channelRepo, memoryRepo),
    publishMessage: createPublishMessageUseCase(conversationRepo, threadRepo),
    receiveInstruction: createReceiveInstructionUseCase(
      channelRepo,
      conversationRepo,
      memoryRepo,
      executionRepo,
      processor,
      registry,
    ),
    haltExecution: createHaltExecutionUseCase(
      executionRepo,
      channelRepo,
      conversationRepo,
      processor,
    ),
    confirmExecutionPlan: createConfirmExecutionPlanUseCase(
      executionRepo,
      conversationRepo,
    ),
    submitAdjustment: createSubmitAdjustmentUseCase(
      executionRepo,
      conversationRepo,
      resolver,
      eventPublisher,
    ),
    closeDiscussion: createCloseDiscussionUseCase(threadRepo),
  };
};

export const composeConversationModule = createChatComposition;
