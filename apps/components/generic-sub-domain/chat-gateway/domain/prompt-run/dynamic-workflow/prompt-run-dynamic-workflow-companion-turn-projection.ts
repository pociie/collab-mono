import type {
  PromptRunDynamicWorkflowCompanionTurnProjectionSnapshot,
  PromptRunDynamicWorkflowCompanionTurnRun,
} from './prompt-run-dynamic-workflow-companion-types.js';
import {
  PromptRunDynamicWorkflowContextReference,
} from '../context/prompt-run-dynamic-workflow-context-reference.js';

function outputDataValue<TValue>(
  data: unknown,
  key: string,
  guard: (value: unknown) => value is TValue,
): TValue | undefined {
  if (!data || typeof data !== 'object' || !(key in data)) return undefined;
  const value = (data as Record<string, unknown>)[key];
  return guard(value) ? value : undefined;
}

export class PromptRunDynamicWorkflowCompanionTurnProjection<
  TExpectedOutput extends string = string,
  TDynamicAgent = unknown,
> {
  private constructor(private readonly run: PromptRunDynamicWorkflowCompanionTurnRun) {}

  static from<TExpectedOutput extends string = string, TDynamicAgent = unknown>(
    run: PromptRunDynamicWorkflowCompanionTurnRun,
  ): PromptRunDynamicWorkflowCompanionTurnProjection<TExpectedOutput, TDynamicAgent> {
    return new PromptRunDynamicWorkflowCompanionTurnProjection<TExpectedOutput, TDynamicAgent>(run);
  }

  snapshot(): PromptRunDynamicWorkflowCompanionTurnProjectionSnapshot<TExpectedOutput, TDynamicAgent> {
    const expectedOutput = this.expectedOutput();
    const dynamicAgent = this.dynamicAgent();
    return {
      companion: {
        runId: this.run.id,
        label: this.run.label,
        purpose: this.run.purpose,
        instruction: this.run.instruction,
        expectedOutput,
        dynamicAgent,
      },
      context: this.run.contextRefs.map(ref => PromptRunDynamicWorkflowContextReference.from(ref).companionTurnContext()),
      model: this.run.model,
      outputData: {
        expectedOutput,
        dynamicAgent,
      },
    };
  }

  private expectedOutput(): TExpectedOutput | undefined {
    return outputDataValue(
      this.run.output?.data,
      'expectedOutput',
      (value): value is TExpectedOutput => typeof value === 'string',
    );
  }

  private dynamicAgent(): TDynamicAgent | undefined {
    return outputDataValue(
      this.run.output?.data,
      'dynamicAgent',
      (value): value is TDynamicAgent => Boolean(value) && typeof value === 'object',
    );
  }
}
