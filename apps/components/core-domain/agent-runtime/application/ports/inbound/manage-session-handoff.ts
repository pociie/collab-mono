import type {
  AcceptSessionHandoffInput,
  CheckpointSessionHandoffInput,
  OfferSessionHandoffInput,
  RejectSessionHandoffInput,
  SessionHandoffAggregateSnapshot,
  SessionHandoffResumeReadinessInput,
  SessionHandoffResumeReadinessSnapshot,
  TransferSessionHandoffInput,
} from '../../../domain/session-handoff/index.js';

export type SealSessionHandoffInput = CheckpointSessionHandoffInput;

export type OfferManagedSessionHandoffInput = OfferSessionHandoffInput & {
  readonly handoffId: string;
};

export type AcceptManagedSessionHandoffInput = AcceptSessionHandoffInput & {
  readonly handoffId: string;
};

export type RejectManagedSessionHandoffInput = RejectSessionHandoffInput & {
  readonly handoffId: string;
};

export type TransferManagedSessionHandoffInput = TransferSessionHandoffInput & {
  readonly handoffId: string;
};

export type EvaluateSessionHandoffResumeReadinessInput = SessionHandoffResumeReadinessInput & {
  readonly handoffId: string;
};

export interface RecordSessionHandoffResumedInput {
  readonly handoffId: string;
  readonly readiness: SessionHandoffResumeReadinessInput;
  readonly resumeReceiptRef: string;
  readonly recordedAt: string;
}

export interface ManageSessionHandoff {
  seal(input: SealSessionHandoffInput): Promise<SessionHandoffAggregateSnapshot>;
  offer(input: OfferManagedSessionHandoffInput): Promise<SessionHandoffAggregateSnapshot>;
  accept(input: AcceptManagedSessionHandoffInput): Promise<SessionHandoffAggregateSnapshot>;
  reject(input: RejectManagedSessionHandoffInput): Promise<SessionHandoffAggregateSnapshot>;
  transfer(input: TransferManagedSessionHandoffInput): Promise<SessionHandoffAggregateSnapshot>;
  evaluateResumeReadiness(
    input: EvaluateSessionHandoffResumeReadinessInput,
  ): Promise<SessionHandoffResumeReadinessSnapshot>;
  recordResumed(input: RecordSessionHandoffResumedInput): Promise<SessionHandoffAggregateSnapshot>;
}
