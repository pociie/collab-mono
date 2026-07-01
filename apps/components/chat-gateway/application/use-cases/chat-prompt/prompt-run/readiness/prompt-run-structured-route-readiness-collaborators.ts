import type {
  RouteInstructionRequest,
} from '../../../../ports/inbound/chat-conversation-use-case-ports.js';
import {
  resolveStructuredPromptRoute,
  type StructuredPromptRouteResolutionInput,
} from '../../routing/structured/structured-prompt-routing.js';
import type {
  RoutedPromptRequest,
} from '../../prompt-route/index.js';

export interface StructuredPromptRouteResolver {
  (input: StructuredPromptRouteResolutionInput): Promise<RoutedPromptRequest>;
}

export interface PromptRunStructuredRouteReadinessContext {
  readonly routeInstructionRequest: RouteInstructionRequest;
  readonly resolveStructuredRoute: StructuredPromptRouteResolver;
}

export interface PromptRunStructuredRouteReadinessContextInput {
  readonly routeInstructionRequest: RouteInstructionRequest;
  readonly resolveStructuredRoute?: StructuredPromptRouteResolver;
}

export const createPromptRunStructuredRouteReadinessContext = (
  input: PromptRunStructuredRouteReadinessContextInput,
): PromptRunStructuredRouteReadinessContext => ({
  routeInstructionRequest: input.routeInstructionRequest,
  resolveStructuredRoute: input.resolveStructuredRoute ?? resolveStructuredPromptRoute,
});
