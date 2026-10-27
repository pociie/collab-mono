import type { Provider } from '@nestjs/common';
import {
  runtimeModeUseCases,
  type RuntimeModeUseCases,
} from '@collab/feature-agent-runtime/composition';
import {
  DERIVE_RUNTIME_EXECUTION_PROFILE,
  EVALUATE_RUNTIME_MODE_TRANSITION,
  NORMALIZE_RUNTIME_WORKSTREAM_CAPABILITY,
  SELECT_OPERATING_SHAPE,
  type DeriveRuntimeExecutionProfile,
  type EvaluateRuntimeModeTransition,
  type NormalizeRuntimeWorkstreamCapability,
  type SelectOperatingShape,
} from '../application/ports/inbound/chat-runtime-use-case-ports.js';
import { RUNTIME_MODE_USE_CASES_COMPOSITION } from './chat-gateway.tokens.js';

export const RUNTIME_MODE_SHADOW_PROVIDERS: Provider[] = [
  {
    provide: RUNTIME_MODE_USE_CASES_COMPOSITION,
    useFactory: (): RuntimeModeUseCases => runtimeModeUseCases(),
  },
  {
    provide: DERIVE_RUNTIME_EXECUTION_PROFILE,
    inject: [RUNTIME_MODE_USE_CASES_COMPOSITION],
    useFactory: (useCases: RuntimeModeUseCases): DeriveRuntimeExecutionProfile =>
      useCases.deriveRuntimeExecutionProfile,
  },
  {
    provide: EVALUATE_RUNTIME_MODE_TRANSITION,
    inject: [RUNTIME_MODE_USE_CASES_COMPOSITION],
    useFactory: (useCases: RuntimeModeUseCases): EvaluateRuntimeModeTransition =>
      useCases.evaluateRuntimeModeTransition,
  },
  {
    provide: NORMALIZE_RUNTIME_WORKSTREAM_CAPABILITY,
    inject: [RUNTIME_MODE_USE_CASES_COMPOSITION],
    useFactory: (useCases: RuntimeModeUseCases): NormalizeRuntimeWorkstreamCapability =>
      useCases.normalizeRuntimeWorkstreamCapability,
  },
  {
    provide: SELECT_OPERATING_SHAPE,
    inject: [RUNTIME_MODE_USE_CASES_COMPOSITION],
    useFactory: (useCases: RuntimeModeUseCases): SelectOperatingShape =>
      useCases.selectOperatingShape,
  },
];
