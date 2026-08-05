import {
  cloneEnvelope,
  type EffectiveHarnessExecutionEnvelope,
  type RuntimeModeProfileDerivationInput,
  RuntimeModePolicyCatalog,
} from '../domain/execution-mode/index.js';

export interface DeriveRuntimeExecutionProfile {
  conduct(input: RuntimeModeProfileDerivationInput): EffectiveHarnessExecutionEnvelope;
}

export class DeriveRuntimeExecutionProfileUseCase implements DeriveRuntimeExecutionProfile {
  constructor(
    private readonly catalog: RuntimeModePolicyCatalog = RuntimeModePolicyCatalog.standard(),
  ) {}

  conduct(input: RuntimeModeProfileDerivationInput): EffectiveHarnessExecutionEnvelope {
    return cloneEnvelope(this.catalog.derive(input));
  }
}
