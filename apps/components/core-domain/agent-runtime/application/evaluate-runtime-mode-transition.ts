import {
  type RuntimeModeTransitionDecisionSnapshot,
  type RuntimeModeTransitionInput,
  RuntimeModeTransitionPolicy,
} from '../domain/execution-mode/index.js';

export interface EvaluateRuntimeModeTransition {
  conduct(input: RuntimeModeTransitionInput): RuntimeModeTransitionDecisionSnapshot;
}

export class EvaluateRuntimeModeTransitionUseCase implements EvaluateRuntimeModeTransition {
  constructor(
    private readonly policy: RuntimeModeTransitionPolicy = new RuntimeModeTransitionPolicy(),
  ) {}

  conduct(input: RuntimeModeTransitionInput): RuntimeModeTransitionDecisionSnapshot {
    return this.policy.evaluate(input);
  }
}
