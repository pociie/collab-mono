import type {
  RuntimeModeModelPreparationInput,
  RuntimeModeModelPreparationResult,
} from '../../../domain/execution-mode/runtime-mode-model-preparation.js';

export type PrepareRuntimeModeModelExecutionInput = RuntimeModeModelPreparationInput;

export type PreparedRuntimeModeModelExecution = RuntimeModeModelPreparationResult;

export interface PrepareRuntimeModeModelExecution {
  conduct(input: PrepareRuntimeModeModelExecutionInput): PreparedRuntimeModeModelExecution;
}
