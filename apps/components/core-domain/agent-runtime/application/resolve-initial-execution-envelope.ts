import { EffectiveExecutionEnvelopePolicy } from '../domain/execution-routing/index.js';
import type {
  ResolveInitialExecutionEnvelope,
  ResolveInitialExecutionEnvelopeInput,
  ResolvedInitialExecutionEnvelope,
} from './ports/inbound/resolve-initial-execution-envelope.js';

export class ResolveInitialExecutionEnvelopeUseCase implements ResolveInitialExecutionEnvelope {
  constructor(
    private readonly policy: EffectiveExecutionEnvelopePolicy = new EffectiveExecutionEnvelopePolicy(),
  ) {}

  conduct(input: ResolveInitialExecutionEnvelopeInput): ResolvedInitialExecutionEnvelope {
    return this.policy.resolve(input);
  }
}
