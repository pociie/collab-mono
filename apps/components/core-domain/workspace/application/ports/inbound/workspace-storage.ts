export type WorkspaceStorageAdapterKind = 'obsidian' | 'notion';

export type WorkspaceStorageProvisionPhase = 'inspect' | 'write-sentinel' | 'reconcile' | 'reload';

export type WorkspaceStorageProvisionFailureCode =
  | 'invalid-input'
  | 'unavailable'
  | 'conflict'
  | 'read-only'
  | 'invalid-schema'
  | 'cleanup-required'
  | 'internal';

export type WorkspaceStorageProvisionDiagnosticCode =
  | 'input-invalid'
  | 'duplicate-work-area'
  | 'endpoint-unreachable'
  | 'authentication-rejected'
  | 'write-verification-failed'
  | 'sentinel-cleanup-unproven'
  | 'resource-not-found'
  | 'resource-conflict'
  | 'schema-unknown'
  | 'schema-invalid'
  | 'provider-read-only'
  | 'projection-reload-failed'
  | 'obsidian-create-if-absent-unproven'
  | 'provider-result-mismatch'
  | 'success-evidence-invalid'
  | 'internal-error';

export type WorkspaceStorageProvisionDisposition = 'matched' | 'created' | 'reconciled';

export interface ProvisionWorkspaceStorageInput {
  readonly operationId: string;
  readonly configurationRevision: number;
  readonly provider: WorkspaceStorageAdapterKind;
  readonly teamId: string;
  readonly projectId: string;
  readonly workAreaIds: readonly string[];
  readonly expectedResourceRevision?: string;
  readonly credentialHandleId: string;
}

export interface WorkspaceStorageProvisionReceipt {
  readonly version: 1;
  readonly receiptId: string;
  readonly operationId: string;
  readonly configurationRevision: number;
  readonly provider: WorkspaceStorageAdapterKind;
  readonly resourceKind: 'notion-database' | 'obsidian-vault';
  readonly resourceFingerprint: string;
  readonly schemaRevision: string;
  readonly projectionRevision: string;
  readonly disposition: WorkspaceStorageProvisionDisposition;
}

export type WorkspaceStorageProvisionResult =
  | {
      readonly ok: true;
      readonly receipt: WorkspaceStorageProvisionReceipt;
      readonly diagnostics: readonly WorkspaceStorageProvisionDiagnosticCode[];
    }
  | {
      readonly ok: false;
      readonly phase: WorkspaceStorageProvisionPhase;
      readonly failureCode: WorkspaceStorageProvisionFailureCode;
      readonly retryable: boolean;
      readonly reconciliationRequired: boolean;
      readonly receiptId?: string;
      readonly diagnostics: readonly WorkspaceStorageProvisionDiagnosticCode[];
    };

export interface ProvisionWorkspaceStorage {
  conduct(input: ProvisionWorkspaceStorageInput): Promise<WorkspaceStorageProvisionResult>;
}

export interface WriteMissionDeployRecordInput {
  missionId: string;
  reportId: string;
  title: string;
  confirmedAt: string;
  metadata: {
    document?: { id: string; title: string };
    mission: {
      id: string;
      title: string;
      teamName: string;
      assigneeId?: string;
      collaboratorIds: string[];
      reviewerIds: string[];
    };
    goals: Array<{
      id: string;
      title: string;
      category: string;
      agentKind?: string | null;
      status?: string;
      progress?: number;
    }>;
  };
}

export type WorkspaceStorageDiagnosticSeverity = 'info' | 'warning' | 'error';

export interface WorkspaceStorageEndpointStatus {
  current?: WorkspaceStorageAdapterKind;
  available: WorkspaceStorageAdapterKind[];
  configured: Record<WorkspaceStorageAdapterKind, boolean>;
  revision?: string;
  lastSyncedAt?: string;
  itemCount?: number;
  refreshMs?: number;
  error?: string;
  details?: Record<string, unknown>;
}

export interface ConfigureWorkspaceStorageInput {
  adapter?: WorkspaceStorageAdapterKind;
  notionToken?: string;
  notionDocumentsDbId?: string;
  obsidianApiUrl?: string;
  obsidianApiKey?: string;
}

export interface TestWorkspaceStorageInput extends ConfigureWorkspaceStorageInput {
  adapter: WorkspaceStorageAdapterKind;
  areaIds?: string[];
}

export interface WorkspaceStorageTestDiagnostic {
  code: string;
  severity: WorkspaceStorageDiagnosticSeverity;
  message: string;
  target?: string;
}

export interface WorkspaceStorageTestResult {
  ok: boolean;
  adapter: WorkspaceStorageAdapterKind;
  itemCount?: number;
  discovered?: Record<string, string>;
  diagnostics: WorkspaceStorageTestDiagnostic[];
}

export interface ReloadWorkspaceStorageResult extends WorkspaceStorageEndpointStatus {
  manifestSync?: {
    synced: number;
    skipped: number;
    errors: number;
  };
}

export interface ReadWorkspaceStorageStatus {
  conduct(): WorkspaceStorageEndpointStatus;
}

export interface ConfigureWorkspaceStorage {
  conduct(input: ConfigureWorkspaceStorageInput): Promise<WorkspaceStorageEndpointStatus>;
}

export interface TestWorkspaceStorage {
  conduct(input: TestWorkspaceStorageInput): Promise<WorkspaceStorageTestResult>;
}

export interface SwitchWorkspaceStorage {
  conduct(adapter: WorkspaceStorageAdapterKind): Promise<WorkspaceStorageEndpointStatus>;
}

export interface ReloadWorkspaceStorage {
  conduct(): Promise<ReloadWorkspaceStorageResult>;
}
