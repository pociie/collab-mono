import {
  RuntimeTextResponseCompletion,
} from '../runtime-text/runtime-text-response-completion.js';
import type {
  RuntimeTextCompletionInput,
} from '../runtime-text/runtime-text-response-completion.js';
import type {
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  RuntimeTextResponseGenerationInput,
} from './runtime-text-execution-context.js';

export interface RuntimeTextCompleter {
  complete(input: RuntimeTextCompletionInput): SubAgentRun;
}

export interface RuntimeTextResponseGenerationContext {
  readonly completion: RuntimeTextCompleter;
}

export const createRuntimeTextResponseGenerationContext = (
  input: RuntimeTextResponseGenerationInput,
): RuntimeTextResponseGenerationContext => ({
  completion: RuntimeTextResponseCompletion.from({
    client: input.client,
    runs: input.runs,
  }),
});
