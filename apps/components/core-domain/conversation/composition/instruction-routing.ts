import {
  createGovernedRouteInstructionRequestUseCase,
  createRouteInstructionRequestUseCase,
  type GovernedRouteInstructionRequest,
} from '../application/use-cases/route-instruction-request-use-case.js';
import {
  createDecideConversationPurposeUseCase,
  createObserveInstructionRoutingUseCase,
} from '../application/use-cases/decide-conversation-purpose-use-case.js';
import type { DecideConversationPurpose } from '../application/ports/inbound/decide-conversation-purpose.js';
import type { ObserveInstructionRouting } from '../application/ports/inbound/observe-instruction-routing.js';
import type { RouteInstructionRequest } from '../application/ports/inbound/route-instruction-request.js';
import {
  normalizeConversationRouteGovernancePosture,
  type ConversationRouteGovernancePosture,
} from '../domain/execution/conversation-route-governance-posture.domain-policy.js';

export interface InstructionRoutingUseCases {
  readonly decideConversationPurpose: DecideConversationPurpose;
  readonly observeInstructionRouting: ObserveInstructionRouting;
  readonly routeInstructionRequest: RouteInstructionRequest;
  readonly governedRouteInstructionRequest: GovernedRouteInstructionRequest;
}

export function instructionRoutingUseCases(input?: {
  readonly routeGovernancePosture?: ConversationRouteGovernancePosture;
}): InstructionRoutingUseCases {
  const posture = normalizeConversationRouteGovernancePosture(input?.routeGovernancePosture);
  const routeInstructionRequest = createRouteInstructionRequestUseCase();
  return {
    decideConversationPurpose: createDecideConversationPurposeUseCase(),
    observeInstructionRouting: createObserveInstructionRoutingUseCase(routeInstructionRequest),
    routeInstructionRequest,
    governedRouteInstructionRequest: createGovernedRouteInstructionRequestUseCase(posture),
  };
}
