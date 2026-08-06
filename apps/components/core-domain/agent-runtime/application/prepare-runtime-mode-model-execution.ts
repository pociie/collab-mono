import { prepareRuntimeModeModelExecution } from '../domain/execution-mode/runtime-mode-model-preparation.js';
import type {
  PreparedRuntimeModeModelExecution,
  PrepareRuntimeModeModelExecution,
  PrepareRuntimeModeModelExecutionInput,
} from './ports/inbound/prepare-runtime-mode-model-execution.js';

export class PrepareRuntimeModeModelExecutionUseCase implements PrepareRuntimeModeModelExecution {
  constructor(
    private readonly prepare: typeof prepareRuntimeModeModelExecution = prepareRuntimeModeModelExecution,
  ) {}

  conduct(input: PrepareRuntimeModeModelExecutionInput): PreparedRuntimeModeModelExecution {
    return this.prepare(input);
  }
}
