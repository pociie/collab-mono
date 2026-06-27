export type { Channel, ChannelMode, DispatchPolicy, ChannelStatus } from './channel/channel.js';
export { openedChannel, canAccept, policyOf, isForkedChannel } from './channel/channel.js';

export type {
  Exchange, ExchangeStatus, Instruction, InstructionContext, Reply,
} from './conversation/exchange.js';
export {
  instructionReceived, replyDelivered, instructionWithdrawn,
  isAwaiting, isSettled,
} from './conversation/exchange.js';

export type { Message, MessageKind } from './conversation/message.js';
export {
  participantPosted, instructionPosted, thinkingPosted, replyPosted,
  planCardPosted, coordinationCardPosted, noticePosted,
} from './conversation/message.js';

export type { InstructionIntent } from './input/instruction-intent.js';
export {
  classifyInstructionIntent,
  isStatusInquiry,
  isWorkspaceChangeInstruction,
} from './input/instruction-intent.js';

export type { Conversation } from './conversation/conversation.js';
export {
  createConversation, findExchangeOf, exchangesIn,
  hasActiveExchange, latestExchange,
} from './conversation/conversation.js';

export type { AnchorContext, AnchorTarget } from './thread/anchor-context.js';
export { anchorCaptured, describeAnchor, isSameAnchor } from './thread/anchor-context.js';

export type { Thread, ThreadStatus } from './thread/thread.js';
export { openThread, addReply, canResolve } from './thread/thread.js';

export type { ExecutionEvent } from './execution/execution-event.js';
export {
  isPlanProposed, isCoordinationRequested, isReplyDelivered,
  isInstructionWithdrawn, isExecutionFailed,
} from './execution/execution-event.js';

export type {
  ConversationInstructionRoute,
  ConversationRequestRef,
  ConversationTaskRef,
} from './execution/instruction-correlation.js';
export {
  createConversationRequestRef,
  instructionExcerpt,
  routeForInstructionIntent,
} from './execution/instruction-correlation.js';

export type { CoordinationApprovalDecision } from './execution/coordination-approval.js';
export { coordinationApprovalSettled } from './execution/coordination-approval.js';

export type {
  Execution, SingleExecution, ExecutionStatus, AgentKind,
} from './execution/execution.js';
export { createSingleExecution, isTerminal } from './execution/execution.js';

export type { PlanExecution, ExecutionStep } from './execution/execution-plan.js';
export {
  createPlanExecution,
  planProposed, planConfirmed,
  coordinationRequested, coordinationResolvedAt, stepConcluded,
  progressOf, pendingAdjustments, readySteps,
} from './execution/execution-plan.js';

export type {
  AdjustmentSurface, AdjustmentResponse,
  CoordinationKind, CoordinationOption, CoordinationField,
} from './execution/adjustment-surface.js';
export {
  isBlocking, requiresSelection, requiresInput,
  optionChosen, formCompleted,
} from './execution/adjustment-surface.js';

export type {
  Memory, SequentialMemory, SnapshotMemory, ConversationTurn,
} from './memory/memory.js';
export {
  createMemory, turnsOf, forkContextFor, restoredFrom,
} from './memory/memory.js';

export type { WorkflowDefinition, WorkflowStep } from './workflow/workflow-definition.js';
export {
  entrySteps, nextStepsAfter, findStep,
  hasApprovalGates, isStepReady,
} from './workflow/workflow-definition.js';
