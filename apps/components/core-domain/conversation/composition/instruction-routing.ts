import {
  createRouteInstructionRequestUseCase,
} from '../application/use-cases/route-instruction-request-use-case.js';
import type {
  RouteInstructionRequest,
} from '../application/ports/inbound/route-instruction-request.js';

export interface InstructionRoutingUseCases {
  readonly routeInstructionRequest: RouteInstructionRequest;
}

export function instructionRoutingUseCases(): InstructionRoutingUseCases {
  return {
    routeInstructionRequest: createRouteInstructionRequestUseCase(),
  };
}
