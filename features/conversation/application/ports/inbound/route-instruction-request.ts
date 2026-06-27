import type {
  ConversationInstructionRoute,
  ConversationRequestRef,
} from '../../../domain/execution/instruction-correlation.js';
import type { InstructionIntent } from '../../../domain/input/instruction-intent.js';

export interface RouteInstructionRequestInput {
  readonly content: string;
  readonly workspacePath?: string;
  readonly requestRefId: string;
  readonly requestRef?: ConversationRequestRef;
}

export interface RouteInstructionRequestOutput {
  readonly intent: InstructionIntent;
  readonly route: ConversationInstructionRoute;
  readonly requestRef: ConversationRequestRef;
}

export interface RouteInstructionRequest {
  conduct(input: RouteInstructionRequestInput): RouteInstructionRequestOutput;
}
