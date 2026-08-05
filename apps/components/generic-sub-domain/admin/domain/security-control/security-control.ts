export const STORAGE_MANAGE_PERMISSION = 'storage:manage' as const;

export type SystemPermission = typeof STORAGE_MANAGE_PERMISSION;

export type BootstrapPhase = 'uninitialized' | 'configuring' | 'ready' | 'storage-error';

export interface BootstrapControlState {
  readonly state: BootstrapPhase;
  readonly revision: number;
  readonly updatedAt: string;
  readonly resumable?: boolean;
  readonly retryable?: boolean;
}

export interface SetupSession {
  readonly setupSessionId: string;
  readonly issuedAt: string;
  readonly expiresAt: string;
  readonly revokedAt?: string;
}

export interface NormalSession {
  readonly sessionId: string;
  readonly principalId: string;
  readonly issuedAt: string;
  readonly expiresAt: string;
  readonly revokedAt?: string;
  readonly rotatedFromSessionId?: string;
}

export interface RecoveryCredential {
  readonly recoveryId: string;
  readonly principalId: string;
  readonly issuedAt: string;
  readonly redeemedAt?: string;
  readonly revokedAt?: string;
}

export interface PermissionGrant {
  readonly principalId: string;
  readonly permission: SystemPermission;
  readonly grantedAt: string;
  readonly grantedBy: string;
  readonly revision: number;
}

export type BootstrapOperationState = 'prepared' | 'committed' | 'failed';

export type BootstrapOperationStep = 'team-storage' | 'workspace-storage' | 'first-directory';

export type BootstrapOperationFailureStep = BootstrapOperationStep | 'local-commit';

export type BootstrapOperationStepState = 'pending' | 'succeeded' | 'failed';

export type BootstrapOperationFailureCode =
  | 'unavailable'
  | 'conflict'
  | 'read-only'
  | 'invalid-schema'
  | 'cleanup-required'
  | 'internal';

export interface BootstrapOperationStepResult {
  readonly state: BootstrapOperationStepState;
  readonly receiptId?: string;
}

export interface BootstrapOperation {
  readonly operationId: string;
  readonly setupSessionId: string;
  readonly idempotencyKeyDigest: string;
  readonly requestFingerprint: string;
  readonly state: BootstrapOperationState;
  readonly revision: number;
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
  readonly teamStorage: BootstrapOperationStepResult;
  readonly workspaceStorage: BootstrapOperationStepResult;
  readonly firstDirectory: BootstrapOperationStepResult;
  readonly failureStep?: BootstrapOperationFailureStep;
  readonly failureCode?: BootstrapOperationFailureCode;
  readonly retryable?: boolean;
  readonly reconciliationRequired: boolean;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly committedAt?: string;
}

export type SecurityAuditEventType =
  | 'bootstrap-token-configured'
  | 'bootstrap-claimed'
  | 'bootstrap-state-changed'
  | 'bootstrap-operation-prepared'
  | 'bootstrap-operation-step-changed'
  | 'bootstrap-operation-failed'
  | 'bootstrap-operation-resumed'
  | 'bootstrap-operation-committed'
  | 'setup-session-revoked'
  | 'session-issued'
  | 'session-rotated'
  | 'session-revoked'
  | 'permission-granted'
  | 'permission-revoked'
  | 'storage-configuration-saved'
  | 'storage-secret-stored'
  | 'storage-secret-replaced'
  | 'storage-binding-saved'
  | 'recovery-issued'
  | 'invitation-issued'
  | 'invitation-rotated'
  | 'invitation-revoked'
  | 'invitation-claimed'
  | 'invitation-redeemed'
  | 'invitation-verification-failed'
  | 'invitation-stuck-redemption-detected';

export interface SecurityAuditEvent {
  readonly eventId: string;
  readonly type: SecurityAuditEventType;
  readonly actorId?: string;
  readonly subjectId?: string;
  readonly occurredAt: string;
}

export interface SecretReference {
  readonly secretId: string;
}

export interface SecretMetadata extends SecretReference {
  readonly purpose: string;
  readonly keyVersion: number;
  readonly revision: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export type StorageProvider = 'notion' | 'obsidian';

export type StorageResourceKind = 'notion-parent' | 'notion-database' | 'obsidian-vault';

export interface RedactedStorageConfiguration {
  readonly provider: StorageProvider;
  readonly endpointOrigin?: string;
  readonly resourceKind?: StorageResourceKind;
  readonly resourceId?: string;
  readonly secretReference: SecretReference;
  readonly revision: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export type BootstrapStorageBindingResource =
  | 'teams'
  | 'users'
  | 'memberships'
  | 'projects'
  | 'work-areas';

export interface BootstrapStorageBinding {
  readonly operationId: string;
  readonly configurationRevision: number;
  readonly provider: StorageProvider;
  readonly parentId: string;
  readonly resource: BootstrapStorageBindingResource;
  readonly containerId: string;
  readonly collectionId: string;
  readonly schemaContractVersion: string;
  readonly createdAt: string;
}
