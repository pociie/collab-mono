import type {
  RuntimeLedgerMutationIdentity,
  RuntimeLedgerOperationReceipt,
} from './runtime-ledger-session-port.js';

export type ManagedDocumentClassification = 'public' | 'internal' | 'restricted';
export type ManagedDocumentContentMode = 'inline_value_safe' | 'source_ref' | 'metadata_only';

export interface ManagedDocumentIdentity {
  readonly documentId: string;
  readonly role: string;
  readonly mediaType: string;
  readonly ownerBindingRef: string;
  readonly outputContractRef: string;
  readonly classification: ManagedDocumentClassification;
  readonly durability: 'canonical' | 'retention_scoped';
}

export interface DeclareManagedDocumentCommand extends RuntimeLedgerMutationIdentity {
  readonly document: ManagedDocumentIdentity;
  readonly occurredAt: string;
}

export interface AppendManagedDocumentRevisionCommand extends RuntimeLedgerMutationIdentity {
  readonly documentId: string;
  readonly revisionId: string;
  readonly expectedDocumentOrdinal: number;
  readonly contentMode: ManagedDocumentContentMode;
  readonly contentDigest: string;
  readonly payloadRef?: string;
  readonly safePayload?: Uint8Array;
  readonly payloadEncoding?: string;
  readonly payloadEncryptionRef?: string;
  readonly retentionExpiresAt?: string;
  readonly sourceRef?: string;
  readonly evidenceRefs: readonly string[];
  readonly occurredAt: string;
}

export interface AddManagedDocumentLinkCommand extends RuntimeLedgerMutationIdentity {
  readonly documentId: string;
  readonly revisionId: string;
  readonly linkId: string;
  readonly relation:
    | 'input'
    | 'validation'
    | 'evidence'
    | 'supersession'
    | 'handoff'
    | 'delivery'
    | 'promotion';
  readonly targetKind: string;
  readonly targetRef: string;
  readonly occurredAt: string;
}

export interface ValidateManagedDocumentRevisionCommand extends RuntimeLedgerMutationIdentity {
  readonly documentId: string;
  readonly revisionId: string;
  readonly validationId: string;
  readonly validatorBindingRef: string;
  readonly validatorAssignmentRef?: string;
  readonly contractRef: string;
  readonly checkRefs: readonly string[];
  readonly findingsDigest: string;
  readonly outcome: 'passed' | 'failed';
  readonly occurredAt: string;
}

export interface DecideManagedDocumentRevisionCommand extends RuntimeLedgerMutationIdentity {
  readonly documentId: string;
  readonly revisionId: string;
  readonly acceptanceId: string;
  readonly authorityBindingRef: string;
  readonly rationaleDigest: string;
  readonly validationRefs: readonly string[];
  readonly outcome: 'accepted' | 'rejected';
  readonly occurredAt: string;
}

export interface SupersedeManagedDocumentRevisionCommand extends RuntimeLedgerMutationIdentity {
  readonly documentId: string;
  readonly revisionId: string;
  readonly supersededByRevisionId: string;
  readonly decisionRef: string;
  readonly occurredAt: string;
}

export interface RecordManagedDocumentPromotionCommand extends RuntimeLedgerMutationIdentity {
  readonly documentId: string;
  readonly revisionId: string;
  readonly promotionId: string;
  readonly targetPath: string;
  readonly expectedDigest: string;
  readonly integrationOwnerBindingRef: string;
  readonly commitPolicy: string;
  readonly occurredAt: string;
}

export interface ExpireManagedDocumentPayloadCommand extends RuntimeLedgerMutationIdentity {
  readonly documentId: string;
  readonly revisionId: string;
  readonly payloadRef: string;
  readonly expiryEventId: string;
  readonly decisionRef: string;
  readonly occurredAt: string;
}

export interface ManagedDocumentPort {
  declareDocument(command: DeclareManagedDocumentCommand): Promise<RuntimeLedgerOperationReceipt>;
  appendRevision(
    command: AppendManagedDocumentRevisionCommand,
  ): Promise<RuntimeLedgerOperationReceipt>;
  addLink(command: AddManagedDocumentLinkCommand): Promise<RuntimeLedgerOperationReceipt>;
  validateRevision(
    command: ValidateManagedDocumentRevisionCommand,
  ): Promise<RuntimeLedgerOperationReceipt>;
  decideRevision(
    command: DecideManagedDocumentRevisionCommand,
  ): Promise<RuntimeLedgerOperationReceipt>;
  supersedeRevision(
    command: SupersedeManagedDocumentRevisionCommand,
  ): Promise<RuntimeLedgerOperationReceipt>;
  recordPromotion(
    command: RecordManagedDocumentPromotionCommand,
  ): Promise<RuntimeLedgerOperationReceipt>;
  expirePayload(
    command: ExpireManagedDocumentPayloadCommand,
  ): Promise<RuntimeLedgerOperationReceipt>;
}
