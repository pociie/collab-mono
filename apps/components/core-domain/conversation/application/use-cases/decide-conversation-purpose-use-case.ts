import type {
  DecideConversationPurpose,
  DecideConversationPurposeInput,
} from '../ports/inbound/decide-conversation-purpose.js';
import type { ObserveInstructionRouting } from '../ports/inbound/observe-instruction-routing.js';
import type { RouteInstructionRequest } from '../ports/inbound/route-instruction-request.js';
import {
  decideConversationPurpose,
  type ConversationPurposeDecision,
} from '../../domain/input/conversation-purpose.js';
import { analyzeInstructionSignals, classifyInstructionIntent } from '../../domain/input/index.js';

export function createDecideConversationPurposeUseCase(): DecideConversationPurpose {
  return {
    conduct(input) {
      const signalProfile = analyzeInstructionSignals(input.content);
      return decisionFromSignals(input, signalProfile, classifyInstructionIntent(input.content));
    },
  };
}

export function createObserveInstructionRoutingUseCase(
  routeInstructionRequest: RouteInstructionRequest,
): ObserveInstructionRouting {
  return {
    conduct(input) {
      const legacyRoute = routeInstructionRequest.conduct(input);
      const purposeDecision = decisionFromSignals(
        input,
        legacyRoute.signalProfile,
        legacyRoute.intent,
      );
      return Object.freeze({ legacyRoute, purposeDecision });
    },
  };
}

function decisionFromSignals(
  input: DecideConversationPurposeInput,
  signalProfile: ReturnType<typeof analyzeInstructionSignals>,
  intent: ReturnType<typeof classifyInstructionIntent>,
): ConversationPurposeDecision {
  return decideConversationPurpose({
    intent,
    signalProfile,
    continuationSignal: signalProfile.continuationSignal,
    requestRefId: input.requestRefId,
    taskRefId: input.taskRefId,
  });
}
