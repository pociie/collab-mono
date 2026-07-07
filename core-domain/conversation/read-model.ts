// Conversation read-model public contract.
//
// This entry exposes immutable contracts that other modules may read without
// depending on conversation application or domain implementation files.

export type {
  ContinuationSignal,
} from './domain/input/continuation-signal.js';
export type {
  InstructionIntent,
  InstructionIntentKind,
  InstructionSignalProfile,
} from './domain/input/instruction-intent.js';
export type {
  AgentRoutingCapability,
  AgentWorkflowActionAuthority,
  AgentWorkflowPrimaryIntent,
  AgentWorkflowRouteContract,
  AgentWorkflowTopology,
  LlmRouteJudgement,
} from './domain/execution/agent-workflow-route-contract.js';
export type {
  ConversationInstructionRoute,
  ConversationRequestRef,
  ConversationTaskRef,
} from './domain/execution/instruction-correlation.js';
export type {
  WorkflowArtifactExpectation,
  WorkflowControlSurface,
} from './domain/execution/workflow-control-surface.js';
export type {
  RoutingObservation,
} from './domain/execution/routing-recommendation.js';
export type {
  CoordinationApprovalDecision,
} from './domain/execution/coordination-approval.js';
export type {
  AgentCoordinationProposal,
  AgentCoordinationStance,
  CoordinationRequest,
  CoordinationRequestKind,
  CoordinationRequestStatus,
  CoordinationRequiredDecision,
  CoordinationResolution,
  CoordinationResolutionAction,
  CoordinationResponse,
} from './domain/execution/coordination-request.js';
export type {
  AdjustmentResponse,
  AdjustmentSurfaceSnapshot,
  CoordinationField,
  CoordinationKind,
  CoordinationOption,
} from './domain/execution/adjustment-surface.js';
export type {
  AgentKind,
} from './domain/execution/execution.js';
export type {
  WorkflowDefinition,
  WorkflowStep,
} from './domain/workflow/workflow-definition.js';
