import type {
  ProvisionWorkspaceStorageInput,
  WorkspaceStorageAdapterKind,
  WorkspaceStorageProvisionDiagnosticCode,
  WorkspaceStorageProvisionDisposition,
  WorkspaceStorageProvisionFailureCode,
  WorkspaceStorageProvisionPhase,
} from '../inbound/workspace-storage.js';

export interface WorkspaceStorageProvisionSuccessEvidence {
  readonly provider: WorkspaceStorageAdapterKind;
  readonly resourceKind: 'notion-database' | 'obsidian-vault';
  readonly resourceFingerprint: string;
  readonly schemaRevision: string;
  readonly projectionRevision: string;
  readonly disposition: WorkspaceStorageProvisionDisposition;
}

export type WorkspaceStorageProvisioningOutcome =
  | {
      readonly ok: true;
      readonly provider: WorkspaceStorageAdapterKind;
      readonly evidence: WorkspaceStorageProvisionSuccessEvidence;
      readonly diagnostics: readonly WorkspaceStorageProvisionDiagnosticCode[];
    }
  | {
      readonly ok: false;
      readonly provider: WorkspaceStorageAdapterKind;
      readonly phase: WorkspaceStorageProvisionPhase;
      readonly failureCode: WorkspaceStorageProvisionFailureCode;
      readonly retryable: boolean;
      readonly reconciliationRequired: boolean;
      readonly receiptId?: string;
      readonly diagnostics: readonly WorkspaceStorageProvisionDiagnosticCode[];
    };

export interface WorkspaceStorageProvisioner {
  provision(input: ProvisionWorkspaceStorageInput): Promise<WorkspaceStorageProvisioningOutcome>;
}

export interface WorkspaceStorageReceiptDigester {
  digest(canonicalReceipt: string): Promise<string> | string;
}
