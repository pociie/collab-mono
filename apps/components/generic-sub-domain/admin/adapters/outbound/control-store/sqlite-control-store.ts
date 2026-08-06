import type { DatabaseSync } from 'node:sqlite';
import type {
  BootstrapControlState,
  BootstrapOperation,
  BootstrapOperationStep,
  BootstrapStorageBinding,
  NormalSession,
  PermissionGrant,
  RedactedStorageConfiguration,
  SecurityAuditEvent,
  SetupSession,
  SystemPermission,
} from '../../../domain/security-control/index.js';
import type {
  ClaimBootstrapInput,
  CommitBootstrapOperationInput,
  CompareAndSetBootstrapOperationStepInput,
  CompareAndSetBootstrapInput,
  CompareAndSetStorageConfigurationInput,
  ControlStore,
  ControlTransaction,
  GrantPermissionInput,
  PersistedNormalSession,
  PersistTerminalSessionHandoffInput,
  PersistBootstrapStorageBindingInput,
  PersistBootstrapStorageBindingResult,
  PrepareBootstrapOperationInput,
  PrepareBootstrapOperationResult,
  RegisterBootstrapTokenInput,
  ResumeBootstrapOperationInput,
  RevokePermissionInput,
  TerminalSessionHandoff,
  TerminalSessionHandoffKind,
} from '../../../application/security-control/ports/control-store.js';
import { openControlDatabase } from './sqlite-control-database.js';

interface BootstrapRow {
  state: BootstrapControlState['state'];
  revision: number | bigint;
  resumable: number | bigint | null;
  retryable: number | bigint | null;
  updated_at: string;
}

interface SetupSessionRow {
  setup_session_id: string;
  issued_at: string;
  expires_at: string;
  revoked_at: string | null;
}

interface NormalSessionRow {
  session_id: string;
  principal_id: string;
  issued_at: string;
  expires_at: string;
  revoked_at: string | null;
  rotated_from_session_id: string | null;
}

interface RecoveryCredentialRow {
  recovery_id: string;
  principal_id: string;
  issued_at: string;
  redeemed_at: string | null;
  revoked_at: string | null;
}

interface TerminalSessionHandoffRow extends NormalSessionRow {
  kind: TerminalSessionHandoffKind;
  lookup_digest: string;
  subject_id: string;
  handoff_principal_id: string;
  secret_id: string;
  recovery_id: string | null;
  handoff_created_at: string;
  handoff_expires_at: string;
}

interface PermissionRow {
  principal_id: string;
  permission: SystemPermission;
  granted_at: string;
  granted_by: string;
  revision: number | bigint;
}

interface AuditRow {
  event_id: string;
  event_type: SecurityAuditEvent['type'];
  actor_id: string | null;
  subject_id: string | null;
  occurred_at: string;
}

interface StorageConfigurationRow {
  provider: RedactedStorageConfiguration['provider'];
  endpoint_origin: string | null;
  resource_kind: RedactedStorageConfiguration['resourceKind'] | null;
  resource_id: string | null;
  secret_id: string;
  revision: number | bigint;
  created_at: string;
  updated_at: string;
}

interface BootstrapOperationRow {
  operation_id: string;
  setup_session_id: string;
  idempotency_key_digest: string;
  request_fingerprint: string;
  state: BootstrapOperation['state'];
  revision: number | bigint;
  principal_id: string;
  principal_display_name: string;
  team_id: string;
  team_name: string;
  team_handle: string;
  project_id: string;
  project_name: string;
  storage_provider: BootstrapOperation['storageProvider'];
  work_area_ids_json: string;
  storage_configuration_revision: number | bigint;
  storage_secret_id: string;
  team_storage_state: BootstrapOperation['teamStorage']['state'];
  team_storage_receipt_id: string | null;
  workspace_storage_state: BootstrapOperation['workspaceStorage']['state'];
  workspace_storage_receipt_id: string | null;
  first_directory_state: BootstrapOperation['firstDirectory']['state'];
  first_directory_receipt_id: string | null;
  failure_step: BootstrapOperation['failureStep'] | null;
  failure_code: BootstrapOperation['failureCode'] | null;
  retryable: number | bigint | null;
  reconciliation_required: number | bigint;
  created_at: string;
  updated_at: string;
  committed_at: string | null;
}

interface BootstrapStorageBindingRow {
  operation_id: string;
  configuration_revision: number | bigint;
  provider: BootstrapStorageBinding['provider'];
  parent_id: string;
  resource: BootstrapStorageBinding['resource'];
  container_id: string;
  collection_id: string;
  schema_contract_version: string;
  created_at: string;
}

const BOOTSTRAP_OPERATION_COLUMNS = `
  operation_id, setup_session_id, idempotency_key_digest, request_fingerprint,
  state, revision, principal_id, principal_display_name, team_id, team_name,
  team_handle, project_id, project_name, storage_provider, work_area_ids_json,
  storage_configuration_revision,
  storage_secret_id, team_storage_state, team_storage_receipt_id,
  workspace_storage_state, workspace_storage_receipt_id, first_directory_state,
  first_directory_receipt_id, failure_step, failure_code, retryable,
  reconciliation_required, created_at, updated_at, committed_at
`;

export interface SqliteControlStoreOptions {
  readonly databasePath: string;
}

export class SqliteControlStore implements ControlStore {
  private readonly database: DatabaseSync;
  private closed = false;

  constructor(options: SqliteControlStoreOptions) {
    this.database = openControlDatabase(options.databasePath);
  }

  transaction<T>(operation: (transaction: ControlTransaction) => T): T {
    this.assertOpen();
    this.database.exec('BEGIN IMMEDIATE');
    try {
      const result = operation(new SqliteControlTransaction(this.database));
      if (result instanceof Promise) {
        throw new Error('Control-store transactions must be synchronous');
      }
      this.database.exec('COMMIT');
      return result;
    } catch (error) {
      this.database.exec('ROLLBACK');
      throw error;
    }
  }

  close(): void {
    if (this.closed) return;
    this.database.close();
    this.closed = true;
  }

  private assertOpen(): void {
    if (this.closed) {
      throw new Error('Admin control store is closed');
    }
  }
}

class SqliteControlTransaction implements ControlTransaction {
  constructor(private readonly database: DatabaseSync) {}

  claimTeamMemberMutationLease(input: {
    readonly teamId: string;
    readonly holderId: string;
    readonly acquiredAt: string;
    readonly expiresAt: string;
  }): boolean {
    if (
      !safeIdentifier(input.teamId) ||
      !safeIdentifier(input.holderId) ||
      !Number.isFinite(Date.parse(input.acquiredAt)) ||
      !Number.isFinite(Date.parse(input.expiresAt)) ||
      input.expiresAt <= input.acquiredAt
    ) {
      throw new Error('Refusing unsafe Team member mutation lease');
    }
    const result = this.database
      .prepare(
        `INSERT INTO team_member_mutation_lease
           (team_id, holder_id, acquired_at, expires_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(team_id) DO UPDATE SET
           holder_id = excluded.holder_id,
           acquired_at = excluded.acquired_at,
           expires_at = excluded.expires_at
         WHERE team_member_mutation_lease.expires_at <= excluded.acquired_at`,
      )
      .run(input.teamId, input.holderId, input.acquiredAt, input.expiresAt);
    return Number(result.changes) === 1;
  }

  releaseTeamMemberMutationLease(teamId: string, holderId: string): boolean {
    if (!safeIdentifier(teamId) || !safeIdentifier(holderId)) return false;
    const result = this.database
      .prepare(
        `DELETE FROM team_member_mutation_lease
         WHERE team_id = ? AND holder_id = ?`,
      )
      .run(teamId, holderId);
    return Number(result.changes) === 1;
  }

  readBootstrap(): BootstrapControlState {
    const row = this.database
      .prepare(
        `SELECT state, revision, resumable, retryable, updated_at
         FROM bootstrap_control WHERE singleton = 1`,
      )
      .get() as unknown as BootstrapRow | undefined;
    if (!row) throw new Error('Bootstrap control record is missing');
    return toBootstrap(row);
  }

  registerBootstrapToken(input: RegisterBootstrapTokenInput): BootstrapControlState | undefined {
    const result = this.database
      .prepare(
        `UPDATE bootstrap_control
         SET token_hash = ?, revision = revision + 1, updated_at = ?
         WHERE singleton = 1
           AND state = 'uninitialized'
           AND token_hash IS NULL
           AND revision = ?`,
      )
      .run(input.tokenDigest, input.updatedAt, input.expectedRevision);
    if (Number(result.changes) !== 1) return undefined;
    this.appendAudit(input.audit);
    return this.readBootstrap();
  }

  claimBootstrap(input: ClaimBootstrapInput): BootstrapControlState | undefined {
    const result = this.database
      .prepare(
        `UPDATE bootstrap_control
         SET state = 'configuring',
             revision = revision + 1,
             token_hash = NULL,
             resumable = 1,
             retryable = NULL,
             updated_at = ?
         WHERE singleton = 1
           AND state = 'uninitialized'
           AND token_hash = ?`,
      )
      .run(input.claimedAt, input.tokenDigest);
    if (Number(result.changes) !== 1) return undefined;

    this.database
      .prepare(
        `INSERT INTO setup_session
           (setup_session_id, token_hash, issued_at, expires_at, revoked_at)
         VALUES (?, ?, ?, ?, NULL)`,
      )
      .run(
        input.setupSession.setupSessionId,
        input.setupSession.tokenDigest,
        input.setupSession.issuedAt,
        input.setupSession.expiresAt,
      );
    this.appendAudit(input.audit);
    return this.readBootstrap();
  }

  compareAndSetBootstrap(input: CompareAndSetBootstrapInput): BootstrapControlState | undefined {
    if (input.state === 'ready') return undefined;
    const result = this.database
      .prepare(
        `UPDATE bootstrap_control
         SET state = ?,
             revision = revision + 1,
             resumable = ?,
             retryable = ?,
             updated_at = ?
         WHERE singleton = 1 AND revision = ? AND state != 'ready'`,
      )
      .run(
        input.state,
        optionalBoolean(input.resumable),
        optionalBoolean(input.retryable),
        input.updatedAt,
        input.expectedRevision,
      );
    if (Number(result.changes) !== 1) return undefined;
    this.appendAudit(input.audit);
    return this.readBootstrap();
  }

  findSetupSession(tokenDigest: string, at: string): SetupSession | undefined {
    const row = this.database
      .prepare(
        `SELECT setup_session_id, issued_at, expires_at, revoked_at
         FROM setup_session
         WHERE token_hash = ? AND revoked_at IS NULL AND expires_at > ?`,
      )
      .get(tokenDigest, at) as unknown as SetupSessionRow | undefined;
    return row ? toSetupSession(row) : undefined;
  }

  revokeSetupSession(tokenDigest: string, revokedAt: string, audit: SecurityAuditEvent): boolean {
    const result = this.database
      .prepare(
        `UPDATE setup_session SET revoked_at = ?
         WHERE token_hash = ? AND revoked_at IS NULL`,
      )
      .run(revokedAt, tokenDigest);
    if (Number(result.changes) !== 1) return false;
    this.appendAudit(audit);
    return true;
  }

  insertNormalSession(session: PersistedNormalSession, audit: SecurityAuditEvent): void {
    this.database
      .prepare(
        `INSERT INTO normal_session
           (session_id, token_hash, principal_id, issued_at, expires_at, revoked_at,
            rotated_from_session_id)
         VALUES (?, ?, ?, ?, ?, NULL, ?)`,
      )
      .run(
        session.sessionId,
        session.tokenDigest,
        session.principalId,
        session.issuedAt,
        session.expiresAt,
        session.rotatedFromSessionId ?? null,
      );
    this.appendAudit(audit);
  }

  findNormalSession(tokenDigest: string, at: string): NormalSession | undefined {
    const row = this.database
      .prepare(
        `SELECT session_id, principal_id, issued_at, expires_at, revoked_at,
                rotated_from_session_id
         FROM normal_session
         WHERE token_hash = ? AND revoked_at IS NULL AND expires_at > ?`,
      )
      .get(tokenDigest, at) as unknown as NormalSessionRow | undefined;
    return row ? toNormalSession(row) : undefined;
  }

  revokeNormalSession(tokenDigest: string, revokedAt: string, audit: SecurityAuditEvent): boolean {
    const result = this.database
      .prepare(
        `UPDATE normal_session SET revoked_at = ?
         WHERE token_hash = ? AND revoked_at IS NULL`,
      )
      .run(revokedAt, tokenDigest);
    if (Number(result.changes) !== 1) return false;
    this.appendAudit(audit);
    return true;
  }

  revokeNormalSessionsForPrincipal(
    principalId: string,
    revokedAt: string,
    audit: SecurityAuditEvent,
  ): number {
    const result = this.database
      .prepare(
        `UPDATE normal_session
         SET revoked_at = ?
         WHERE principal_id = ? AND revoked_at IS NULL`,
      )
      .run(revokedAt, principalId);
    const changed = Number(result.changes);
    if (changed > 0) this.appendAudit(audit);
    return changed;
  }

  findRecoveryCredential(tokenDigest: string) {
    const row = this.database
      .prepare(
        `SELECT recovery_id, principal_id, issued_at, redeemed_at, revoked_at
         FROM recovery_credential
         WHERE token_hash = ? AND redeemed_at IS NULL AND revoked_at IS NULL`,
      )
      .get(tokenDigest) as unknown as RecoveryCredentialRow | undefined;
    return row
      ? {
          recoveryId: row.recovery_id,
          principalId: row.principal_id,
          issuedAt: row.issued_at,
          ...(row.redeemed_at ? { redeemedAt: row.redeemed_at } : {}),
          ...(row.revoked_at ? { revokedAt: row.revoked_at } : {}),
        }
      : undefined;
  }

  persistTerminalSessionHandoff(input: PersistTerminalSessionHandoffInput): boolean {
    assertSafeTerminalSessionHandoff(input);
    const existing = this.database
      .prepare(
        `SELECT 1 FROM terminal_session_handoff
         WHERE (kind = ? AND lookup_digest = ?) OR (kind = ? AND subject_id = ?)`,
      )
      .get(input.kind, input.lookupDigest, input.kind, input.subjectId);
    if (existing) return false;

    this.insertNormalSession(input.normalSession, input.audit);
    const result = this.database
      .prepare(
        `INSERT INTO terminal_session_handoff
           (kind, lookup_digest, subject_id, principal_id, secret_id,
            normal_session_id, recovery_id, created_at, expires_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        input.kind,
        input.lookupDigest,
        input.subjectId,
        input.principalId,
        input.secretReference.secretId,
        input.normalSession.sessionId,
        input.recoveryId ?? null,
        input.createdAt,
        input.expiresAt,
      );
    return Number(result.changes) === 1;
  }

  readTerminalSessionHandoff(
    kind: TerminalSessionHandoffKind,
    lookupDigest: string,
    at: string,
  ): TerminalSessionHandoff | undefined {
    if ((kind !== 'bootstrap' && kind !== 'invitation') || !safeDigest(lookupDigest)) {
      return undefined;
    }
    const row = this.database
      .prepare(
        `SELECT h.kind, h.lookup_digest, h.subject_id,
                h.principal_id AS handoff_principal_id, h.secret_id, h.recovery_id,
                h.created_at AS handoff_created_at, h.expires_at AS handoff_expires_at,
                s.session_id, s.principal_id, s.issued_at, s.expires_at,
                s.revoked_at, s.rotated_from_session_id
         FROM terminal_session_handoff h
         JOIN normal_session s ON s.session_id = h.normal_session_id
         WHERE h.kind = ? AND h.lookup_digest = ? AND h.expires_at > ?
           AND s.revoked_at IS NULL AND s.expires_at > ?`,
      )
      .get(kind, lookupDigest, at, at) as unknown as TerminalSessionHandoffRow | undefined;
    return row
      ? {
          kind: row.kind,
          lookupDigest: row.lookup_digest,
          subjectId: row.subject_id,
          principalId: row.handoff_principal_id,
          secretReference: { secretId: row.secret_id },
          session: toNormalSession(row),
          ...(row.recovery_id ? { recoveryId: row.recovery_id } : {}),
          createdAt: row.handoff_created_at,
          expiresAt: row.handoff_expires_at,
        }
      : undefined;
  }

  grantPermission(input: GrantPermissionInput): PermissionGrant {
    this.database
      .prepare(
        `INSERT INTO system_permission
           (principal_id, permission, granted_at, granted_by, revoked_at, revoked_by, revision)
         VALUES (?, ?, ?, ?, NULL, NULL, 1)
         ON CONFLICT(principal_id, permission) DO UPDATE SET
           granted_at = excluded.granted_at,
           granted_by = excluded.granted_by,
           revoked_at = NULL,
           revoked_by = NULL,
           revision = system_permission.revision + 1`,
      )
      .run(input.principalId, input.permission, input.grantedAt, input.grantedBy);
    this.appendAudit(input.audit);
    const grant = this.permission(input.principalId, input.permission);
    if (!grant) throw new Error('Permission grant was not persisted');
    return grant;
  }

  revokePermission(input: RevokePermissionInput): boolean {
    const result = this.database
      .prepare(
        `UPDATE system_permission
         SET revoked_at = ?, revoked_by = ?, revision = revision + 1
         WHERE principal_id = ? AND permission = ? AND revoked_at IS NULL`,
      )
      .run(input.revokedAt, input.revokedBy, input.principalId, input.permission);
    if (Number(result.changes) !== 1) return false;
    this.appendAudit(input.audit);
    return true;
  }

  hasPermission(principalId: string, permission: SystemPermission): boolean {
    return Boolean(this.permission(principalId, permission));
  }

  listPermissions(principalId: string): PermissionGrant[] {
    const rows = this.database
      .prepare(
        `SELECT principal_id, permission, granted_at, granted_by, revision
         FROM system_permission
         WHERE principal_id = ? AND revoked_at IS NULL
         ORDER BY permission`,
      )
      .all(principalId) as unknown as PermissionRow[];
    return rows.map(toPermission);
  }

  readStorageConfiguration(): RedactedStorageConfiguration | undefined {
    const row = this.database
      .prepare(
        `SELECT provider, endpoint_origin, resource_kind, resource_id, secret_id,
                revision, created_at, updated_at
         FROM storage_configuration WHERE singleton = 1`,
      )
      .get() as unknown as StorageConfigurationRow | undefined;
    return row ? toStorageConfiguration(row) : undefined;
  }

  compareAndSetStorageConfiguration(
    input: CompareAndSetStorageConfigurationInput,
  ): RedactedStorageConfiguration | undefined {
    assertSafeStorageConfiguration(input);
    const values = [
      input.provider,
      input.endpointOrigin ?? null,
      input.resourceKind ?? null,
      input.resourceId ?? null,
      input.secretReference.secretId,
      input.updatedAt,
    ] as const;
    const result =
      input.expectedRevision === 0
        ? this.database
            .prepare(
              `INSERT INTO storage_configuration
                 (singleton, provider, endpoint_origin, resource_kind, resource_id,
                  secret_id, revision, created_at, updated_at)
               VALUES (1, ?, ?, ?, ?, ?, 1, ?, ?)
               ON CONFLICT(singleton) DO NOTHING`,
            )
            .run(...values, input.updatedAt)
        : this.database
            .prepare(
              `UPDATE storage_configuration
               SET provider = ?,
                   endpoint_origin = ?,
                   resource_kind = ?,
                   resource_id = ?,
                   secret_id = ?,
                   revision = revision + 1,
                   updated_at = ?
               WHERE singleton = 1 AND revision = ?`,
            )
            .run(...values, input.expectedRevision);
    if (Number(result.changes) !== 1) return undefined;
    this.appendAudit(input.audit);
    return this.readStorageConfiguration();
  }

  persistBootstrapStorageBinding(
    input: PersistBootstrapStorageBindingInput,
  ): PersistBootstrapStorageBindingResult {
    assertSafeBootstrapStorageBinding(input.binding);
    const binding = input.binding;
    const existing = this.database
      .prepare(
        `SELECT operation_id, configuration_revision, provider, parent_id, resource,
                container_id, collection_id, schema_contract_version, created_at
         FROM bootstrap_storage_binding
         WHERE configuration_revision = ? AND resource = ?`,
      )
      .get(binding.configurationRevision, binding.resource) as unknown as
      | BootstrapStorageBindingRow
      | undefined;
    if (existing) {
      return sameBootstrapStorageBinding(toBootstrapStorageBinding(existing), binding)
        ? 'existing'
        : 'conflict';
    }

    const result = this.database
      .prepare(
        `INSERT INTO bootstrap_storage_binding (
           configuration_revision, resource, operation_id, provider, parent_id,
           container_id, collection_id, schema_contract_version, created_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        binding.configurationRevision,
        binding.resource,
        binding.operationId,
        binding.provider,
        binding.parentId,
        binding.containerId,
        binding.collectionId,
        binding.schemaContractVersion,
        binding.createdAt,
      );
    if (Number(result.changes) !== 1) return 'conflict';
    this.appendAudit(input.audit);
    return 'created';
  }

  listBootstrapStorageBindings(configurationRevision: number): BootstrapStorageBinding[] {
    if (!Number.isSafeInteger(configurationRevision) || configurationRevision <= 0) {
      throw new Error('Bootstrap storage binding revision is invalid');
    }
    const rows = this.database
      .prepare(
        `SELECT operation_id, configuration_revision, provider, parent_id, resource,
                container_id, collection_id, schema_contract_version, created_at
         FROM bootstrap_storage_binding
         WHERE configuration_revision = ?
         ORDER BY CASE resource
           WHEN 'teams' THEN 1
           WHEN 'users' THEN 2
           WHEN 'memberships' THEN 3
           WHEN 'projects' THEN 4
           WHEN 'work-areas' THEN 5
           ELSE 6
         END`,
      )
      .all(configurationRevision) as unknown as BootstrapStorageBindingRow[];
    return rows.map(toBootstrapStorageBinding);
  }

  prepareBootstrapOperation(
    input: PrepareBootstrapOperationInput,
  ): PrepareBootstrapOperationResult {
    assertSafeBootstrapOperationPrepare(input);
    const setupSession = this.database
      .prepare(
        `SELECT setup_session_id, issued_at, expires_at, revoked_at
         FROM setup_session
         WHERE token_hash = ? AND revoked_at IS NULL AND expires_at > ?`,
      )
      .get(input.setupSessionTokenDigest, input.preparedAt) as unknown as
      | SetupSessionRow
      | undefined;
    if (!setupSession || this.readBootstrap().state !== 'configuring') {
      return { outcome: 'conflict' };
    }

    const existing = this.singletonBootstrapOperation();
    if (existing) {
      return existing.setupSessionId === setupSession.setup_session_id &&
        existing.idempotencyKeyDigest === input.operation.idempotencyKeyDigest &&
        existing.requestFingerprint === input.operation.requestFingerprint
        ? { outcome: 'existing', operation: existing }
        : { outcome: 'conflict' };
    }

    const operation = input.operation;
    const result = this.database
      .prepare(
        `INSERT INTO bootstrap_operation (
           singleton, operation_id, setup_session_id, idempotency_key_digest,
           request_fingerprint, state, revision, principal_id,
           principal_display_name, team_id, team_name, team_handle, project_id,
           project_name, storage_provider, work_area_ids_json,
           storage_configuration_revision, storage_secret_id,
           team_storage_state, team_storage_receipt_id,
           workspace_storage_state, workspace_storage_receipt_id,
           first_directory_state, first_directory_receipt_id, failure_step,
           failure_code, retryable, reconciliation_required, created_at,
           updated_at, committed_at
         ) VALUES (
           1, ?, ?, ?, ?, 'prepared', 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
           'pending', NULL, 'pending', NULL, 'pending', NULL, NULL, NULL, NULL,
           0, ?, ?, NULL
         )`,
      )
      .run(
        operation.operationId,
        setupSession.setup_session_id,
        operation.idempotencyKeyDigest,
        operation.requestFingerprint,
        operation.principalId,
        operation.principalDisplayName,
        operation.teamId,
        operation.teamName,
        operation.teamHandle,
        operation.projectId,
        operation.projectName,
        operation.storageProvider,
        JSON.stringify(operation.workAreaIds),
        operation.storageConfigurationRevision,
        operation.storageSecretId,
        input.preparedAt,
        input.preparedAt,
      );
    if (Number(result.changes) !== 1) return { outcome: 'conflict' };
    this.appendAudit(input.audit);
    const created = this.readBootstrapOperation(operation.operationId);
    if (!created) throw new Error('Bootstrap operation was not persisted');
    return { outcome: 'created', operation: created };
  }

  readBootstrapOperation(operationId: string): BootstrapOperation | undefined {
    const row = this.database
      .prepare(
        `SELECT ${BOOTSTRAP_OPERATION_COLUMNS}
         FROM bootstrap_operation WHERE operation_id = ?`,
      )
      .get(operationId) as unknown as BootstrapOperationRow | undefined;
    return row ? toBootstrapOperation(row) : undefined;
  }

  readCurrentBootstrapOperation(): BootstrapOperation | undefined {
    return this.singletonBootstrapOperation();
  }

  findBootstrapOperationByIdempotencyKey(digest: string): BootstrapOperation | undefined {
    const row = this.database
      .prepare(
        `SELECT ${BOOTSTRAP_OPERATION_COLUMNS}
         FROM bootstrap_operation WHERE idempotency_key_digest = ?`,
      )
      .get(digest) as unknown as BootstrapOperationRow | undefined;
    return row ? toBootstrapOperation(row) : undefined;
  }

  compareAndSetBootstrapOperationStep(
    input: CompareAndSetBootstrapOperationStepInput,
  ): BootstrapOperation | undefined {
    assertSafeBootstrapOperationStepUpdate(input);
    const columns = bootstrapStepColumns(input.step);
    const receipt = input.receiptId ?? null;
    const result =
      input.state === 'succeeded'
        ? this.database
            .prepare(
              `UPDATE bootstrap_operation
               SET ${columns.state} = 'succeeded',
                   ${columns.receipt} = ?,
                   revision = revision + 1,
                   reconciliation_required = CASE
                     WHEN ${columns.otherStateA} = 'succeeded'
                      AND ${columns.otherStateB} = 'succeeded'
                     THEN 0
                     ELSE reconciliation_required
                   END,
                   updated_at = ?
               WHERE operation_id = ? AND revision = ? AND state = 'prepared'
                 AND ${columns.state} != 'succeeded'`,
            )
            .run(receipt, input.updatedAt, input.operationId, input.expectedRevision)
        : this.database
            .prepare(
              `UPDATE bootstrap_operation
               SET ${columns.state} = 'failed',
                   ${columns.receipt} = ?,
                   state = 'failed',
                   failure_step = ?,
                   failure_code = ?,
                   retryable = ?,
                   reconciliation_required = CASE
                     WHEN ${columns.otherStateA} = 'succeeded'
                       OR ${columns.otherStateB} = 'succeeded'
                     THEN 1
                     ELSE ?
                   END,
                   revision = revision + 1,
                   updated_at = ?
               WHERE operation_id = ? AND revision = ? AND state = 'prepared'
                 AND ${columns.state} != 'succeeded'`,
            )
            .run(
              receipt,
              input.step,
              input.failureCode!,
              input.retryable ? 1 : 0,
              input.reconciliationRequired ? 1 : 0,
              input.updatedAt,
              input.operationId,
              input.expectedRevision,
            );
    if (Number(result.changes) !== 1) return undefined;
    this.appendAudit(input.audit);
    return this.readBootstrapOperation(input.operationId);
  }

  resumeBootstrapOperation(input: ResumeBootstrapOperationInput): BootstrapOperation | undefined {
    assertSafeIdentifierAndRevision(input.operationId, input.expectedRevision);
    const result = this.database
      .prepare(
        `UPDATE bootstrap_operation
         SET state = 'prepared',
             failure_step = NULL,
             failure_code = NULL,
             retryable = NULL,
             revision = revision + 1,
             updated_at = ?
         WHERE operation_id = ? AND revision = ? AND state = 'failed' AND retryable = 1`,
      )
      .run(input.resumedAt, input.operationId, input.expectedRevision);
    if (Number(result.changes) !== 1) return undefined;
    this.appendAudit(input.audit);
    return this.readBootstrapOperation(input.operationId);
  }

  commitBootstrapOperation(input: CommitBootstrapOperationInput): BootstrapOperation | undefined {
    assertSafeIdentifierAndRevision(input.operationId, input.expectedRevision);
    if (
      !safeIdentifier(input.recoveryCredential.recoveryId) ||
      !safeDigest(input.recoveryCredential.tokenDigest) ||
      !safeIdentifier(input.recoveryCredential.principalId) ||
      !Number.isFinite(Date.parse(input.recoveryCredential.issuedAt)) ||
      input.recoveryCredential.redeemedAt !== undefined ||
      input.recoveryCredential.revokedAt !== undefined
    ) {
      throw new Error('Refusing unsafe recovery credential');
    }
    const operation = this.readBootstrapOperation(input.operationId);
    if (
      !operation ||
      operation.state !== 'prepared' ||
      operation.revision !== input.expectedRevision ||
      operation.teamStorage.state !== 'succeeded' ||
      !operation.teamStorage.receiptId ||
      operation.workspaceStorage.state !== 'succeeded' ||
      !operation.workspaceStorage.receiptId ||
      operation.firstDirectory.state !== 'succeeded' ||
      !operation.firstDirectory.receiptId ||
      this.readBootstrap().state !== 'configuring'
    ) {
      return undefined;
    }
    if (input.recoveryCredential.principalId !== operation.principalId) {
      return undefined;
    }
    const setup = this.database
      .prepare(
        `SELECT setup_session_id
         FROM setup_session
         WHERE setup_session_id = ? AND token_hash = ? AND revoked_at IS NULL
           AND expires_at > ?`,
      )
      .get(
        operation.setupSessionId,
        input.setupSessionTokenDigest,
        input.committedAt,
      ) as unknown as { setup_session_id: string } | undefined;
    if (!setup) return undefined;

    const operationResult = this.database
      .prepare(
        `UPDATE bootstrap_operation
         SET state = 'committed',
             revision = revision + 1,
             reconciliation_required = 0,
             committed_at = ?,
             updated_at = ?
         WHERE operation_id = ? AND revision = ? AND state = 'prepared'
           AND team_storage_state = 'succeeded'
           AND team_storage_receipt_id IS NOT NULL
           AND workspace_storage_state = 'succeeded'
           AND workspace_storage_receipt_id IS NOT NULL
           AND first_directory_state = 'succeeded'
           AND first_directory_receipt_id IS NOT NULL`,
      )
      .run(input.committedAt, input.committedAt, input.operationId, input.expectedRevision);
    if (Number(operationResult.changes) !== 1) return undefined;

    const bootstrapResult = this.database
      .prepare(
        `UPDATE bootstrap_control
         SET state = 'ready',
             revision = revision + 1,
             token_hash = NULL,
             resumable = NULL,
             retryable = NULL,
             updated_at = ?
         WHERE singleton = 1 AND state = 'configuring'`,
      )
      .run(input.committedAt);
    if (Number(bootstrapResult.changes) !== 1) {
      throw new Error('Bootstrap completion lost its configuring state');
    }

    const setupResult = this.database
      .prepare(
        `UPDATE setup_session
         SET revoked_at = ?
         WHERE setup_session_id = ? AND token_hash = ? AND revoked_at IS NULL`,
      )
      .run(input.committedAt, operation.setupSessionId, input.setupSessionTokenDigest);
    if (Number(setupResult.changes) !== 1) {
      throw new Error('Bootstrap completion could not revoke setup authority');
    }

    this.grantPermission({
      principalId: operation.principalId,
      permission: 'storage:manage',
      grantedAt: input.committedAt,
      grantedBy: operation.operationId,
      audit: input.audits.permission,
    });
    this.database
      .prepare(
        `INSERT INTO recovery_credential
           (recovery_id, token_hash, principal_id, issued_at, redeemed_at, revoked_at)
         VALUES (?, ?, ?, ?, NULL, NULL)`,
      )
      .run(
        input.recoveryCredential.recoveryId,
        input.recoveryCredential.tokenDigest,
        input.recoveryCredential.principalId,
        input.recoveryCredential.issuedAt,
      );
    this.insertNormalSession(input.normalSession, input.audits.normalSession);
    const handoff = this.database
      .prepare(
        `INSERT INTO terminal_session_handoff
           (kind, lookup_digest, subject_id, principal_id, secret_id,
            normal_session_id, recovery_id, created_at, expires_at)
         VALUES ('bootstrap', ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        input.handoffLookupDigest,
        operation.operationId,
        operation.principalId,
        input.handoffSecretReference.secretId,
        input.normalSession.sessionId,
        input.recoveryCredential.recoveryId,
        input.committedAt,
        input.normalSession.expiresAt,
      );
    if (Number(handoff.changes) !== 1) {
      throw new Error('Bootstrap completion handoff was not persisted');
    }
    this.appendAudit(input.audits.operation);
    this.appendAudit(input.audits.bootstrap);
    this.appendAudit(input.audits.setupSession);
    this.appendAudit(input.audits.recovery);
    return this.readBootstrapOperation(input.operationId);
  }

  appendAudit(event: SecurityAuditEvent): void {
    this.database
      .prepare(
        `INSERT INTO security_audit
           (event_id, event_type, actor_id, subject_id, occurred_at)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .run(
        event.eventId,
        event.type,
        event.actorId ?? null,
        event.subjectId ?? null,
        event.occurredAt,
      );
  }

  listAuditEvents(): SecurityAuditEvent[] {
    const rows = this.database
      .prepare(
        `SELECT event_id, event_type, actor_id, subject_id, occurred_at
         FROM security_audit ORDER BY occurred_at, event_id`,
      )
      .all() as unknown as AuditRow[];
    return rows.map(row => ({
      eventId: row.event_id,
      type: row.event_type,
      ...(row.actor_id ? { actorId: row.actor_id } : {}),
      ...(row.subject_id ? { subjectId: row.subject_id } : {}),
      occurredAt: row.occurred_at,
    }));
  }

  private permission(
    principalId: string,
    permission: SystemPermission,
  ): PermissionGrant | undefined {
    const row = this.database
      .prepare(
        `SELECT principal_id, permission, granted_at, granted_by, revision
         FROM system_permission
         WHERE principal_id = ? AND permission = ? AND revoked_at IS NULL`,
      )
      .get(principalId, permission) as unknown as PermissionRow | undefined;
    return row ? toPermission(row) : undefined;
  }

  private singletonBootstrapOperation(): BootstrapOperation | undefined {
    const row = this.database
      .prepare(
        `SELECT ${BOOTSTRAP_OPERATION_COLUMNS}
         FROM bootstrap_operation WHERE singleton = 1`,
      )
      .get() as unknown as BootstrapOperationRow | undefined;
    return row ? toBootstrapOperation(row) : undefined;
  }
}

function assertSafeTerminalSessionHandoff(input: PersistTerminalSessionHandoffInput): void {
  if (
    (input.kind !== 'bootstrap' && input.kind !== 'invitation') ||
    !safeDigest(input.lookupDigest) ||
    !safeIdentifier(input.subjectId) ||
    !safeIdentifier(input.principalId) ||
    !safeIdentifier(input.secretReference.secretId) ||
    input.normalSession.principalId !== input.principalId ||
    !safeIdentifier(input.normalSession.sessionId) ||
    !safeDigest(input.normalSession.tokenDigest) ||
    !Number.isFinite(Date.parse(input.createdAt)) ||
    !Number.isFinite(Date.parse(input.expiresAt)) ||
    input.expiresAt !== input.normalSession.expiresAt ||
    (input.kind === 'bootstrap') !== Boolean(input.recoveryId) ||
    (input.recoveryId !== undefined && !safeIdentifier(input.recoveryId))
  ) {
    throw new Error('Refusing unsafe terminal session handoff');
  }
}

function toBootstrap(row: BootstrapRow): BootstrapControlState {
  return {
    state: row.state,
    revision: Number(row.revision),
    updatedAt: row.updated_at,
    ...(row.resumable === null ? {} : { resumable: Boolean(row.resumable) }),
    ...(row.retryable === null ? {} : { retryable: Boolean(row.retryable) }),
  };
}

function toSetupSession(row: SetupSessionRow): SetupSession {
  return {
    setupSessionId: row.setup_session_id,
    issuedAt: row.issued_at,
    expiresAt: row.expires_at,
    ...(row.revoked_at ? { revokedAt: row.revoked_at } : {}),
  };
}

function toNormalSession(row: NormalSessionRow): NormalSession {
  return {
    sessionId: row.session_id,
    principalId: row.principal_id,
    issuedAt: row.issued_at,
    expiresAt: row.expires_at,
    ...(row.revoked_at ? { revokedAt: row.revoked_at } : {}),
    ...(row.rotated_from_session_id ? { rotatedFromSessionId: row.rotated_from_session_id } : {}),
  };
}

function toPermission(row: PermissionRow): PermissionGrant {
  return {
    principalId: row.principal_id,
    permission: row.permission,
    grantedAt: row.granted_at,
    grantedBy: row.granted_by,
    revision: Number(row.revision),
  };
}

function toStorageConfiguration(row: StorageConfigurationRow): RedactedStorageConfiguration {
  return {
    provider: row.provider,
    ...(row.endpoint_origin ? { endpointOrigin: row.endpoint_origin } : {}),
    ...(row.resource_kind ? { resourceKind: row.resource_kind } : {}),
    ...(row.resource_id ? { resourceId: row.resource_id } : {}),
    secretReference: { secretId: row.secret_id },
    revision: Number(row.revision),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toBootstrapStorageBinding(row: BootstrapStorageBindingRow): BootstrapStorageBinding {
  return {
    operationId: row.operation_id,
    configurationRevision: Number(row.configuration_revision),
    provider: row.provider,
    parentId: row.parent_id,
    resource: row.resource,
    containerId: row.container_id,
    collectionId: row.collection_id,
    schemaContractVersion: row.schema_contract_version,
    createdAt: row.created_at,
  };
}

function toBootstrapOperation(row: BootstrapOperationRow): BootstrapOperation {
  return {
    operationId: row.operation_id,
    setupSessionId: row.setup_session_id,
    idempotencyKeyDigest: row.idempotency_key_digest,
    requestFingerprint: row.request_fingerprint,
    state: row.state,
    revision: Number(row.revision),
    principalId: row.principal_id,
    principalDisplayName: row.principal_display_name,
    teamId: row.team_id,
    teamName: row.team_name,
    teamHandle: row.team_handle,
    projectId: row.project_id,
    projectName: row.project_name,
    storageProvider: row.storage_provider,
    workAreaIds: safeWorkAreaIds(row.work_area_ids_json),
    storageConfigurationRevision: Number(row.storage_configuration_revision),
    storageSecretId: row.storage_secret_id,
    teamStorage: {
      state: row.team_storage_state,
      ...(row.team_storage_receipt_id ? { receiptId: row.team_storage_receipt_id } : {}),
    },
    workspaceStorage: {
      state: row.workspace_storage_state,
      ...(row.workspace_storage_receipt_id ? { receiptId: row.workspace_storage_receipt_id } : {}),
    },
    firstDirectory: {
      state: row.first_directory_state,
      ...(row.first_directory_receipt_id ? { receiptId: row.first_directory_receipt_id } : {}),
    },
    ...(row.failure_step ? { failureStep: row.failure_step } : {}),
    ...(row.failure_code ? { failureCode: row.failure_code } : {}),
    ...(row.retryable === null ? {} : { retryable: Boolean(row.retryable) }),
    reconciliationRequired: Boolean(row.reconciliation_required),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    ...(row.committed_at ? { committedAt: row.committed_at } : {}),
  };
}

function safeWorkAreaIds(value: string): readonly string[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw new Error('Persisted bootstrap work areas are invalid');
  }
  if (
    !Array.isArray(parsed) ||
    parsed.length === 0 ||
    parsed.length > 100 ||
    !parsed.every(
      item =>
        typeof item === 'string' &&
        item.length <= 200 &&
        /^[A-Za-z0-9][A-Za-z0-9._:/-]*$/.test(item),
    ) ||
    new Set(parsed).size !== parsed.length
  ) {
    throw new Error('Persisted bootstrap work areas are invalid');
  }
  return parsed;
}

function optionalBoolean(value: boolean | undefined): number | null {
  return value === undefined ? null : value ? 1 : 0;
}

function assertSafeStorageConfiguration(input: CompareAndSetStorageConfigurationInput): void {
  if (
    !Number.isSafeInteger(input.expectedRevision) ||
    input.expectedRevision < 0 ||
    (input.provider !== 'notion' && input.provider !== 'obsidian') ||
    !safeOpaqueReference(input.secretReference.secretId)
  ) {
    throw new Error('Refusing unsafe storage configuration');
  }
  if (input.endpointOrigin) {
    let endpoint: URL;
    try {
      endpoint = new URL(input.endpointOrigin);
    } catch {
      throw new Error('Refusing unsafe storage configuration');
    }
    if (
      (endpoint.protocol !== 'http:' && endpoint.protocol !== 'https:') ||
      endpoint.username ||
      endpoint.password ||
      endpoint.pathname !== '/' ||
      endpoint.search ||
      endpoint.hash ||
      endpoint.origin !== input.endpointOrigin
    ) {
      throw new Error('Refusing unsafe storage configuration');
    }
  }
  const resourceKind = input.resourceKind;
  const resourceId = input.resourceId;
  if ((resourceKind === undefined) !== (resourceId === undefined)) {
    throw new Error('Refusing unsafe storage configuration');
  }
  if (
    resourceKind !== undefined &&
    (resourceId === undefined ||
      (resourceKind !== 'notion-parent' &&
        resourceKind !== 'notion-database' &&
        resourceKind !== 'obsidian-vault') ||
      !safeIdentifier(resourceId) ||
      (input.provider === 'notion' && resourceKind === 'obsidian-vault') ||
      (input.provider === 'obsidian' && resourceKind !== 'obsidian-vault'))
  ) {
    throw new Error('Refusing unsafe storage configuration');
  }
}

function safeIdentifier(value: string): boolean {
  return value.length <= 200 && /^[A-Za-z0-9][A-Za-z0-9._:/-]*$/.test(value);
}

function safeOpaqueReference(value: string): boolean {
  return value.length <= 200 && /^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(value);
}

function assertSafeBootstrapStorageBinding(binding: BootstrapStorageBinding): void {
  if (
    !safeIdentifier(binding.operationId) ||
    !Number.isSafeInteger(binding.configurationRevision) ||
    binding.configurationRevision <= 0 ||
    (binding.provider !== 'notion' && binding.provider !== 'obsidian') ||
    !['teams', 'users', 'memberships', 'projects', 'work-areas'].includes(binding.resource) ||
    !safeBoundedBindingValue(binding.parentId) ||
    !safeBoundedBindingValue(binding.containerId) ||
    !safeBoundedBindingValue(binding.collectionId) ||
    !safeOpaqueReference(binding.schemaContractVersion) ||
    !Number.isFinite(Date.parse(binding.createdAt))
  ) {
    throw new Error('Refusing unsafe bootstrap storage binding');
  }
}

function safeBoundedBindingValue(value: string): boolean {
  return (
    typeof value === 'string' &&
    value.length >= 1 &&
    value.length <= 512 &&
    !containsControlCharacter(value)
  );
}

function sameBootstrapStorageBinding(
  left: BootstrapStorageBinding,
  right: BootstrapStorageBinding,
): boolean {
  return (
    left.operationId === right.operationId &&
    left.configurationRevision === right.configurationRevision &&
    left.provider === right.provider &&
    left.parentId === right.parentId &&
    left.resource === right.resource &&
    left.containerId === right.containerId &&
    left.collectionId === right.collectionId &&
    left.schemaContractVersion === right.schemaContractVersion
  );
}

function assertSafeBootstrapOperationPrepare(input: PrepareBootstrapOperationInput): void {
  const operation = input.operation;
  if (
    !safeIdentifier(operation.operationId) ||
    !safeDigest(operation.idempotencyKeyDigest) ||
    !safeDigest(operation.requestFingerprint) ||
    !safeIdentifier(operation.principalId) ||
    !safeDisplayValue(operation.principalDisplayName) ||
    !safeIdentifier(operation.teamId) ||
    !safeDisplayValue(operation.teamName) ||
    !safeIdentifier(operation.teamHandle) ||
    !safeIdentifier(operation.projectId) ||
    !safeDisplayValue(operation.projectName) ||
    (operation.storageProvider !== 'notion' && operation.storageProvider !== 'obsidian') ||
    !Array.isArray(operation.workAreaIds) ||
    operation.workAreaIds.length === 0 ||
    operation.workAreaIds.length > 100 ||
    operation.workAreaIds.some(workAreaId => !safeIdentifier(workAreaId)) ||
    new Set(operation.workAreaIds).size !== operation.workAreaIds.length ||
    !Number.isSafeInteger(operation.storageConfigurationRevision) ||
    operation.storageConfigurationRevision < 0 ||
    !safeOpaqueReference(operation.storageSecretId) ||
    !safeDigest(input.setupSessionTokenDigest)
  ) {
    throw new Error('Refusing unsafe bootstrap operation');
  }
}

function assertSafeBootstrapOperationStepUpdate(
  input: CompareAndSetBootstrapOperationStepInput,
): void {
  assertSafeIdentifierAndRevision(input.operationId, input.expectedRevision);
  if (
    (input.step !== 'team-storage' &&
      input.step !== 'workspace-storage' &&
      input.step !== 'first-directory') ||
    (input.state !== 'succeeded' && input.state !== 'failed') ||
    (input.receiptId !== undefined && !safeReceiptIdentifier(input.receiptId)) ||
    (input.state === 'succeeded' &&
      (!input.receiptId ||
        input.failureCode !== undefined ||
        input.retryable !== undefined ||
        input.reconciliationRequired !== undefined)) ||
    (input.state === 'failed' &&
      (!input.failureCode ||
        !safeBootstrapFailureCode(input.failureCode) ||
        input.retryable === undefined ||
        input.reconciliationRequired === undefined))
  ) {
    throw new Error('Refusing unsafe bootstrap operation update');
  }
}

function assertSafeIdentifierAndRevision(operationId: string, expectedRevision: number): void {
  if (
    !safeIdentifier(operationId) ||
    !Number.isSafeInteger(expectedRevision) ||
    expectedRevision < 1
  ) {
    throw new Error('Refusing unsafe bootstrap operation revision');
  }
}

function safeDigest(value: string): boolean {
  return value.length >= 20 && value.length <= 200 && /^[A-Za-z0-9_-]+$/.test(value);
}

function safeReceiptIdentifier(value: string): boolean {
  return value.length <= 200 && /^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(value);
}

function safeBootstrapFailureCode(value: string): boolean {
  return (
    value === 'unavailable' ||
    value === 'conflict' ||
    value === 'read-only' ||
    value === 'invalid-schema' ||
    value === 'cleanup-required' ||
    value === 'internal'
  );
}

function safeDisplayValue(value: string): boolean {
  return (
    value.length >= 1 &&
    value.length <= 200 &&
    value.trim() === value &&
    !containsControlCharacter(value)
  );
}

function containsControlCharacter(value: string): boolean {
  return Array.from(value).some(character => {
    const code = character.charCodeAt(0);
    return code <= 31 || code === 127;
  });
}

function bootstrapStepColumns(step: BootstrapOperationStep): {
  state: string;
  receipt: string;
  otherStateA: string;
  otherStateB: string;
} {
  switch (step) {
    case 'team-storage':
      return {
        state: 'team_storage_state',
        receipt: 'team_storage_receipt_id',
        otherStateA: 'workspace_storage_state',
        otherStateB: 'first_directory_state',
      };
    case 'workspace-storage':
      return {
        state: 'workspace_storage_state',
        receipt: 'workspace_storage_receipt_id',
        otherStateA: 'team_storage_state',
        otherStateB: 'first_directory_state',
      };
    case 'first-directory':
      return {
        state: 'first_directory_state',
        receipt: 'first_directory_receipt_id',
        otherStateA: 'team_storage_state',
        otherStateB: 'workspace_storage_state',
      };
  }
  throw new Error('Refusing unknown bootstrap operation step');
}
