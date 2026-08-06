import type { PromptRunRequestRef } from '../../../../../domain/prompt-run/index.js';
import type { GenerateStructuredOutput } from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type { PromptRunRoutingContext } from '../../../../../domain/prompt-run/index.js';
import type { WorkspaceWriteAccessEvidence } from '../../../../ports/outbound/workspace/workspace-write-access-resolver.js';
import {
  createPromptRunStructuredRouteReadinessContext,
  type PromptRunStructuredRouteReadinessContext,
  type PromptRunStructuredRouteReadinessContextInput,
} from './prompt-run-structured-route-readiness-collaborators.js';
import type { RoutedPromptRequest } from '../../prompt-route/index.js';

export type {
  PromptRunStructuredRouteReadinessContext,
  PromptRunStructuredRouteReadinessContextInput,
  StructuredPromptRouteResolver,
} from './prompt-run-structured-route-readiness-collaborators.js';

export interface PromptRunStructuredRouteReadinessInput {
  readonly routedPrompt: RoutedPromptRequest;
  readonly generateStructuredOutput: GenerateStructuredOutput;
  readonly routingContext: PromptRunRoutingContext;
  readonly content: string;
  readonly workspaceWriteAccess: WorkspaceWriteAccessEvidence;
  readonly requestRef: PromptRunRequestRef;
  readonly model?: string;
  readonly providerId?: string;
}

export class PromptRunStructuredRouteReadiness {
  private constructor(private readonly context: PromptRunStructuredRouteReadinessContext) {}

  static from(
    input: PromptRunStructuredRouteReadinessContextInput,
  ): PromptRunStructuredRouteReadiness {
    return new PromptRunStructuredRouteReadiness(
      createPromptRunStructuredRouteReadinessContext(input),
    );
  }

  prepare(input: PromptRunStructuredRouteReadinessInput): Promise<RoutedPromptRequest> {
    return this.context.resolveStructuredRoute({
      routedPrompt: input.routedPrompt,
      routeInstructionRequest: this.context.routeInstructionRequest,
      generateStructuredOutput: input.generateStructuredOutput,
      routingContext: input.routingContext,
      content: input.content,
      workspaceWriteAccess: input.workspaceWriteAccess,
      requestRef: input.requestRef,
      model: input.model,
      providerId: input.providerId,
    });
  }
}
