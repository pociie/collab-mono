import type {
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  consumeUnifiedRuntimeTextStream,
} from './unified-runtime-text-stream.js';
import type {
  RuntimeTextResponseGenerationInput,
} from './runtime-text-execution-context.js';
import {
  RuntimeTextExecutionContext,
} from './runtime-text-execution-context.js';
import {
  PromptRunRuntimeDriverSelection,
  PromptRunTextStreamOutcome,
} from '../../../../domain/prompt-run/index.js';
import {
  createRuntimeTextResponseGenerationContext,
} from './runtime-text-response-generation-collaborators.js';

export type {
  RuntimeTextCompleter,
  RuntimeTextResponseGenerationContext,
} from './runtime-text-response-generation-collaborators.js';

export type {
  RuntimeTextResponseGenerationInput,
} from './runtime-text-execution-context.js';

export type RuntimeTextResponseGenerationResult =
  | { readonly ok: true; readonly reply: string; readonly subAgentRun: SubAgentRun }
  | { readonly ok: false; readonly reason: string; readonly detail: unknown };

export class RuntimeTextResponseGeneration {
  static from(): RuntimeTextResponseGeneration {
    return new RuntimeTextResponseGeneration();
  }

  async generate(input: RuntimeTextResponseGenerationInput): Promise<RuntimeTextResponseGenerationResult> {
    const context = createRuntimeTextResponseGenerationContext(input);
    const execution = RuntimeTextExecutionContext.from(input);
    const driverResolution = input.agentRuntimeDriverFactory.create(execution.driverRequest());
    const runtimeDriverSelection = PromptRunRuntimeDriverSelection.from(driverResolution);
    const runtimeDriver = runtimeDriverSelection.selectedDriver();
    if (!runtimeDriver) {
      const unavailable = runtimeDriverSelection.unavailableReason();
      return {
        ok: false,
        reason: unavailable?.reason ?? 'Runtime driver unavailable',
        detail: unavailable?.detail ?? driverResolution,
      };
    }

    const streamedReply = await consumeUnifiedRuntimeTextStream(execution.streamConsumptionInput(
      runtimeDriver.driver.stream(execution.driverExecutionInput(runtimeDriver.selection)),
    ));

    const streamOutcome = PromptRunTextStreamOutcome.from(streamedReply);
    let activeRun = streamOutcome.stream().subAgentRun;
    const reply = streamOutcome.stream().reply;
    if (streamOutcome.isCancelled()) {
      return { ok: true, reply, subAgentRun: activeRun };
    }

    activeRun = context.completion.complete(execution.completionInput(activeRun, reply));
    return { ok: true, reply, subAgentRun: activeRun };
  }
}

export async function generateRuntimeTextResponse(
  input: RuntimeTextResponseGenerationInput,
): Promise<RuntimeTextResponseGenerationResult> {
  return RuntimeTextResponseGeneration.from().generate(input);
}
