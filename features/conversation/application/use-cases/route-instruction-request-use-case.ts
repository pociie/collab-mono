import {
  classifyInstructionIntent,
  createConversationRequestRef,
  routeForInstructionIntent,
} from '../../domain/index.js';
import type {
  RouteInstructionRequest,
  RouteInstructionRequestInput,
  RouteInstructionRequestOutput,
} from '../ports/inbound/route-instruction-request.js';

export function createRouteInstructionRequestUseCase(): RouteInstructionRequest {
  return {
    conduct(input: RouteInstructionRequestInput): RouteInstructionRequestOutput {
      const intent = classifyInstructionIntent(input.content);
      return {
        intent,
        route: routeForInstructionIntent({
          intent,
          hasWorkspacePath: Boolean(input.workspacePath?.trim()),
        }),
        requestRef: createConversationRequestRef({
          id: input.requestRefId,
          content: input.content,
          requestRef: input.requestRef,
        }),
      };
    },
  };
}
