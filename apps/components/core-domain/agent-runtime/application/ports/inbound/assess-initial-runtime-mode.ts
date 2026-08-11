import type {
  RuntimeInitialModeAssessmentInput,
  RuntimeInitialModeAssessmentSnapshot,
} from '../../../domain/execution-mode/index.js';

export type AssessInitialRuntimeModeInput = RuntimeInitialModeAssessmentInput;

export type AssessedInitialRuntimeMode = RuntimeInitialModeAssessmentSnapshot;

export interface AssessInitialRuntimeMode {
  conduct(input: AssessInitialRuntimeModeInput): AssessedInitialRuntimeMode;
}
