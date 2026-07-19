import type {
  PromptRunRequestRef,
  PromptRunTaskRef,
} from '../../../../../domain/prompt-run/index.js';
import type {
  OrchestratorRun,
} from '../../../../../domain/prompt-run/index.js';
import type {
  PromptRunFinalAnswerDecision,
} from '../../../../../domain/prompt-run/index.js';
import {
  PromptRunFinalAnswerSettlement,
} from '../../../../../domain/prompt-run/index.js';
import {
  createPromptRunFinalAnswerResponseCompletionContext,
  type PromptRunFinalAnswerResponseCompletionContext,
  type PromptRunFinalAnswerResponseCompletionContextInput,
} from './prompt-run-final-answer-response-completion-collaborators.js';

export type {
  PromptRunFinalAnswerResponseCompletionContext,
  PromptRunFinalAnswerResponseCompletionContextInput,
} from './prompt-run-final-answer-response-completion-collaborators.js';

export class PromptRunFinalAnswerResponseCompletion {
  private constructor(private readonly context: PromptRunFinalAnswerResponseCompletionContext) {}

  static from(
    input: PromptRunFinalAnswerResponseCompletionContextInput,
  ): PromptRunFinalAnswerResponseCompletion {
    return new PromptRunFinalAnswerResponseCompletion(
      createPromptRunFinalAnswerResponseCompletionContext(input),
    );
  }

  complete(input: {
    readonly orchestratorRun: OrchestratorRun;
    readonly requestRef: PromptRunRequestRef;
    readonly taskRef?: PromptRunTaskRef;
    readonly reply: string;
    readonly decision?: PromptRunFinalAnswerDecision;
    readonly completedAt?: number;
  }): void {
    const finalAnswer = PromptRunFinalAnswerSettlement.from({
      baseAnswer: input.reply,
      decision: input.decision,
      completedAt: input.completedAt ?? this.context.now(),
    });
    const impact = finalAnswer.finalAnswerImpact();
    this.context.runs.updateOrchestratorRun(
      this.context.client,
      input.orchestratorRun,
      impact.orchestratorPatch,
    );
    this.context.clientPublisher.replyCompleted(this.context.client, {
      ...impact.replyDelivery.completion,
      requestRef: input.requestRef,
      taskRef: input.taskRef,
    });
  }
}
