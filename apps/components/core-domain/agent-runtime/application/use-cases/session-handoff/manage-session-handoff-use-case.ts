import type {
  AcceptManagedSessionHandoffInput,
  EvaluateSessionHandoffResumeReadinessInput,
  ManageSessionHandoff,
  OfferManagedSessionHandoffInput,
  RecordSessionHandoffResumedInput,
  RejectManagedSessionHandoffInput,
  SealSessionHandoffInput,
  TransferManagedSessionHandoffInput,
} from '../../ports/inbound/manage-session-handoff.js';
import type { SessionHandoffCapsuleDigester } from '../../ports/outbound/session-handoff-capsule-digester.js';
import type { SessionHandoffRepository } from '../../ports/outbound/session-handoff-repository.js';
import {
  SessionHandoff,
  SessionHandoffInvariantError,
  SessionHandoffResumeReadinessPolicy,
  type SessionHandoffAggregateSnapshot,
} from '../../../domain/session-handoff/index.js';

export class SessionHandoffNotFoundError extends Error {
  constructor(handoffId: string) {
    super(`Session handoff not found: ${handoffId}`);
    this.name = 'SessionHandoffNotFoundError';
  }
}

export class ManageSessionHandoffUseCase implements ManageSessionHandoff {
  constructor(
    private readonly repository: SessionHandoffRepository,
    private readonly digester: SessionHandoffCapsuleDigester,
  ) {}

  async seal(input: SealSessionHandoffInput): Promise<SessionHandoffAggregateSnapshot> {
    const handoff = SessionHandoff.checkpoint(input);
    const capsuleDigest = await this.digester.digest(handoff.capsuleForSeal());
    const existing = await this.repository.findById(input.handoffId);
    if (existing) {
      if (existing.capsuleDigest === capsuleDigest) return existing;
      throw new SessionHandoffInvariantError(
        'handoff id is already bound to a different sealed capsule digest',
      );
    }
    handoff.seal(capsuleDigest);
    const snapshot = handoff.toSnapshot();
    await this.repository.save(snapshot, 0);
    return snapshot;
  }

  async offer(input: OfferManagedSessionHandoffInput): Promise<SessionHandoffAggregateSnapshot> {
    return this.mutate(input.handoffId, handoff => handoff.offer(input));
  }

  async accept(input: AcceptManagedSessionHandoffInput): Promise<SessionHandoffAggregateSnapshot> {
    return this.mutate(input.handoffId, handoff => handoff.accept(input));
  }

  async reject(input: RejectManagedSessionHandoffInput): Promise<SessionHandoffAggregateSnapshot> {
    return this.mutate(input.handoffId, handoff => handoff.reject(input));
  }

  async transfer(
    input: TransferManagedSessionHandoffInput,
  ): Promise<SessionHandoffAggregateSnapshot> {
    return this.mutate(input.handoffId, handoff => handoff.transfer(input));
  }

  async evaluateResumeReadiness(input: EvaluateSessionHandoffResumeReadinessInput) {
    const handoff = await this.loadVerified(input.handoffId);
    return SessionHandoffResumeReadinessPolicy.evaluate(handoff, input).toSnapshot();
  }

  async recordResumed(
    input: RecordSessionHandoffResumedInput,
  ): Promise<SessionHandoffAggregateSnapshot> {
    return this.mutate(input.handoffId, handoff => {
      const readiness = SessionHandoffResumeReadinessPolicy.evaluate(handoff, input.readiness);
      handoff.recordResumed(readiness, {
        resumeReceiptRef: input.resumeReceiptRef,
        recordedAt: input.recordedAt,
      });
    });
  }

  private async mutate(
    handoffId: string,
    transition: (handoff: SessionHandoff) => void,
  ): Promise<SessionHandoffAggregateSnapshot> {
    const handoff = await this.loadVerified(handoffId);
    const expectedVersion = handoff.toSnapshot().version;
    transition(handoff);
    const snapshot = handoff.toSnapshot();
    if (snapshot.version !== expectedVersion) {
      await this.repository.save(snapshot, expectedVersion);
    }
    return snapshot;
  }

  private async loadVerified(handoffId: string): Promise<SessionHandoff> {
    const snapshot = await this.repository.findById(handoffId);
    if (!snapshot) throw new SessionHandoffNotFoundError(handoffId);
    const handoff = SessionHandoff.rehydrate(snapshot);
    const observedDigest = await this.digester.digest(handoff.capsuleForSeal());
    if (!snapshot.capsuleDigest || observedDigest !== snapshot.capsuleDigest) {
      throw new SessionHandoffInvariantError('stored handoff capsule digest no longer verifies');
    }
    return handoff;
  }
}
