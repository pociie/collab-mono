import type { BoundedModelStepExecutionEngine } from '../../../application/ports/outbound/bounded-model-step-execution-engine.js';

export class NativeBoundedModelStepExecutionEngine implements BoundedModelStepExecutionEngine {
  readonly mechanism = 'native' as const;

  execute<T>(input: { readonly delegate: () => Promise<T> }): Promise<T> {
    return input.delegate();
  }
}
