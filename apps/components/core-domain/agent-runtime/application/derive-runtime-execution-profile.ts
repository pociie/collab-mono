import { cloneEnvelope, RuntimeModePolicyCatalog } from '../domain/execution-mode/index.js';
import type {
  DerivedRuntimeExecutionProfile,
  DeriveRuntimeExecutionProfile,
  DeriveRuntimeExecutionProfileInput,
} from './ports/inbound/derive-runtime-execution-profile.js';

export class DeriveRuntimeExecutionProfileUseCase implements DeriveRuntimeExecutionProfile {
  constructor(
    private readonly catalog: RuntimeModePolicyCatalog = RuntimeModePolicyCatalog.standard(),
  ) {}

  conduct(input: DeriveRuntimeExecutionProfileInput): DerivedRuntimeExecutionProfile {
    return cloneEnvelope(this.catalog.derive(input));
  }
}
