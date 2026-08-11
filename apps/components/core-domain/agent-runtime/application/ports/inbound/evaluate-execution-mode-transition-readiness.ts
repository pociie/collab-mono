import type {
  ExecutionModeTransitionReadinessDecisionSnapshot,
  ExecutionModeTransitionReadinessInput,
} from '../../../domain/execution-routing/index.js';

export type EvaluateExecutionModeTransitionReadinessInput = ExecutionModeTransitionReadinessInput;

export type EvaluatedExecutionModeTransitionReadiness =
  ExecutionModeTransitionReadinessDecisionSnapshot;

export interface EvaluateExecutionModeTransitionReadiness {
  conduct(
    input: EvaluateExecutionModeTransitionReadinessInput,
  ): EvaluatedExecutionModeTransitionReadiness;
}
