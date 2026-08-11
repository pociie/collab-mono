import { ExecutionModeTransitionReadinessPolicy } from '../domain/execution-routing/index.js';
import type {
  EvaluatedExecutionModeTransitionReadiness,
  EvaluateExecutionModeTransitionReadiness,
  EvaluateExecutionModeTransitionReadinessInput,
} from './ports/inbound/evaluate-execution-mode-transition-readiness.js';

type TransitionReadinessPolicy = Pick<ExecutionModeTransitionReadinessPolicy, 'evaluate'>;

export class EvaluateExecutionModeTransitionReadinessUseCase implements EvaluateExecutionModeTransitionReadiness {
  constructor(
    private readonly policy: TransitionReadinessPolicy = new ExecutionModeTransitionReadinessPolicy(),
  ) {}

  conduct(
    input: EvaluateExecutionModeTransitionReadinessInput,
  ): EvaluatedExecutionModeTransitionReadiness {
    return this.policy.evaluate(input);
  }
}
