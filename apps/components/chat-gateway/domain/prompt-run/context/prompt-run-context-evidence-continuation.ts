export interface PromptRunContextEvidenceContinuationCommand {
  readonly coordinationId: string;
  readonly loadedContext: readonly {
    readonly label: string;
    readonly excerpt: string;
  }[];
}

export interface PromptRunContextEvidenceContinuationContextRef {
  readonly kind: 'chat_message';
  readonly id: string;
  readonly label: string;
  readonly excerpt: string;
  readonly content: string;
}

const MISSING_ORIGINAL_REQUEST_MESSAGE =
  '원래 요청 snapshot을 찾지 못해 continuation command를 실행하지 못했습니다.';

type PromptRunContextEvidenceContinuationDecisionState<TReadyRequest, TMissingRequestRef> =
  (handlers: PromptRunContextEvidenceContinuationDecisionHandlers<TReadyRequest, TMissingRequestRef, unknown>) => unknown;

export interface PromptRunContextEvidenceContinuationDecisionHandlers<TReadyRequest, TMissingRequestRef, TResult> {
  readonly ready: (request: TReadyRequest) => TResult;
  readonly missingOriginalRequest: (requestRef: TMissingRequestRef) => TResult;
}

export class PromptRunContextEvidenceContinuationDecision<TReadyRequest, TMissingRequestRef> {
  private constructor(
    private readonly state: PromptRunContextEvidenceContinuationDecisionState<TReadyRequest, TMissingRequestRef>,
  ) {}

  static ready<TReadyRequest, TMissingRequestRef>(
    request: TReadyRequest,
  ): PromptRunContextEvidenceContinuationDecision<TReadyRequest, TMissingRequestRef> {
    return new PromptRunContextEvidenceContinuationDecision(handlers => handlers.ready(request));
  }

  static missingOriginalRequest<TReadyRequest, TMissingRequestRef>(
    requestRef: TMissingRequestRef,
  ): PromptRunContextEvidenceContinuationDecision<TReadyRequest, TMissingRequestRef> {
    return new PromptRunContextEvidenceContinuationDecision(handlers => handlers.missingOriginalRequest(requestRef));
  }

  match<TResult>(
    handlers: PromptRunContextEvidenceContinuationDecisionHandlers<TReadyRequest, TMissingRequestRef, TResult>,
  ): TResult {
    return this.state(
      handlers as PromptRunContextEvidenceContinuationDecisionHandlers<TReadyRequest, TMissingRequestRef, unknown>,
    ) as TResult;
  }
}

export class PromptRunContextEvidenceContinuation {
  private constructor(private readonly command: PromptRunContextEvidenceContinuationCommand) {}

  static from(command: PromptRunContextEvidenceContinuationCommand): PromptRunContextEvidenceContinuation {
    return new PromptRunContextEvidenceContinuation(command);
  }

  static missingOriginalRequestMessage(): string {
    return MISSING_ORIGINAL_REQUEST_MESSAGE;
  }

  evidenceRefs(): readonly PromptRunContextEvidenceContinuationContextRef[] {
    return this.command.loadedContext.map((context, index) => ({
      kind: 'chat_message',
      id: `coordination:${this.command.coordinationId}:${index}`,
      label: context.label,
      excerpt: context.excerpt.slice(0, 220),
      content: [
        `[Coordination Evidence: ${this.command.coordinationId}]`,
        context.excerpt,
      ].join('\n'),
    }));
  }

  content(originalContent: string): string {
    return [
      originalContent,
      '',
      '[Continuation]',
      `coordinationId: ${this.command.coordinationId}`,
      '아래 coordination response evidence를 반영해 원래 요청을 이어서 수행해줘.',
      ...this.command.loadedContext.map(context => `- ${context.label}: ${context.excerpt}`),
    ].join('\n');
  }

  missingOriginalRequestRef(requestRefId: string): {
    readonly id: string;
    readonly label: string;
    readonly excerpt: string;
  } {
    return {
      id: requestRefId,
      label: 'Continuation',
      excerpt: this.command.coordinationId,
    };
  }
}
