import type { PromptRunRequestRef } from '../../../../../domain/prompt-run/index.js';
import type { GenerateStructuredOutput } from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type { RouteInstructionRequest } from '../../../../ports/inbound/chat-conversation-use-case-ports.js';
import type { PromptRunRoutingContext } from '../../../../../domain/prompt-run/index.js';
import type { WorkspaceWriteAccessEvidence } from '../../../../ports/outbound/workspace/workspace-write-access-resolver.js';
import { StructuredRouteInstructionRequest } from '../../../../../domain/prompt-run/index.js';
import { judgeRouteWithStructuredRouter } from './structured-route-judgement.js';
import type { RoutedPromptRequest } from '../../prompt-route/index.js';

export interface StructuredPromptRouteResolutionInput {
  readonly routedPrompt: RoutedPromptRequest;
  readonly routeInstructionRequest: RouteInstructionRequest;
  readonly generateStructuredOutput: GenerateStructuredOutput;
  readonly routingContext: PromptRunRoutingContext;
  readonly content: string;
  readonly workspaceWriteAccess: WorkspaceWriteAccessEvidence;
  readonly requestRef: PromptRunRequestRef;
  readonly model?: string;
  readonly providerId?: string;
}

export async function resolveStructuredPromptRoute(
  input: StructuredPromptRouteResolutionInput,
): Promise<RoutedPromptRequest> {
  if (!input.routedPrompt.requiresStructuredRouterConsultation()) {
    return input.routedPrompt;
  }

  const structuredRoute = await judgeRouteWithStructuredRouter({
    generateStructuredOutput: input.generateStructuredOutput,
    routingContext: input.routingContext,
    model: input.model,
    provider: input.providerId,
  });

  return input.routedPrompt.settleStructuredRoute({
    judgementResult: structuredRoute,
    selectedOutputFor: judgement => {
      const routeRequest = StructuredRouteInstructionRequest.from({
        content: input.content,
        workspacePath: input.workspaceWriteAccess.workspacePath,
        requestRef: input.requestRef,
        providerId: input.providerId,
        model: input.model,
        routingContext: input.routingContext,
        judgement,
      });
      return input.routeInstructionRequest.conduct({
        ...routeRequest.routeRequestInput(),
        hasWriteAccess: input.workspaceWriteAccess.hasWriteAccess,
        executionScopeRefs: input.routedPrompt.executionScope(),
      });
    },
  });
}
