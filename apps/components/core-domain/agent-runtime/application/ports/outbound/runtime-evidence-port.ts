import type {
  RuntimeLedgerMutationIdentity,
  RuntimeLedgerOperationReceipt,
} from './runtime-ledger-session-port.js';

export interface RuntimeEvidenceMetadata {
  readonly evidenceId: string;
  readonly kind: string;
  readonly classification: 'public' | 'internal' | 'restricted';
  readonly contentDigest: string;
  readonly sourceRef?: string;
  readonly relatedRefs: readonly string[];
  readonly occurredAt: string;
}

export interface RuntimeEvidenceCoverage {
  readonly sessionId: string;
  readonly requirementRef: string;
  readonly acceptedEvidenceRefs: readonly string[];
  readonly complete: boolean;
}

export interface RuntimeEvidencePort {
  appendMetadata(
    command: RuntimeLedgerMutationIdentity & { readonly evidence: RuntimeEvidenceMetadata },
  ): Promise<RuntimeLedgerOperationReceipt>;
  addLink(
    command: RuntimeLedgerMutationIdentity & {
      readonly evidenceId: string;
      readonly linkId: string;
      readonly relation: 'requirement' | 'validation' | 'decision' | 'document' | 'event';
      readonly targetRef: string;
      readonly occurredAt: string;
    },
  ): Promise<RuntimeLedgerOperationReceipt>;
  verify(
    command: RuntimeLedgerMutationIdentity & {
      readonly evidenceId: string;
      readonly verificationRef: string;
      readonly validatorBindingRef: string;
      readonly contractRef: string;
      readonly checkRefs: readonly string[];
      readonly outcome: 'verified' | 'rejected';
      readonly occurredAt: string;
    },
  ): Promise<RuntimeLedgerOperationReceipt>;
  expirePayload(
    command: RuntimeLedgerMutationIdentity & {
      readonly evidenceId: string;
      readonly expiryEventId: string;
      readonly expiryDecisionRef: string;
      readonly occurredAt: string;
    },
  ): Promise<RuntimeLedgerOperationReceipt>;
  queryAcceptedCoverage(
    sessionId: string,
    requirementRef: string,
  ): Promise<RuntimeEvidenceCoverage>;
}
