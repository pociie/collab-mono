import type {
  SessionHandoffAggregateSnapshot,
  SessionHandoffClaimSettlement,
  SessionHandoffObservedCheckpoint,
  SessionHandoffPendingAttempt,
  SessionHandoffRetryAttempt,
  SessionHandoffTargetBinding,
} from '../../../domain/session-handoff/index.js';
import type { HarnessExecutionMode } from '../../../domain/execution-mode/index.js';

export interface SessionHandoffLifecycleFact {
  readonly factRef: string;
  readonly state: string;
}

export interface SessionHandoffCanonicalRevalidation {
  readonly target: SessionHandoffTargetBinding;
  readonly observed: SessionHandoffObservedCheckpoint;
  readonly lifecycleFacts: readonly SessionHandoffLifecycleFact[];
  readonly activeClaimRefs: readonly string[];
  readonly unresolvedClaimRefs: readonly string[];
  readonly evidenceRefs: readonly string[];
  readonly receiptRefs: {
    readonly capsuleDigest: readonly string[];
    readonly freshness: readonly string[];
    readonly canonicalProjection: readonly string[];
    readonly targetRun: readonly string[];
  };
}

export interface SessionHandoffTargetRevalidationPort {
  revalidate(input: {
    readonly handoff: SessionHandoffAggregateSnapshot;
    readonly target: SessionHandoffTargetBinding;
    readonly evaluatedAt: string;
  }): Promise<SessionHandoffCanonicalRevalidation>;
}

export type SessionHandoffExternalLifecycleObservation =
  | {
      readonly status: 'observed';
      readonly system: string;
      readonly lifecycleFacts: readonly SessionHandoffLifecycleFact[];
      readonly evidenceRefs: readonly string[];
      readonly authorityEffect: 'none';
    }
  | {
      readonly status: 'unavailable';
      readonly system: string;
      readonly reason: string;
      readonly evidenceRefs: readonly string[];
      readonly authorityEffect: 'none';
    };

export interface SessionHandoffExternalLifecycleEvidencePort {
  observe(input: {
    readonly handoff: SessionHandoffAggregateSnapshot;
    readonly target: SessionHandoffTargetBinding;
  }): Promise<SessionHandoffExternalLifecycleObservation>;
}

export type SessionHandoffOwnershipSettlementResult =
  | {
      readonly outcome: 'settled' | 'idempotent_replay';
      readonly settlements: readonly SessionHandoffClaimSettlement[];
      readonly sourceReceiptRefs: readonly string[];
      readonly targetReceiptRefs: readonly string[];
    }
  | {
      readonly outcome: 'conflict' | 'outcome_unknown' | 'failed';
      readonly failureCode: string;
      readonly evidenceRefs: readonly string[];
    };

export interface SessionHandoffOwnershipSettlementPort {
  settle(input: {
    readonly handoff: SessionHandoffAggregateSnapshot;
    readonly target: SessionHandoffTargetBinding;
    readonly recordedAt: string;
  }): Promise<SessionHandoffOwnershipSettlementResult>;
}

export type SessionHandoffRetrySettlementResult =
  | {
      readonly outcome: 'settled' | 'idempotent_replay';
      readonly retryAttempts: readonly SessionHandoffRetryAttempt[];
      readonly reconciledUnknownOutcomeAttemptRefs: readonly string[];
      readonly receiptRefs: readonly string[];
    }
  | {
      readonly outcome: 'conflict' | 'outcome_unknown' | 'failed';
      readonly failureCode: string;
      readonly evidenceRefs: readonly string[];
    };

export interface SessionHandoffRetrySettlementPort {
  createNewSessionAttempts(input: {
    readonly handoffId: string;
    readonly target: SessionHandoffTargetBinding;
    readonly pendingAttempts: readonly SessionHandoffPendingAttempt[];
    readonly settledTaskRefs: readonly string[];
  }): Promise<SessionHandoffRetrySettlementResult>;
}

export interface SessionHandoffModeShadowObservation {
  readonly handoffId: string;
  readonly mode: HarnessExecutionMode;
  readonly status: 'matched' | 'mismatch' | 'unavailable';
  readonly evidenceRefs: readonly string[];
  readonly reportOnly: true;
  readonly currentExecutableSelectionEffect: 'none';
  readonly authorityEffect: 'none';
}

export interface SessionHandoffModeShadowEvidencePort {
  observe(observation: SessionHandoffModeShadowObservation): void;
}
