import type {
  AdjustmentSubmission,
  ClosedDiscussion,
  CloseDiscussion,
  ConfirmedExecutionPlan,
  ConfirmExecutionPlan,
  DiscussionClosure,
  DecideConversationPurpose,
  ExecutionHaltRequest,
  ExecutionHaltSettlement,
  ExecutionPlanConfirmation,
  HaltExecution,
  InstructionOutcome,
  InstructionReception,
  MessagePublication,
  OpenChatSession,
  OpenChatSessionInput,
  OpenedChatSession,
  PublishMessage,
  PublishedMessage,
  ReceiveInstruction,
  ResolveCoordinationApproval,
  RouteInstructionRequest,
  RouteInstructionRequestOutput,
  SubmitAdjustment,
} from '@collab/feature-conversation/inbound';
import type {
  AdjustmentResponse,
  AgentWorkflowRouteContract,
  ContinuationSignal,
  ConversationPurposeDecision,
  ConversationTaskRef,
  ConversationRequestRef,
  CoordinationRequest,
  CoordinationApprovalDecision,
  WorkflowDefinition,
  WorkflowArtifactExpectation,
  WorkflowControlSurface,
} from '@collab/feature-conversation/read-model';
export { projectConversationRouteWorkflowExpectation } from '@collab/feature-conversation/read-model';

export const OPEN_CHAT_SESSION = Symbol('OPEN_CHAT_SESSION');
export const PUBLISH_MESSAGE = Symbol('PUBLISH_MESSAGE');
export const RECEIVE_INSTRUCTION = Symbol('RECEIVE_INSTRUCTION');
export const HALT_EXECUTION = Symbol('HALT_EXECUTION');
export const CONFIRM_PLAN = Symbol('CONFIRM_PLAN');
export const SUBMIT_ADJUSTMENT = Symbol('SUBMIT_ADJUSTMENT');
export const CLOSE_DISCUSSION = Symbol('CLOSE_DISCUSSION');
export const ROUTE_INSTRUCTION_REQUEST = Symbol('ROUTE_INSTRUCTION_REQUEST');
export const DECIDE_CONVERSATION_PURPOSE = Symbol('DECIDE_CONVERSATION_PURPOSE');
export const RESOLVE_COORDINATION_APPROVAL = Symbol('RESOLVE_COORDINATION_APPROVAL');

export type {
  AdjustmentResponse,
  AdjustmentSubmission,
  AgentWorkflowRouteContract,
  ClosedDiscussion,
  CloseDiscussion,
  ConfirmedExecutionPlan,
  ConfirmExecutionPlan,
  ContinuationSignal,
  ConversationPurposeDecision,
  DiscussionClosure,
  DecideConversationPurpose,
  ExecutionHaltRequest,
  ExecutionHaltSettlement,
  ExecutionPlanConfirmation,
  HaltExecution,
  InstructionOutcome,
  InstructionReception,
  MessagePublication,
  OpenChatSession,
  OpenChatSessionInput,
  OpenedChatSession,
  PublishMessage,
  PublishedMessage,
  ReceiveInstruction,
  ResolveCoordinationApproval,
  SubmitAdjustment,
  ConversationTaskRef,
  ConversationRequestRef,
  CoordinationRequest,
  CoordinationApprovalDecision,
  RouteInstructionRequest,
  RouteInstructionRequestOutput,
  WorkflowDefinition,
  WorkflowArtifactExpectation,
  WorkflowControlSurface,
};
