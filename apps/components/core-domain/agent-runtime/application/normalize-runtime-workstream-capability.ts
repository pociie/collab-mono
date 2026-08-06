import { normalizeRuntimeWorkstreamCapability } from '../domain/execution-mode/index.js';
import type {
  NormalizedRuntimeWorkstreamCapability,
  NormalizeRuntimeWorkstreamCapability,
  NormalizeRuntimeWorkstreamCapabilityInput,
} from './ports/inbound/normalize-runtime-workstream-capability.js';

export class NormalizeRuntimeWorkstreamCapabilityUseCase implements NormalizeRuntimeWorkstreamCapability {
  conduct(input: NormalizeRuntimeWorkstreamCapabilityInput): NormalizedRuntimeWorkstreamCapability {
    return normalizeRuntimeWorkstreamCapability(input.value, 'legacy_capability_field');
  }
}
