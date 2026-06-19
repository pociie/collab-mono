// Composition Root: In-Memory 구현체 → use case 조립
// InstructionProcessor(OpenAI), WorkflowRegistry(goal ACL), ShareSessionStore는 외부에서 주입한다.

export { createOpenAIInstructionProcessor }
  from './adapters/outbound/openai/create-openai-instruction-processor.js';
export type { ResumableInstructionProcessor, OpenAIProcessorConfig }
  from './adapters/outbound/openai/create-openai-instruction-processor.js';
export { createGoalWorkflowRegistry }
  from './adapters/outbound/goal/create-goal-workflow-registry.js';
export { createEngineAdjustmentResolver }
  from './adapters/outbound/engine/create-engine-adjustment-resolver.js';
export type { EngineShareSessionRecorder }
  from './adapters/outbound/engine/create-engine-adjustment-resolver.js';
export { InMemoryShareSessionStore }
  from './adapters/outbound/in-memory/in-memory-share-session-store.js';
export { InProcessEventPublisher }
  from './adapters/outbound/event/in-process-event-publisher.js';
export { DaprEventPublisher }
  from './adapters/outbound/event/dapr-event-publisher.js';
export type { DaprPubSubClientLike }
  from './adapters/outbound/event/dapr-event-publisher.js';
export { DaprShareSessionStore }
  from './adapters/outbound/dapr/dapr-share-session-store.js';
export type { DaprStateClientLike }
  from './adapters/outbound/dapr/dapr-share-session-store.js';

// ── Phase 5: Redis 어댑터 (InMemory 어댑터의 drop-in 대체) ──────────────────
export { RedisShareSessionStore }
  from './adapters/outbound/redis/redis-share-session-store.js';
export type { RedisClientLike, RedisFeedbackEntry }
  from './adapters/outbound/redis/redis-share-session-store.js';
export { RedisChannelRepository }
  from './adapters/outbound/redis/redis-channel-repository.js';
export { RedisExecutionRepository }
  from './adapters/outbound/redis/redis-execution-repository.js';

// ── In-Memory Repository 구현체 공개 ─────────────────────────────────────────
export { InMemoryChannelRepository }
  from './adapters/outbound/in-memory/in-memory-channel-repository.js';
export { InMemoryConversationRepository }
  from './adapters/outbound/in-memory/in-memory-conversation-repository.js';
export { InMemoryExecutionRepository }
  from './adapters/outbound/in-memory/in-memory-execution-repository.js';
export { InMemoryMemoryRepository }
  from './adapters/outbound/in-memory/in-memory-memory-repository.js';
export { InMemoryThreadRepository }
  from './adapters/outbound/in-memory/in-memory-thread-repository.js';

// ── Composition Root ──────────────────────────────────────────────────────────

import {
  createOpenChatSessionUseCase,
  createPublishMessageUseCase,
  createReceiveInstructionUseCase,
  createHaltExecutionUseCase,
  createConfirmExecutionPlanUseCase,
  createSubmitAdjustmentUseCase,
  createCloseDiscussionUseCase,
} from './application/index.js';
import type {
  OpenChatSession, PublishMessage,
  ReceiveInstruction, HaltExecution,
  ConfirmExecutionPlan, SubmitAdjustment, CloseDiscussion,
  InstructionProcessor, WorkflowRegistry, EventPublisher,
} from './application/index.js';
import type { ResumableInstructionProcessor }
  from './adapters/outbound/openai/create-openai-instruction-processor.js';
import { createEngineAdjustmentResolver }
  from './adapters/outbound/engine/create-engine-adjustment-resolver.js';
import type { EngineShareSessionRecorder }
  from './adapters/outbound/engine/create-engine-adjustment-resolver.js';
import { InMemoryChannelRepository }
  from './adapters/outbound/in-memory/in-memory-channel-repository.js';
import { InMemoryConversationRepository }
  from './adapters/outbound/in-memory/in-memory-conversation-repository.js';
import { InMemoryExecutionRepository }
  from './adapters/outbound/in-memory/in-memory-execution-repository.js';
import { InMemoryMemoryRepository }
  from './adapters/outbound/in-memory/in-memory-memory-repository.js';
import { InMemoryThreadRepository }
  from './adapters/outbound/in-memory/in-memory-thread-repository.js';

export type ChatComposition = {
  openChatSession: OpenChatSession;
  publishMessage: PublishMessage;
  receiveInstruction: ReceiveInstruction;
  haltExecution: HaltExecution;
  confirmExecutionPlan: ConfirmExecutionPlan;
  submitAdjustment: SubmitAdjustment;
  closeDiscussion: CloseDiscussion;
};

// processor:      InstructionProcessor 또는 ResumableInstructionProcessor
//   ResumableInstructionProcessor를 전달하면 submitAdjustment 시
//   processor.resolveAdjustment()가 자동 호출되어 conductPlan이 재개된다.
// registry:       WorkflowRegistry 구현체 (createGoalWorkflowRegistry)
// recorder:       EngineShareSessionRecorder 구현체 (InMemoryShareSessionStore)
// eventPublisher: EventPublisher 구현체 (InProcessEventPublisher) — 생략하면 이벤트 발행 없음
export const createChatComposition = (
  processor: InstructionProcessor | ResumableInstructionProcessor,
  registry: WorkflowRegistry,
  recorder: EngineShareSessionRecorder,
  eventPublisher?: EventPublisher,
): ChatComposition => {
  const channelRepo      = new InMemoryChannelRepository();
  const conversationRepo = new InMemoryConversationRepository();
  const executionRepo    = new InMemoryExecutionRepository();
  const memoryRepo       = new InMemoryMemoryRepository();
  const threadRepo       = new InMemoryThreadRepository();
  const engineResolver   = createEngineAdjustmentResolver(recorder);

  // ResumableInstructionProcessor이면 조정 응답을 processor에도 전달한다.
  // conductPlan 내부의 waitForAdjustment Promise가 이 호출로 해제된다.
  const resolver = 'resolveAdjustment' in processor
    ? {
        resolve({ adjustmentId, response, responderId }: Parameters<typeof engineResolver.resolve>[0]) {
          engineResolver.resolve({ adjustmentId, response, responderId });
          (processor as ResumableInstructionProcessor).resolveAdjustment(adjustmentId, response);
        },
      }
    : engineResolver;

  return {
    openChatSession:     createOpenChatSessionUseCase(channelRepo, memoryRepo),
    publishMessage:      createPublishMessageUseCase(conversationRepo, threadRepo),
    receiveInstruction:  createReceiveInstructionUseCase(
      channelRepo, conversationRepo, memoryRepo, executionRepo, processor, registry,
    ),
    haltExecution:       createHaltExecutionUseCase(
      executionRepo, channelRepo, conversationRepo, processor,
    ),
    confirmExecutionPlan: createConfirmExecutionPlanUseCase(
      executionRepo, conversationRepo, processor,
    ),
    submitAdjustment:    createSubmitAdjustmentUseCase(
      executionRepo, conversationRepo, resolver, eventPublisher,
    ),
    closeDiscussion:     createCloseDiscussionUseCase(threadRepo),
  };
};
