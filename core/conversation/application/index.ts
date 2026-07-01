export type { OpenChatSession, OpenChatSessionInput } from './ports/inbound/open-chat-session.js';
export type { PublishMessage } from './ports/inbound/publish-message.js';
export type { ClassifyInstructionIntent } from './ports/inbound/classify-instruction-intent.js';
export type {
  RouteInstructionRequest,
  RouteInstructionRequestInput,
  RouteInstructionRequestOutput,
} from './ports/inbound/route-instruction-request.js';
export type {
  ReceiveInstruction, InstructionOutcome,
  InstructionAccepted, InstructionForked,
} from './ports/inbound/receive-instruction.js';
export type { HaltExecution } from './ports/inbound/halt-execution.js';
export type { ConfirmExecutionPlan } from './ports/inbound/confirm-execution-plan.js';
export type { SubmitAdjustment } from './ports/inbound/submit-adjustment.js';
export type { ResolveCoordinationApproval } from './ports/inbound/resolve-coordination-approval.js';
export type { CloseDiscussion } from './ports/inbound/close-discussion.js';

export type {
  ChannelRepository, ConversationRepository, MemoryRepository,
  ThreadRepository, ExecutionRepository,
} from './ports/outbound/repositories.js';
export type { InstructionProcessor } from './ports/outbound/instruction-processor.js';
export type { WorkflowRegistry, AdjustmentResolver } from './ports/outbound/workflow-registry.js';
export type { EventPublisher, DomainEvent } from './ports/outbound/event-publisher.js';

export { createOpenChatSessionUseCase }   from './use-cases/open-chat-session-use-case.js';
export { createPublishMessageUseCase }    from './use-cases/publish-message-use-case.js';
export { createClassifyInstructionIntentUseCase } from './use-cases/classify-instruction-intent-use-case.js';
export { createRouteInstructionRequestUseCase } from './use-cases/route-instruction-request-use-case.js';
export { createReceiveInstructionUseCase } from './use-cases/receive-instruction-use-case.js';
export { createHaltExecutionUseCase }     from './use-cases/halt-execution-use-case.js';
export { createConfirmExecutionPlanUseCase } from './use-cases/confirm-execution-plan-use-case.js';
export { createSubmitAdjustmentUseCase }  from './use-cases/submit-adjustment-use-case.js';
export { createResolveCoordinationApprovalUseCase } from './use-cases/resolve-coordination-approval-use-case.js';
export { createCloseDiscussionUseCase }   from './use-cases/close-discussion-use-case.js';
