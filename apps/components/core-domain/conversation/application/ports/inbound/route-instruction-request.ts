import type {
  AgentRoutingCapability,
  AgentWorkflowRouteContract,
  LlmRouteJudgement,
  ConversationInstructionRoute,
  ConversationRequestRef,
  ConversationExecutionScopeBinding,
  ConversationExecutionScopeRefs,
} from '../../../domain/execution/index.js';
import type {
  ConversationInstructionRoutingHints,
  ContinuationSignal,
  InstructionSignalProfile,
  InstructionIntent,
} from '../../../domain/input/index.js';

export type {
  ConversationInstructionEffectHint,
  ConversationInstructionPurposeHint,
  ConversationInstructionRoutingHints,
} from '../../../domain/input/index.js';

export interface RouteInstructionRequestInput extends ConversationInstructionRoutingHints {
  readonly content: string;
  readonly workspacePath?: string;
  readonly requestRefId: string;
  readonly requestRef?: ConversationRequestRef;
  readonly hasWriteAccess?: boolean;
  readonly contextRefKinds?: readonly string[];
  readonly availableAgents?: readonly AgentRoutingCapability[];
  readonly providerId?: string;
  readonly modelId?: string;
  readonly structuredJudgement?: LlmRouteJudgement;
  readonly executionScopeRefs?: ConversationExecutionScopeRefs;
}

export interface RouteInstructionRequestOutput {
  readonly intent: InstructionIntent;
  readonly signalProfile: InstructionSignalProfile;
  readonly continuationSignal: ContinuationSignal;
  readonly route: ConversationInstructionRoute;
  readonly routeContract: AgentWorkflowRouteContract;
  readonly requestRef: ConversationRequestRef;
  readonly executionScope: ConversationExecutionScopeBinding;
}

export interface RouteInstructionRequest {
  conduct(input: RouteInstructionRequestInput): RouteInstructionRequestOutput;
}
