import type {
  PromptRunDynamicWorkflowContextRef,
  PromptRunDynamicWorkflowPrimaryRun,
  PromptRunDynamicWorkflowPrimaryRunSummary,
} from './prompt-run-dynamic-workflow-companion-types.js';

function primaryRunDataContent(primaryRun: PromptRunDynamicWorkflowPrimaryRun): string | undefined {
  if (!primaryRun.output?.data) return undefined;
  return JSON.stringify(primaryRun.output.data).slice(0, 8_000);
}

export class PromptRunDynamicWorkflowPrimaryOutput {
  private constructor(private readonly primaryRun: PromptRunDynamicWorkflowPrimaryRun) {}

  static from(primaryRun: PromptRunDynamicWorkflowPrimaryRun): PromptRunDynamicWorkflowPrimaryOutput {
    return new PromptRunDynamicWorkflowPrimaryOutput(primaryRun);
  }

  runtimeSummary(): PromptRunDynamicWorkflowPrimaryRunSummary {
    return {
      runId: this.primaryRun.id,
      label: this.primaryRun.label,
      instruction: this.primaryRun.instruction,
      outputSummary: this.primaryRun.output?.summary,
      outputContent: this.primaryRun.output?.content ?? primaryRunDataContent(this.primaryRun),
    };
  }

  contextRef(): PromptRunDynamicWorkflowContextRef | undefined {
    if (!this.primaryRun.output) return undefined;
    return {
      kind: 'sub_agent_run',
      runId: this.primaryRun.id,
      label: `${this.primaryRun.label} output`,
      excerpt: this.primaryRun.output.summary,
      instruction: this.primaryRun.instruction,
      outputContent: this.primaryRun.output.content ?? primaryRunDataContent(this.primaryRun),
    };
  }
}
