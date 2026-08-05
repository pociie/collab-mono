import type { RuntimeWorkstreamNormalizationSnapshot } from '../../../domain/execution-mode/index.js';

export interface NormalizeRuntimeWorkstreamCapabilityInput {
  readonly value: unknown;
}

export type NormalizedRuntimeWorkstreamCapability = RuntimeWorkstreamNormalizationSnapshot;

export interface NormalizeRuntimeWorkstreamCapability {
  conduct(input: NormalizeRuntimeWorkstreamCapabilityInput): NormalizedRuntimeWorkstreamCapability;
}
