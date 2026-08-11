import { RuntimeInitialModeAssessmentPolicy } from '../domain/execution-mode/index.js';
import type {
  AssessInitialRuntimeMode,
  AssessInitialRuntimeModeInput,
  AssessedInitialRuntimeMode,
} from './ports/inbound/assess-initial-runtime-mode.js';

export class AssessInitialRuntimeModeUseCase implements AssessInitialRuntimeMode {
  constructor(
    private readonly policy: RuntimeInitialModeAssessmentPolicy = new RuntimeInitialModeAssessmentPolicy(),
  ) {}

  conduct(input: AssessInitialRuntimeModeInput): AssessedInitialRuntimeMode {
    return this.policy.assess(input);
  }
}
