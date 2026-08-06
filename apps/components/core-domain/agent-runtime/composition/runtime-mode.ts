import { DeriveRuntimeExecutionProfileUseCase } from '../application/derive-runtime-execution-profile.js';
import { EvaluateRuntimeModeTransitionUseCase } from '../application/evaluate-runtime-mode-transition.js';
import { NormalizeRuntimeWorkstreamCapabilityUseCase } from '../application/normalize-runtime-workstream-capability.js';
import { PrepareRuntimeModeModelExecutionUseCase } from '../application/prepare-runtime-mode-model-execution.js';
import type {
  DeriveRuntimeExecutionProfile,
  DeriveRuntimeExecutionProfileInput,
} from '../application/ports/inbound/derive-runtime-execution-profile.js';
import type {
  EvaluateRuntimeModeTransition,
  EvaluateRuntimeModeTransitionInput,
} from '../application/ports/inbound/evaluate-runtime-mode-transition.js';
import type {
  NormalizeRuntimeWorkstreamCapability,
  NormalizeRuntimeWorkstreamCapabilityInput,
} from '../application/ports/inbound/normalize-runtime-workstream-capability.js';
import type {
  PrepareRuntimeModeModelExecution,
  PrepareRuntimeModeModelExecutionInput,
} from '../application/ports/inbound/prepare-runtime-mode-model-execution.js';

export interface RuntimeModeUseCases {
  readonly deriveRuntimeExecutionProfile: DeriveRuntimeExecutionProfile;
  readonly prepareRuntimeModeModelExecution: PrepareRuntimeModeModelExecution;
  readonly evaluateRuntimeModeTransition: EvaluateRuntimeModeTransition;
  readonly normalizeRuntimeWorkstreamCapability: NormalizeRuntimeWorkstreamCapability;
}

export function runtimeModeUseCases(): RuntimeModeUseCases {
  const deriveRuntimeExecutionProfile = new DeriveRuntimeExecutionProfileUseCase();
  const evaluateRuntimeModeTransition = new EvaluateRuntimeModeTransitionUseCase();
  const normalizeRuntimeWorkstreamCapability = new NormalizeRuntimeWorkstreamCapabilityUseCase();
  const prepareRuntimeModeModelExecution = new PrepareRuntimeModeModelExecutionUseCase();

  return Object.freeze({
    deriveRuntimeExecutionProfile: Object.freeze({
      conduct: (input: DeriveRuntimeExecutionProfileInput) =>
        deriveRuntimeExecutionProfile.conduct(input),
    }),
    prepareRuntimeModeModelExecution: Object.freeze({
      conduct: (input: PrepareRuntimeModeModelExecutionInput) =>
        prepareRuntimeModeModelExecution.conduct(input),
    }),
    evaluateRuntimeModeTransition: Object.freeze({
      conduct: (input: EvaluateRuntimeModeTransitionInput) =>
        evaluateRuntimeModeTransition.conduct(input),
    }),
    normalizeRuntimeWorkstreamCapability: Object.freeze({
      conduct: (input: NormalizeRuntimeWorkstreamCapabilityInput) =>
        normalizeRuntimeWorkstreamCapability.conduct(input),
    }),
  });
}
