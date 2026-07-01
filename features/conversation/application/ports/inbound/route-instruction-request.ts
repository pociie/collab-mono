import type {
  AgentRoutingCapability,
  AgentWorkflowRouteContract,
  LlmRouteJudgement,
  ConversationInstructionRoute,
  ConversationRequestRef,
} from '../../../domain/execution/index.js';
import type {
  ContinuationSignal,
  InstructionSignalProfile,
  InstructionIntent,
} from '../../../domain/input/index.js';

export interface RouteInstructionRequestInput {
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
}

export interface RouteInstructionRequestOutput {
  readonly intent: InstructionIntent;
  readonly signalProfile: InstructionSignalProfile;
  readonly continuationSignal: ContinuationSignal;
  readonly route: ConversationInstructionRoute;
  readonly routeContract: AgentWorkflowRouteContract;
  readonly requestRef: ConversationRequestRef;
}

export interface RouteInstructionRequest {
  conduct(input: RouteInstructionRequestInput): RouteInstructionRequestOutput;
}
