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
  readonly sourceRef?: string;
  readonly evidenceRefs: readonly string[];
  readonly occurredAt: string;
}

export interface ManagedDocumentDecisionCommand extends RuntimeLedgerMutationIdentity {
  readonly documentId: string;
  readonly revisionId: string;
  readonly decisionRef: string;
  readonly validationRefs: readonly string[];
  readonly occurredAt: string;
}

export interface ManagedDocumentPort {
  declareDocument(command: DeclareManagedDocumentCommand): Promise<RuntimeLedgerOperationReceipt>;
  appendRevision(
    command: AppendManagedDocumentRevisionCommand,
  ): Promise<RuntimeLedgerOperationReceipt>;
  validateRevision(
    command: ManagedDocumentDecisionCommand & { readonly outcome: 'passed' | 'failed' },
  ): Promise<RuntimeLedgerOperationReceipt>;
  decideRevision(
    command: ManagedDocumentDecisionCommand & { readonly outcome: 'accepted' | 'rejected' },
  ): Promise<RuntimeLedgerOperationReceipt>;
  supersedeRevision(
    command: ManagedDocumentDecisionCommand & { readonly supersededByRevisionId: string },
  ): Promise<RuntimeLedgerOperationReceipt>;
  recordPromotion(
    command: ManagedDocumentDecisionCommand & {
      readonly targetPath: string;
      readonly expectedDigest: string;
    },
  ): Promise<RuntimeLedgerOperationReceipt>;
}
