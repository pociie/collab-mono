// domain
export * from './domain/index.js';
export type { WorkflowAdjustmentSettled } from './domain/events/workflow-adjustment-settled.js';

// application
export type {
  OpenChatSession, PublishMessage,
  ReceiveInstruction, InstructionOutcome, InstructionAccepted, InstructionForked,
  HaltExecution, ConfirmExecutionPlan, SubmitAdjustment, CloseDiscussion,
  ChannelRepository, ConversationRepository, MemoryRepository,
  ThreadRepository, ExecutionRepository,
  InstructionProcessor, WorkflowRegistry, AdjustmentResolver,
} from './application/index.js';

export {
  createOpenChatSessionUseCase,
  createPublishMessageUseCase,
  createReceiveInstructionUseCase,
  createHaltExecutionUseCase,
  createConfirmExecutionPlanUseCase,
  createSubmitAdjustmentUseCase,
  createCloseDiscussionUseCase,
} from './application/index.js';

export { bindWorkflowToChannel } from './composition/bind-workflow-to-channel.js';
export type { WorkflowChannelBinding } from './composition/bind-workflow-to-channel.js';
