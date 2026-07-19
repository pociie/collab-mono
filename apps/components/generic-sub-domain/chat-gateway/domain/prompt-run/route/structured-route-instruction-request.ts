import type {
  ConversationRequestRef,
  LlmRouteJudgement,
} from '../snapshot/prompt-run-conversation-snapshots.js';
import type {
  PromptRunRoutingContext,
} from '../context/prompt-run-routing-context.js';

export interface StructuredRouteInstructionRequestInput {
  readonly content: string;
  readonly workspacePath?: string;
  readonly requestRefId: string;
  readonly requestRef: ConversationRequestRef;
  readonly contextRefKinds: readonly string[];
  readonly availableAgents: PromptRunRoutingContext['availableAgents'];
  readonly providerId?: string;
  readonly modelId?: string;
  readonly structuredJudgement: LlmRouteJudgement;
}

export class StructuredRouteInstructionRequest {
  private constructor(private readonly input: {
    readonly content: string;
    readonly workspacePath?: string;
    readonly requestRef: ConversationRequestRef;
    readonly routingContext: PromptRunRoutingContext;
    readonly providerId?: string;
    readonly model?: string;
    readonly judgement: LlmRouteJudgement;
  }) {}

  static from(input: {
    readonly content: string;
    readonly workspacePath?: string;
    readonly requestRef: ConversationRequestRef;
    readonly routingContext: PromptRunRoutingContext;
    readonly providerId?: string;
    readonly model?: string;
    readonly judgement: LlmRouteJudgement;
  }): StructuredRouteInstructionRequest {
    return new StructuredRouteInstructionRequest(input);
  }

  routeRequestInput(): StructuredRouteInstructionRequestInput {
    return {
      content: this.input.content,
      workspacePath: this.input.workspacePath,
      requestRefId: this.input.requestRef.id,
      requestRef: this.input.requestRef,
      contextRefKinds: this.input.routingContext.request.contextRefKinds,
      availableAgents: this.input.routingContext.availableAgents,
      providerId: this.input.providerId,
      modelId: this.input.model,
      structuredJudgement: this.input.judgement,
    };
  }
}
