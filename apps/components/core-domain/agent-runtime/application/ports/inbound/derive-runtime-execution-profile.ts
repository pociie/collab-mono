import type {
  EffectiveHarnessExecutionEnvelope,
  HarnessExecutionMode,
  RuntimeCapabilityId,
  RuntimeCapabilityRequest,
  RuntimeModeProfileDerivationInput,
  RuntimeWorkstreamCapability,
} from '../../../domain/execution-mode/index.js';

export type {
  HarnessExecutionMode,
  RuntimeCapabilityId,
  RuntimeCapabilityRequest,
  RuntimeWorkstreamCapability,
};

export type DeriveRuntimeExecutionProfileInput = RuntimeModeProfileDerivationInput;

export type DerivedRuntimeExecutionProfile = EffectiveHarnessExecutionEnvelope;

export interface DeriveRuntimeExecutionProfile {
  conduct(input: DeriveRuntimeExecutionProfileInput): DerivedRuntimeExecutionProfile;
}
