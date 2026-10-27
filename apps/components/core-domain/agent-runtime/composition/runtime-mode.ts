import { AssessInitialRuntimeModeUseCase } from '../application/assess-initial-runtime-mode.js';
import { DeriveRuntimeExecutionProfileUseCase } from '../application/derive-runtime-execution-profile.js';
import { EvaluateExecutionModeTransitionReadinessUseCase } from '../application/evaluate-execution-mode-transition-readiness.js';
import { EvaluateRuntimeModeTransitionUseCase } from '../application/evaluate-runtime-mode-transition.js';
import { NormalizeRuntimeWorkstreamCapabilityUseCase } from '../application/normalize-runtime-workstream-capability.js';
import { ResolveInitialExecutionEnvelopeUseCase } from '../application/resolve-initial-execution-envelope.js';
import { SelectOperatingShapeUseCase } from '../application/select-operating-shape.js';
import { ExecuteBoundedModelLoopUseCase } from '../application/use-cases/execute-bounded-model-loop-use-case.js';
import type {
  AssessInitialRuntimeMode,
  AssessInitialRuntimeModeInput,
} from '../application/ports/inbound/assess-initial-runtime-mode.js';
import type {
  DeriveRuntimeExecutionProfile,
  DeriveRuntimeExecutionProfileInput,
} from '../application/ports/inbound/derive-runtime-execution-profile.js';
import type {
  EvaluateExecutionModeTransitionReadiness,
  EvaluateExecutionModeTransitionReadinessInput,
} from '../application/ports/inbound/evaluate-execution-mode-transition-readiness.js';
import type {
  EvaluateRuntimeModeTransition,
  EvaluateRuntimeModeTransitionInput,
} from '../application/ports/inbound/evaluate-runtime-mode-transition.js';
import type {
  NormalizeRuntimeWorkstreamCapability,
  NormalizeRuntimeWorkstreamCapabilityInput,
} from '../application/ports/inbound/normalize-runtime-workstream-capability.js';
import type {
  ResolveInitialExecutionEnvelope,
  ResolveInitialExecutionEnvelopeInput,
} from '../application/ports/inbound/resolve-initial-execution-envelope.js';
import type {
  SelectOperatingShape,
  SelectOperatingShapeInput,
} from '../application/ports/inbound/select-operating-shape.js';
import type { ExecuteBoundedModelLoop } from '../application/ports/inbound/execute-bounded-model-loop.js';
import { configuredModelStepExecutionEngine } from './model-step-execution-engine.js';

export interface RuntimeModeUseCases {
  readonly assessInitialRuntimeMode: AssessInitialRuntimeMode;
  readonly deriveRuntimeExecutionProfile: DeriveRuntimeExecutionProfile;
  readonly evaluateExecutionModeTransitionReadiness: EvaluateExecutionModeTransitionReadiness;
  readonly evaluateRuntimeModeTransition: EvaluateRuntimeModeTransition;
  readonly normalizeRuntimeWorkstreamCapability: NormalizeRuntimeWorkstreamCapability;
  readonly resolveInitialExecutionEnvelope: ResolveInitialExecutionEnvelope;
  readonly selectOperatingShape: SelectOperatingShape;
  readonly executeBoundedModelLoop: ExecuteBoundedModelLoop;
}

export function runtimeModeUseCases(): RuntimeModeUseCases {
  const assessInitialRuntimeMode = new AssessInitialRuntimeModeUseCase();
  const deriveRuntimeExecutionProfile = new DeriveRuntimeExecutionProfileUseCase();
  const evaluateExecutionModeTransitionReadiness =
    new EvaluateExecutionModeTransitionReadinessUseCase();
  const evaluateRuntimeModeTransition = new EvaluateRuntimeModeTransitionUseCase();
  const normalizeRuntimeWorkstreamCapability = new NormalizeRuntimeWorkstreamCapabilityUseCase();
  const resolveInitialExecutionEnvelope = new ResolveInitialExecutionEnvelopeUseCase();
  const selectOperatingShape = new SelectOperatingShapeUseCase();
  const executeBoundedModelLoop = new ExecuteBoundedModelLoopUseCase(
    configuredModelStepExecutionEngine(),
  );

  return Object.freeze({
    assessInitialRuntimeMode: Object.freeze({
      conduct: (input: AssessInitialRuntimeModeInput) => assessInitialRuntimeMode.conduct(input),
    }),
    deriveRuntimeExecutionProfile: Object.freeze({
      conduct: (input: DeriveRuntimeExecutionProfileInput) =>
        deriveRuntimeExecutionProfile.conduct(input),
    }),
    evaluateExecutionModeTransitionReadiness: Object.freeze({
      conduct: (input: EvaluateExecutionModeTransitionReadinessInput) =>
        evaluateExecutionModeTransitionReadiness.conduct(input),
    }),
    evaluateRuntimeModeTransition: Object.freeze({
      conduct: (input: EvaluateRuntimeModeTransitionInput) =>
        evaluateRuntimeModeTransition.conduct(input),
    }),
    normalizeRuntimeWorkstreamCapability: Object.freeze({
      conduct: (input: NormalizeRuntimeWorkstreamCapabilityInput) =>
        normalizeRuntimeWorkstreamCapability.conduct(input),
    }),
    resolveInitialExecutionEnvelope: Object.freeze({
      conduct: (input: ResolveInitialExecutionEnvelopeInput) =>
        resolveInitialExecutionEnvelope.conduct(input),
    }),
    selectOperatingShape: Object.freeze({
      conduct: (input: SelectOperatingShapeInput) => selectOperatingShape.conduct(input),
    }),
    executeBoundedModelLoop: Object.freeze({
      conduct: executeBoundedModelLoop.conduct.bind(executeBoundedModelLoop),
    }),
  });
}
