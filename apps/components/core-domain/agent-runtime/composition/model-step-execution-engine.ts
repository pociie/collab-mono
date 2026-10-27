import type { BoundedModelStepExecutionEngine } from '../application/ports/outbound/bounded-model-step-execution-engine.js';
import { MastraBoundedModelStepExecutionEngine } from '../adapters/outbound/model-execution/mastra-bounded-model-step-execution-engine.js';
import { NativeBoundedModelStepExecutionEngine } from '../adapters/outbound/model-execution/native-bounded-model-step-execution-engine.js';

export type ModelStepExecutionMechanism = 'mastra' | 'native';

export function configuredModelStepExecutionEngine(
  configured = process.env.COLLAB_MODEL_STEP_ENGINE ?? 'mastra',
): BoundedModelStepExecutionEngine {
  if (configured === 'mastra') return new MastraBoundedModelStepExecutionEngine();
  if (configured === 'native') return new NativeBoundedModelStepExecutionEngine();
  throw new Error(
    `COLLAB_MODEL_STEP_ENGINE must be "mastra" or "native"; received ${JSON.stringify(configured)}`,
  );
}
