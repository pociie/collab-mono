import type {
  PromptRunTraceIntent,
} from '../lifecycle/prompt-run-start.js';

export interface PromptRunTextResponseCompletionPatch {
  readonly status: 'completed';
  readonly completedAt: number;
  readonly output: {
    readonly kind: 'text';
    readonly summary: string;
    readonly content: string;
    readonly data?: unknown;
  };
}

export interface PromptRunTextResponseCompletionDescription {
  readonly outputSummary: string;
  readonly traceSummary: string;
}

export interface PromptRunTextResponseImpact {
  readonly subAgentPatch: PromptRunTextResponseCompletionPatch;
  readonly outputCreatedTrace: PromptRunTraceIntent;
}

export class PromptRunTextResponseCompletion {
  private constructor(
    private readonly input: {
      readonly runId: string;
      readonly reply: string;
      readonly outputSummary: string;
      readonly traceSummary: string;
      readonly completedAt: number;
      readonly outputData?: unknown;
    },
  ) {}

  static from(input: {
    readonly runId: string;
    readonly reply: string;
    readonly outputSummary: string;
    readonly traceSummary: string;
    readonly completedAt: number;
    readonly outputData?: unknown;
  }): PromptRunTextResponseCompletion {
    return new PromptRunTextResponseCompletion(input);
  }

  static modelReply(): PromptRunTextResponseCompletionDescription {
    return {
      outputSummary: '모델 응답 생성을 완료했습니다.',
      traceSummary: '모델 응답을 생성했습니다.',
    };
  }

  static statusReport(): PromptRunTextResponseCompletionDescription {
    return {
      outputSummary: '작업 상태 보고를 완료했습니다.',
      traceSummary: '상태 보고 답변을 생성했습니다.',
    };
  }

  subAgentPatch(): PromptRunTextResponseCompletionPatch {
    const output = {
      kind: 'text' as const,
      summary: this.input.outputSummary,
      content: this.input.reply,
      ...(
        this.input.outputData === undefined
          ? {}
          : { data: this.input.outputData }
      ),
    };
    return {
      status: 'completed',
      completedAt: this.input.completedAt,
      output,
    };
  }

  outputCreatedTrace(): PromptRunTraceIntent {
    return {
      runId: this.input.runId,
      runKind: 'sub_agent',
      type: 'output_created',
      status: 'success',
      summary: this.input.traceSummary,
    };
  }

  textResponseImpact(): PromptRunTextResponseImpact {
    return {
      subAgentPatch: this.subAgentPatch(),
      outputCreatedTrace: this.outputCreatedTrace(),
    };
  }
}
