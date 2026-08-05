import {
  createGovernedRouteInstructionRequestUseCase,
  createRouteInstructionRequestUseCase,
  type GovernedRouteInstructionRequest,
} from '../application/use-cases/route-instruction-request-use-case.js';
import type { RouteInstructionRequest } from '../application/ports/inbound/route-instruction-request.js';
import {
  normalizeConversationRouteGovernancePosture,
  type ConversationRouteGovernancePosture,
} from '../domain/execution/conversation-route-governance-posture.domain-policy.js';

export interface InstructionRoutingUseCases {
  readonly routeInstructionRequest: RouteInstructionRequest;
  readonly governedRouteInstructionRequest: GovernedRouteInstructionRequest;
}

export function instructionRoutingUseCases(input?: {
  readonly routeGovernancePosture?: ConversationRouteGovernancePosture;
}): InstructionRoutingUseCases {
  const posture = normalizeConversationRouteGovernancePosture(input?.routeGovernancePosture);
  return {
    routeInstructionRequest: createRouteInstructionRequestUseCase(),
    governedRouteInstructionRequest: createGovernedRouteInstructionRequestUseCase(posture),
  };
}
