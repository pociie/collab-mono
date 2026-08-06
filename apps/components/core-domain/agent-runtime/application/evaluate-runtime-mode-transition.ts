import { RuntimeModeTransitionPolicy } from '../domain/execution-mode/index.js';
import type {
  EvaluatedRuntimeModeTransition,
  EvaluateRuntimeModeTransition,
  EvaluateRuntimeModeTransitionInput,
} from './ports/inbound/evaluate-runtime-mode-transition.js';

export class EvaluateRuntimeModeTransitionUseCase implements EvaluateRuntimeModeTransition {
  constructor(
    private readonly policy: RuntimeModeTransitionPolicy = new RuntimeModeTransitionPolicy(),
  ) {}

  conduct(input: EvaluateRuntimeModeTransitionInput): EvaluatedRuntimeModeTransition {
    return this.policy.evaluate(input);
  }
}
