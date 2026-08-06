import type { ConversationPurposeDecision } from '../../../domain/input/conversation-purpose.js';
import type {
  RouteInstructionRequestInput,
  RouteInstructionRequestOutput,
} from './route-instruction-request.js';

export interface ObserveInstructionRoutingInput extends RouteInstructionRequestInput {
  readonly taskRefId?: string;
}

export interface InstructionRoutingObservation {
  readonly legacyRoute: RouteInstructionRequestOutput;
  readonly purposeDecision: ConversationPurposeDecision;
}

export interface ObserveInstructionRouting {
  conduct(input: ObserveInstructionRoutingInput): InstructionRoutingObservation;
}
