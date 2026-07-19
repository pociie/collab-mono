import type {
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  PromptRunTextResponseCompletion,
} from '../../../../domain/prompt-run/index.js';
import type {
  PromptRunTextResponseCompletionDescription,
} from '../../../../domain/prompt-run/index.js';
import {
  createRuntimeTextResponseCompletionContext,
  type RuntimeTextResponseCompletionContext,
  type RuntimeTextResponseCompletionContextInput,
} from './runtime-text-response-completion-collaborators.js';

export type {
  RuntimeTextResponseCompletionContext,
  RuntimeTextResponseCompletionContextInput,
} from './runtime-text-response-completion-collaborators.js';

export interface RuntimeTextCompletionInput {
  readonly subAgentRun: SubAgentRun;
  readonly reply: string;
  readonly outputSummary: PromptRunTextResponseCompletionDescription['outputSummary'];
  readonly traceSummary: PromptRunTextResponseCompletionDescription['traceSummary'];
  readonly completedAt?: number;
  readonly outputData?: unknown;
}

export class RuntimeTextResponseCompletion {
  private constructor(private readonly context: RuntimeTextResponseCompletionContext) {}

  static from(input: RuntimeTextResponseCompletionContextInput): RuntimeTextResponseCompletion {
    return new RuntimeTextResponseCompletion(
      createRuntimeTextResponseCompletionContext(input),
    );
  }

  complete(input: RuntimeTextCompletionInput): SubAgentRun {
    const completion = PromptRunTextResponseCompletion.from({
      runId: input.subAgentRun.id,
      reply: input.reply,
      outputSummary: input.outputSummary,
      traceSummary: input.traceSummary,
      completedAt: input.completedAt ?? this.context.now(),
      outputData: input.outputData,
    });
    const impact = completion.textResponseImpact();
    const completedRun = this.context.runs.updateSubAgentRun(
      this.context.client,
      input.subAgentRun,
      impact.subAgentPatch,
    );
    this.context.runs.emitRunTrace(this.context.client, impact.outputCreatedTrace);
    return completedRun;
  }
}
