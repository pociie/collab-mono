import type {
  EffectiveExecutionEnvelopePolicyInput,
  InitialExecutionEnvelopeResolution,
} from '../../../domain/execution-routing/index.js';

export type ResolveInitialExecutionEnvelopeInput = EffectiveExecutionEnvelopePolicyInput;

export type ResolvedInitialExecutionEnvelope = InitialExecutionEnvelopeResolution;

export interface ResolveInitialExecutionEnvelope {
  conduct(input: ResolveInitialExecutionEnvelopeInput): ResolvedInitialExecutionEnvelope;
}
