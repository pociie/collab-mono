import type {
  RuntimeModeTransitionDecisionSnapshot,
  RuntimeModeTransitionInput,
} from '../../../domain/execution-mode/index.js';

export type EvaluateRuntimeModeTransitionInput = RuntimeModeTransitionInput;

export type EvaluatedRuntimeModeTransition = RuntimeModeTransitionDecisionSnapshot;

export interface EvaluateRuntimeModeTransition {
  conduct(input: EvaluateRuntimeModeTransitionInput): EvaluatedRuntimeModeTransition;
}
