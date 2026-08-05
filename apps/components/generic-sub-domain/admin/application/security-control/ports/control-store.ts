import type {
  BootstrapControlState,
  BootstrapOperation,
  BootstrapOperationFailureCode,
  BootstrapOperationStep,
  BootstrapOperationStepState,
  BootstrapPhase,
  BootstrapStorageBinding,
  NormalSession,
  PermissionGrant,
  RedactedStorageConfiguration,
  RecoveryCredential,
  SecurityAuditEvent,
  SecretReference,
  SetupSession,
  StorageProvider,
  StorageResourceKind,
  SystemPermission,
} from '../../../domain/security-control/index.js';

export interface RegisterBootstrapTokenInput {
  readonly expectedRevision: number;
  readonly tokenDigest: string;
  readonly updatedAt: string;
  readonly audit: SecurityAuditEvent;
}

export interface ClaimBootstrapInput {
  readonly tokenDigest: string;
  readonly setupSession: SetupSession & { readonly tokenDigest: string };
  readonly claimedAt: string;
  readonly audit: SecurityAuditEvent;
}

export interface CompareAndSetBootstrapInput {
  readonly expectedRevision: number;
  readonly state: Exclude<BootstrapPhase, 'uninitialized'>;
  readonly updatedAt: string;
  readonly resumable?: boolean;
  readonly retryable?: boolean;
  readonly audit: SecurityAuditEvent;
}

export interface PersistedNormalSession extends NormalSession {
  readonly tokenDigest: string;
}

export interface PersistedRecoveryCredential extends RecoveryCredential {
  readonly tokenDigest: string;
}

export type TerminalSessionHandoffKind = 'bootstrap' | 'invitation';

export interface TerminalSessionHandoff {
  readonly kind: TerminalSessionHandoffKind;
  readonly lookupDigest: string;
  readonly subjectId: string;
  readonly principalId: string;
  readonly secretReference: SecretReference;
  readonly session: NormalSession;
  readonly recoveryId?: string;
  readonly createdAt: string;
  readonly expiresAt: string;
}

export interface PersistTerminalSessionHandoffInput {
  readonly kind: TerminalSessionHandoffKind;
  readonly lookupDigest: string;
  readonly subjectId: string;
  readonly principalId: string;
  readonly secretReference: SecretReference;
  readonly normalSession: PersistedNormalSession;
  readonly recoveryId?: string;
  readonly createdAt: string;
  readonly expiresAt: string;
  readonly audit: SecurityAuditEvent;
}

export interface GrantPermissionInput {
  readonly principalId: string;
  readonly permission: SystemPermission;
  readonly grantedAt: string;
  readonly grantedBy: string;
  readonly audit: SecurityAuditEvent;
}

export interface RevokePermissionInput {
  readonly principalId: string;
  readonly permission: SystemPermission;
  readonly revokedAt: string;
  readonly revokedBy: string;
  readonly audit: SecurityAuditEvent;
}

export interface CompareAndSetStorageConfigurationInput {
  readonly expectedRevision: number;
  readonly provider: StorageProvider;
  readonly endpointOrigin?: string;
  readonly resourceKind?: StorageResourceKind;
  readonly resourceId?: string;
  readonly secretReference: SecretReference;
  readonly updatedAt: string;
  readonly audit: SecurityAuditEvent;
}

export interface BootstrapOperationPreparation {
  readonly operationId: string;
  readonly idempotencyKeyDigest: string;
  readonly requestFingerprint: string;
  readonly principalId: string;
  readonly principalDisplayName: string;
  readonly teamId: string;
  readonly teamName: string;
  readonly teamHandle: string;
  readonly projectId: string;
  readonly projectName: string;
  readonly storageProvider: StorageProvider;
  readonly workAreaIds: readonly string[];
  readonly storageConfigurationRevision: number;
  readonly storageSecretId: string;
}

export interface PrepareBootstrapOperationInput {
  readonly operation: BootstrapOperationPreparation;
  readonly setupSessionTokenDigest: string;
  readonly preparedAt: string;
  readonly audit: SecurityAuditEvent;
}

export type PrepareBootstrapOperationResult =
  | { readonly outcome: 'created' | 'existing'; readonly operation: BootstrapOperation }
  | { readonly outcome: 'conflict' };

export interface CompareAndSetBootstrapOperationStepInput {
  readonly operationId: string;
  readonly expectedRevision: number;
  readonly step: BootstrapOperationStep;
  readonly state: Exclude<BootstrapOperationStepState, 'pending'>;
  readonly receiptId?: string;
  readonly failureCode?: BootstrapOperationFailureCode;
  readonly retryable?: boolean;
  readonly reconciliationRequired?: boolean;
  readonly updatedAt: string;
  readonly audit: SecurityAuditEvent;
}

export interface ResumeBootstrapOperationInput {
  readonly operationId: string;
  readonly expectedRevision: number;
  readonly resumedAt: string;
  readonly audit: SecurityAuditEvent;
}

export interface CommitBootstrapOperationInput {
  readonly operationId: string;
  readonly expectedRevision: number;
  readonly setupSessionTokenDigest: string;
  readonly normalSession: PersistedNormalSession;
  readonly recoveryCredential: PersistedRecoveryCredential;
  readonly handoffSecretReference: SecretReference;
  readonly handoffLookupDigest: string;
  readonly committedAt: string;
  readonly audits: {
    readonly operation: SecurityAuditEvent;
    readonly bootstrap: SecurityAuditEvent;
    readonly permission: SecurityAuditEvent;
    readonly setupSession: SecurityAuditEvent;
    readonly normalSession: SecurityAuditEvent;
    readonly recovery: SecurityAuditEvent;
  };
}

export interface PersistBootstrapStorageBindingInput {
  readonly binding: BootstrapStorageBinding;
  readonly audit: SecurityAuditEvent;
}

export type PersistBootstrapStorageBindingResult = 'created' | 'existing' | 'conflict';

export interface ControlTransaction {
  claimTeamMemberMutationLease(input: {
    readonly teamId: string;
    readonly holderId: string;
    readonly acquiredAt: string;
    readonly expiresAt: string;
  }): boolean;
  releaseTeamMemberMutationLease(teamId: string, holderId: string): boolean;

  readBootstrap(): BootstrapControlState;
  registerBootstrapToken(input: RegisterBootstrapTokenInput): BootstrapControlState | undefined;
  claimBootstrap(input: ClaimBootstrapInput): BootstrapControlState | undefined;
  compareAndSetBootstrap(input: CompareAndSetBootstrapInput): BootstrapControlState | undefined;

  findSetupSession(tokenDigest: string, at: string): SetupSession | undefined;
  revokeSetupSession(tokenDigest: string, revokedAt: string, audit: SecurityAuditEvent): boolean;

  insertNormalSession(session: PersistedNormalSession, audit: SecurityAuditEvent): void;
  findNormalSession(tokenDigest: string, at: string): NormalSession | undefined;
  revokeNormalSession(tokenDigest: string, revokedAt: string, audit: SecurityAuditEvent): boolean;
  revokeNormalSessionsForPrincipal(
    principalId: string,
    revokedAt: string,
    audit: SecurityAuditEvent,
  ): number;
  findRecoveryCredential(tokenDigest: string): RecoveryCredential | undefined;
  persistTerminalSessionHandoff(input: PersistTerminalSessionHandoffInput): boolean;
  readTerminalSessionHandoff(
    kind: TerminalSessionHandoffKind,
    lookupDigest: string,
    at: string,
  ): TerminalSessionHandoff | undefined;

  grantPermission(input: GrantPermissionInput): PermissionGrant;
  revokePermission(input: RevokePermissionInput): boolean;
  hasPermission(principalId: string, permission: SystemPermission): boolean;
  listPermissions(principalId: string): PermissionGrant[];

  readStorageConfiguration(): RedactedStorageConfiguration | undefined;
  compareAndSetStorageConfiguration(
    input: CompareAndSetStorageConfigurationInput,
  ): RedactedStorageConfiguration | undefined;
  persistBootstrapStorageBinding(
    input: PersistBootstrapStorageBindingInput,
  ): PersistBootstrapStorageBindingResult;
  listBootstrapStorageBindings(configurationRevision: number): BootstrapStorageBinding[];

  prepareBootstrapOperation(input: PrepareBootstrapOperationInput): PrepareBootstrapOperationResult;
  readCurrentBootstrapOperation(): BootstrapOperation | undefined;
  readBootstrapOperation(operationId: string): BootstrapOperation | undefined;
  findBootstrapOperationByIdempotencyKey(digest: string): BootstrapOperation | undefined;
  compareAndSetBootstrapOperationStep(
    input: CompareAndSetBootstrapOperationStepInput,
  ): BootstrapOperation | undefined;
  resumeBootstrapOperation(input: ResumeBootstrapOperationInput): BootstrapOperation | undefined;
  commitBootstrapOperation(input: CommitBootstrapOperationInput): BootstrapOperation | undefined;

  appendAudit(event: SecurityAuditEvent): void;
  listAuditEvents(): SecurityAuditEvent[];
}

export interface ControlStore {
  transaction<T>(operation: (transaction: ControlTransaction) => T): T;
  close(): void;
}
