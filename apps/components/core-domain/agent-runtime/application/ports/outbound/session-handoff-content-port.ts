import type {
  ManagedHandoffContentClassification,
  ManagedHandoffContentEvidence,
  ManagedHandoffContentKind,
  SessionHandoffSha256Digest,
} from '../../../domain/session-handoff/index.js';

export interface StoreSessionHandoffContentCommand {
  readonly kind: ManagedHandoffContentKind;
  readonly classification: ManagedHandoffContentClassification;
  readonly bytes: Uint8Array;
  readonly expectedDigest: SessionHandoffSha256Digest;
  readonly accessPolicyRef: string;
  readonly retentionPolicyRef: string;
  readonly capturedAt: string;
}

export type StoreSessionHandoffContentResult =
  | {
      readonly outcome: 'stored' | 'idempotent_replay';
      readonly evidence: ManagedHandoffContentEvidence & {
        readonly availability: 'captured';
        readonly contentRef: string;
        readonly contentDigest: SessionHandoffSha256Digest;
      };
    }
  | {
      readonly outcome: 'rejected' | 'failed';
      readonly failureCode: string;
    };

/**
 * Stores managed handoff payloads outside the append-only lifecycle stream.
 * The port accepts only material actually exposed by the source runtime.
 */
export interface SessionHandoffContentPort {
  store(command: StoreSessionHandoffContentCommand): Promise<StoreSessionHandoffContentResult>;
  readVerified(evidence: ManagedHandoffContentEvidence): Promise<Uint8Array | null>;
}
