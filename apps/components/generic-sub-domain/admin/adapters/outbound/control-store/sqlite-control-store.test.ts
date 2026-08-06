import { randomBytes } from 'node:crypto';
import { readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, sep } from 'node:path';
import { mkdtempSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import {
  BootstrapCoordinationService,
  SecurityControlService,
  StorageSecurityControlService,
  type BootstrapOperationIntent,
} from '../../../application/security-control/index.js';
import type { SecurityAuditEvent } from '../../../domain/security-control/index.js';
import { EncryptedLocalSecretStore } from '../secret-store/encrypted-local-secret-store.js';
import { NodeSecurityTokenService } from '../secret-store/node-security-token-service.js';
import {
  ADMIN_CONTROL_SCHEMA_VERSION,
  ControlStoreUnavailableError,
} from './sqlite-control-database.js';
import { SqliteControlStore } from './sqlite-control-store.js';

const TEMP_DIRECTORY_PREFIX = join(tmpdir(), 'collab-admin-control-');
const cleanupDirectories: string[] = [];
const openStores: SqliteControlStore[] = [];
const openSecretStores: EncryptedLocalSecretStore[] = [];
const FIXED_NOW = new Date('2026-07-27T03:00:00.000Z');
const IDEMPOTENCY_KEY = '0123456789abcdef012345';
const OPERATION_INTENT: BootstrapOperationIntent = {
  principalId: 'principal-first',
  principalDisplayName: 'First Administrator',
  teamId: 'team-first',
  teamName: 'First Team',
  teamHandle: 'first-team',
  projectId: 'project-first',
  projectName: 'First Project',
  storageProvider: 'notion',
  workAreaIds: ['planning'],
  storageConfigurationRevision: 1,
  storageSecretId: 'secret-storage-first',
};

function temporaryDatabasePath(): { directory: string; databasePath: string } {
  const directory = mkdtempSync(TEMP_DIRECTORY_PREFIX);
  cleanupDirectories.push(directory);
  return { directory, databasePath: join(directory, 'admin-control.db') };
}

function openStore(databasePath: string): SqliteControlStore {
  const store = new SqliteControlStore({ databasePath });
  openStores.push(store);
  return store;
}

function prepareBootstrapOperation(
  databasePath: string,
  intent: BootstrapOperationIntent = OPERATION_INTENT,
) {
  const store = openStore(databasePath);
  const tokens = new NodeSecurityTokenService();
  const security = new SecurityControlService(store, tokens, () => FIXED_NOW);
  const secrets = EncryptedLocalSecretStore.fromEnvironment({
    databasePath,
    environment: { COLLAB_CONTROL_SECRET_KEY_V1: randomBytes(32).toString('base64') },
    now: () => FIXED_NOW,
  });
  openSecretStores.push(secrets);
  const bootstrap = security.initializeBootstrapToken();
  if (!bootstrap) throw new Error('Expected bootstrap token initialization');
  const claim = security.claimBootstrap(bootstrap.token, 60_000);
  if (!claim.claimed) throw new Error('Expected bootstrap claim to win');
  const coordination = new BootstrapCoordinationService(store, tokens, () => FIXED_NOW, secrets);
  const prepared = coordination.prepare({
    setupSessionToken: claim.setup.token,
    idempotencyKey: IDEMPOTENCY_KEY,
    intent,
  });
  if (prepared.outcome !== 'created') throw new Error('Expected bootstrap operation creation');
  return {
    store,
    tokens,
    security,
    coordination,
    setupSessionToken: claim.setup.token,
    operation: prepared.operation,
  };
}

function succeedMandatorySteps(
  coordination: BootstrapCoordinationService,
  operationId: string,
  initialRevision: number,
) {
  const team = coordination.recordStep({
    operationId,
    expectedRevision: initialRevision,
    step: 'team-storage',
    state: 'succeeded',
    receiptId: 'receipt-team',
  });
  if (!team) throw new Error('Expected Team storage success');
  const workspace = coordination.recordStep({
    operationId,
    expectedRevision: team.revision,
    step: 'workspace-storage',
    state: 'succeeded',
    receiptId: 'receipt-workspace',
  });
  if (!workspace) throw new Error('Expected Workspace storage success');
  const directory = coordination.recordStep({
    operationId,
    expectedRevision: workspace.revision,
    step: 'first-directory',
    state: 'succeeded',
    receiptId: 'receipt-directory',
  });
  if (!directory) throw new Error('Expected first-directory success');
  return directory;
}

function audit(
  eventId: string,
  type: SecurityAuditEvent['type'],
  occurredAt = FIXED_NOW.toISOString(),
): SecurityAuditEvent {
  return { eventId, type, occurredAt };
}

afterEach(() => {
  for (const store of openStores.splice(0)) store.close();
  for (const store of openSecretStores.splice(0)) store.close();
  for (const directory of cleanupDirectories.splice(0)) {
    if (!directory.startsWith(`${TEMP_DIRECTORY_PREFIX}`) || directory.includes(`..${sep}`)) {
      throw new Error('Refusing to clean an unexpected test directory');
    }
    rmSync(directory, { recursive: true, force: true });
  }
});

describe('SqliteControlStore', () => {
  it('durably restores bootstrap, setup session, normal session, permission, and safe audit state', () => {
    const { directory, databasePath } = temporaryDatabasePath();
    const tokens = new NodeSecurityTokenService();
    const now = new Date('2026-07-27T03:00:00.000Z');
    const firstStore = openStore(databasePath);
    const first = new SecurityControlService(firstStore, tokens, () => now);

    const bootstrap = first.initializeBootstrapToken();
    expect(bootstrap).toBeDefined();
    const claim = first.claimBootstrap(bootstrap!.token, 60_000);
    expect(claim.claimed).toBe(true);
    const normal = first.issueNormalSession('first-admin', 120_000);
    first.grantStorageManage('first-admin', 'bootstrap');
    firstStore.close();

    const restartedStore = openStore(databasePath);
    const restarted = new SecurityControlService(restartedStore, tokens, () => now);

    expect(restarted.readBootstrap()).toMatchObject({
      state: 'configuring',
      revision: 2,
      resumable: true,
    });
    if (!claim.claimed) throw new Error('Expected bootstrap claim to win');
    expect(restarted.lookupSetupSession(claim.setup.token)).toEqual(claim.setup.session);
    expect(restarted.lookupNormalSession(normal.token)).toEqual(normal.session);
    expect(restarted.canManageStorage('first-admin')).toBe(true);

    const audit = restartedStore.transaction(transaction => transaction.listAuditEvents());
    const serializedAudit = JSON.stringify(audit);
    expect(audit.map(event => event.type).sort()).toEqual(
      [
        'bootstrap-claimed',
        'bootstrap-token-configured',
        'permission-granted',
        'session-issued',
      ].sort(),
    );
    expect(serializedAudit).not.toContain(bootstrap!.token);
    expect(serializedAudit).not.toContain(normal.token);

    const databaseBytes = readFileSync(databasePath).toString('latin1');
    expect(databaseBytes).not.toContain(bootstrap!.token);
    expect(databaseBytes).not.toContain(normal.token);
    if (process.platform !== 'win32') {
      expect(statSync(directory).mode & 0o777).toBe(0o700);
      expect(statSync(databasePath).mode & 0o777).toBe(0o600);
    }
  });

  it('allows exactly one atomic bootstrap claim across independent store handles', () => {
    const { databasePath } = temporaryDatabasePath();
    const tokens = new NodeSecurityTokenService();
    const now = new Date('2026-07-27T03:00:00.000Z');
    const first = new SecurityControlService(openStore(databasePath), tokens, () => now);
    const second = new SecurityControlService(openStore(databasePath), tokens, () => now);
    const bootstrap = first.initializeBootstrapToken();

    const results = [
      first.claimBootstrap(bootstrap!.token, 60_000),
      second.claimBootstrap(bootstrap!.token, 60_000),
    ];

    expect(results.filter(result => result.claimed)).toHaveLength(1);
    expect(first.readBootstrap()).toMatchObject({ state: 'configuring', revision: 2 });
  });

  it('serializes Team member mutations across independent stores and recovers an expired lease', () => {
    const { databasePath } = temporaryDatabasePath();
    const first = openStore(databasePath);
    const second = openStore(databasePath);
    const acquiredAt = '2026-08-05T00:00:00.000Z';

    expect(
      first.transaction(transaction =>
        transaction.claimTeamMemberMutationLease({
          teamId: 'team-1',
          holderId: 'holder-1',
          acquiredAt,
          expiresAt: '2026-08-05T00:05:00.000Z',
        }),
      ),
    ).toBe(true);
    expect(
      second.transaction(transaction =>
        transaction.claimTeamMemberMutationLease({
          teamId: 'team-1',
          holderId: 'holder-2',
          acquiredAt,
          expiresAt: '2026-08-05T00:05:00.000Z',
        }),
      ),
    ).toBe(false);
    expect(
      second.transaction(transaction =>
        transaction.claimTeamMemberMutationLease({
          teamId: 'team-1',
          holderId: 'holder-2',
          acquiredAt: '2026-08-05T00:05:00.000Z',
          expiresAt: '2026-08-05T00:10:00.000Z',
        }),
      ),
    ).toBe(true);
    expect(
      first.transaction(transaction =>
        transaction.releaseTeamMemberMutationLease('team-1', 'holder-1'),
      ),
    ).toBe(false);
    expect(
      second.transaction(transaction =>
        transaction.releaseTeamMemberMutationLease('team-1', 'holder-2'),
      ),
    ).toBe(true);
  });

  it('uses revision compare-and-set for bootstrap transitions', () => {
    const { databasePath } = temporaryDatabasePath();
    const service = new SecurityControlService(
      openStore(databasePath),
      new NodeSecurityTokenService(),
      () => new Date('2026-07-27T03:00:00.000Z'),
    );
    const bootstrap = service.initializeBootstrapToken();
    const claim = service.claimBootstrap(bootstrap!.token, 60_000);
    expect(claim.claimed).toBe(true);

    expect(service.transitionBootstrap(1, 'ready')).toBeUndefined();
    expect(service.transitionBootstrap(2, 'ready')).toBeUndefined();
    expect(service.transitionBootstrap(2, 'storage-error')).toMatchObject({
      state: 'storage-error',
      revision: 3,
    });
  });

  it('issues opaque sessions and fails lookup after rotation, revocation, or expiry', () => {
    const { databasePath } = temporaryDatabasePath();
    let now = new Date('2026-07-27T03:00:00.000Z');
    const service = new SecurityControlService(
      openStore(databasePath),
      new NodeSecurityTokenService(),
      () => now,
    );

    const original = service.issueNormalSession('principal-a', 60_000);
    expect(original.token).not.toContain('principal-a');
    expect(original.token).not.toBe(original.session.sessionId);
    expect(service.lookupNormalSession(original.token)).toEqual(original.session);

    const rotated = service.rotateNormalSession(original.token, 120_000);
    expect(rotated?.session.rotatedFromSessionId).toBe(original.session.sessionId);
    expect(service.lookupNormalSession(original.token)).toBeUndefined();
    expect(service.lookupNormalSession(rotated!.token)).toEqual(rotated!.session);

    expect(service.revokeNormalSession(rotated!.token, 'principal-a')).toBe(true);
    expect(service.lookupNormalSession(rotated!.token)).toBeUndefined();

    const expiring = service.issueNormalSession('principal-b', 1_000);
    now = new Date('2026-07-27T03:00:01.001Z');
    expect(service.lookupNormalSession(expiring.token)).toBeUndefined();
  });

  it('atomically revokes every active session for a changed principal only', () => {
    const { databasePath } = temporaryDatabasePath();
    const service = new SecurityControlService(
      openStore(databasePath),
      new NodeSecurityTokenService(),
      () => new Date('2026-07-27T03:00:00.000Z'),
    );
    const first = service.issueNormalSession('principal-a', 60_000);
    const second = service.issueNormalSession('principal-a', 60_000);
    const other = service.issueNormalSession('principal-b', 60_000);

    expect(service.revokePrincipalSessions('principal-a', 'owner-1')).toBe(2);
    expect(service.lookupNormalSession(first.token)).toBeUndefined();
    expect(service.lookupNormalSession(second.token)).toBeUndefined();
    expect(service.lookupNormalSession(other.token)).toEqual(other.session);
    expect(service.revokePrincipalSessions('principal-a', 'owner-1')).toBe(0);
  });

  it('looks up setup sessions only while they are unrevoked and unexpired', () => {
    const tokens = new NodeSecurityTokenService();
    let now = new Date('2026-07-27T03:00:00.000Z');
    const revocationService = new SecurityControlService(
      openStore(temporaryDatabasePath().databasePath),
      tokens,
      () => now,
    );
    const revocationBootstrap = revocationService.initializeBootstrapToken();
    const revocationClaim = revocationService.claimBootstrap(revocationBootstrap!.token, 60_000);
    if (!revocationClaim.claimed) throw new Error('Expected bootstrap claim to win');
    expect(revocationClaim.setup.token).not.toBe(revocationClaim.setup.session.setupSessionId);
    expect(revocationService.lookupSetupSession(revocationClaim.setup.token)).toEqual(
      revocationClaim.setup.session,
    );
    expect(revocationService.revokeSetupSession(revocationClaim.setup.token)).toBe(true);
    expect(revocationService.lookupSetupSession(revocationClaim.setup.token)).toBeUndefined();

    const expiryService = new SecurityControlService(
      openStore(temporaryDatabasePath().databasePath),
      tokens,
      () => now,
    );
    const expiryBootstrap = expiryService.initializeBootstrapToken();
    const expiryClaim = expiryService.claimBootstrap(expiryBootstrap!.token, 1_000);
    if (!expiryClaim.claimed) throw new Error('Expected bootstrap claim to win');
    now = new Date('2026-07-27T03:00:01.001Z');
    expect(expiryService.lookupSetupSession(expiryClaim.setup.token)).toBeUndefined();
  });

  it('grants storage management independently of any team role and supports revocation', () => {
    const { databasePath } = temporaryDatabasePath();
    const service = new SecurityControlService(
      openStore(databasePath),
      new NodeSecurityTokenService(),
      () => new Date('2026-07-27T03:00:00.000Z'),
    );

    expect(service.canManageStorage('standalone-principal')).toBe(false);
    expect(service.grantStorageManage('standalone-principal', 'bootstrap')).toMatchObject({
      principalId: 'standalone-principal',
      permission: 'storage:manage',
    });
    expect(service.canManageStorage('standalone-principal')).toBe(true);
    expect(service.canManageStorage('unrelated-owner')).toBe(false);
    expect(service.revokeStorageManage('standalone-principal', 'first-admin')).toBe(true);
    expect(service.canManageStorage('standalone-principal')).toBe(false);
  });

  it('persists a bounded redacted storage configuration with revision CAS and audit', () => {
    const { databasePath } = temporaryDatabasePath();
    const key = randomBytes(32).toString('base64');
    const originalSecret = randomBytes(48).toString('base64url');
    const rejectedReplacement = randomBytes(48).toString('base64url');
    const replacementSecret = randomBytes(48).toString('base64url');
    let now = new Date('2026-07-27T03:00:00.000Z');
    const tokens = new NodeSecurityTokenService();
    const firstControl = openStore(databasePath);
    const firstSecrets = EncryptedLocalSecretStore.fromEnvironment({
      databasePath,
      environment: { COLLAB_CONTROL_SECRET_KEY_V1: key },
      now: () => now,
    });
    openSecretStores.push(firstSecrets);
    const secret = firstSecrets.store({
      purpose: 'team-storage-credential',
      value: originalSecret,
    });
    const first = new StorageSecurityControlService(firstControl, firstSecrets, tokens, () => now);

    const saved = first.saveConfiguration({
      expectedRevision: 0,
      provider: 'obsidian',
      endpointOrigin: 'https://localhost:27124',
      resourceKind: 'obsidian-vault',
      resourceId: 'vault-primary',
      secretReference: secret,
      actorId: 'first-admin',
    });
    expect(saved).toEqual({
      provider: 'obsidian',
      endpointOrigin: 'https://localhost:27124',
      resourceKind: 'obsidian-vault',
      resourceId: 'vault-primary',
      secretReference: { secretId: secret.secretId },
      revision: 1,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    });
    expect(JSON.stringify(saved)).not.toContain(originalSecret);
    expect(JSON.stringify(saved)).not.toContain(key);
    expect(
      first.replaceSecret({
        expectedConfigurationRevision: 0,
        value: rejectedReplacement,
        actorId: 'first-admin',
      }),
    ).toBeUndefined();
    expect(firstSecrets.read(secret)).toBe(originalSecret);

    now = new Date('2026-07-27T03:01:00.000Z');
    const replaced = first.replaceSecret({
      expectedConfigurationRevision: 1,
      value: replacementSecret,
      actorId: 'first-admin',
    });
    expect(replaced?.secret).toMatchObject({
      secretId: secret.secretId,
      revision: 2,
    });
    firstControl.close();
    firstSecrets.close();

    const restartedControl = openStore(databasePath);
    const restartedSecrets = EncryptedLocalSecretStore.fromEnvironment({
      databasePath,
      environment: { COLLAB_CONTROL_SECRET_KEY_V1: key },
      now: () => now,
    });
    openSecretStores.push(restartedSecrets);
    const restarted = new StorageSecurityControlService(
      restartedControl,
      restartedSecrets,
      tokens,
      () => now,
    );
    expect(restarted.readConfiguration()).toEqual(saved);
    expect(restartedSecrets.read(secret)).toBe(replacementSecret);
    expect(
      restarted.saveConfiguration({
        expectedRevision: 0,
        provider: 'notion',
        resourceKind: 'notion-parent',
        resourceId: 'parent-primary',
        secretReference: secret,
        actorId: 'first-admin',
      }),
    ).toBeUndefined();
    expect(
      restarted.saveConfiguration({
        expectedRevision: 1,
        provider: 'notion',
        resourceKind: 'notion-parent',
        resourceId: 'parent-primary',
        secretReference: secret,
        actorId: 'first-admin',
      }),
    ).toMatchObject({ provider: 'notion', revision: 2 });

    const audit = restartedControl.transaction(transaction => transaction.listAuditEvents());
    expect(audit.map(event => event.type).sort()).toEqual(
      [
        'storage-configuration-saved',
        'storage-configuration-saved',
        'storage-secret-replaced',
      ].sort(),
    );
    expect(JSON.stringify(audit)).not.toContain(originalSecret);
    expect(JSON.stringify(audit)).not.toContain(replacementSecret);
    const databaseBytes = readFileSync(databasePath).toString('latin1');
    expect(databaseBytes).not.toContain(originalSecret);
    expect(databaseBytes).not.toContain(rejectedReplacement);
    expect(databaseBytes).not.toContain(replacementSecret);
    expect(databaseBytes).not.toContain(key);
  });

  it('durably persists exact Team resource bindings and rejects identity drift', () => {
    const { databasePath } = temporaryDatabasePath();
    const first = openStore(databasePath);
    const binding = {
      operationId: 'bootstrap-operation-1',
      configurationRevision: 1,
      provider: 'notion' as const,
      parentId: 'parent-page-1',
      resource: 'teams' as const,
      containerId: 'database-teams-1',
      collectionId: 'data-source-teams-1',
      schemaContractVersion: 'team-notion-schema-v1',
      createdAt: FIXED_NOW.toISOString(),
    };

    expect(
      first.transaction(transaction =>
        transaction.persistBootstrapStorageBinding({
          binding,
          audit: audit('audit-binding-created', 'storage-binding-saved'),
        }),
      ),
    ).toBe('created');
    expect(
      first.transaction(transaction =>
        transaction.persistBootstrapStorageBinding({
          binding: { ...binding, createdAt: '2026-07-27T03:01:00.000Z' },
          audit: audit('audit-binding-replay', 'storage-binding-saved'),
        }),
      ),
    ).toBe('existing');
    expect(
      first.transaction(transaction =>
        transaction.persistBootstrapStorageBinding({
          binding: { ...binding, collectionId: 'data-source-attacker' },
          audit: audit('audit-binding-conflict', 'storage-binding-saved'),
        }),
      ),
    ).toBe('conflict');
    first.close();

    const restarted = openStore(databasePath);
    expect(
      restarted.transaction(transaction => transaction.listBootstrapStorageBindings(1)),
    ).toEqual([binding]);
    expect(
      restarted
        .transaction(transaction => transaction.listAuditEvents())
        .filter(event => event.type === 'storage-binding-saved'),
    ).toEqual([
      {
        eventId: 'audit-binding-created',
        type: 'storage-binding-saved',
        occurredAt: FIXED_NOW.toISOString(),
      },
    ]);
  });

  it('rejects storage configuration fields that could conceal credentials', () => {
    const { databasePath } = temporaryDatabasePath();
    const key = randomBytes(32).toString('base64');
    const control = openStore(databasePath);
    const secrets = EncryptedLocalSecretStore.fromEnvironment({
      databasePath,
      environment: { COLLAB_CONTROL_SECRET_KEY_V1: key },
    });
    openSecretStores.push(secrets);
    const secret = secrets.store({
      purpose: 'team-storage-credential',
      value: randomBytes(48).toString('base64url'),
    });
    const service = new StorageSecurityControlService(
      control,
      secrets,
      new NodeSecurityTokenService(),
    );

    expect(() =>
      service.saveConfiguration({
        expectedRevision: 0,
        provider: 'obsidian',
        endpointOrigin: 'https://user:password@example.test/path?token=value',
        resourceKind: 'obsidian-vault',
        resourceId: 'vault-primary',
        secretReference: secret,
        actorId: 'first-admin',
      }),
    ).toThrow('Storage endpoint must contain only an HTTP origin');
    expect(() =>
      service.saveConfiguration({
        expectedRevision: 0,
        provider: 'notion',
        resourceKind: 'obsidian-vault',
        resourceId: 'vault-primary',
        secretReference: secret,
        actorId: 'first-admin',
      }),
    ).toThrow('Storage resource kind does not match its provider');
    expect(service.readConfiguration()).toBeUndefined();
  });

  it('converges one idempotency key and the bootstrap singleton on one canonical operation', () => {
    const { databasePath } = temporaryDatabasePath();
    const prepared = prepareBootstrapOperation(databasePath);

    const replay = prepared.coordination.prepare({
      setupSessionToken: prepared.setupSessionToken,
      idempotencyKey: IDEMPOTENCY_KEY,
      intent: { ...OPERATION_INTENT },
    });
    expect(replay).toEqual({ outcome: 'existing', operation: prepared.operation });
    expect(prepared.coordination.findByIdempotencyKey(IDEMPOTENCY_KEY)).toEqual(prepared.operation);

    expect(
      prepared.coordination.prepare({
        setupSessionToken: prepared.setupSessionToken,
        idempotencyKey: IDEMPOTENCY_KEY,
        intent: { ...OPERATION_INTENT, projectName: 'Divergent Project' },
      }),
    ).toEqual({ outcome: 'conflict' });
    expect(
      prepared.coordination.prepare({
        setupSessionToken: prepared.setupSessionToken,
        idempotencyKey: 'fedcba9876543210fedcba',
        intent: { ...OPERATION_INTENT },
      }),
    ).toEqual({ outcome: 'conflict' });
  });

  it('restores every explicit operation field and partial receipts after restart', () => {
    const { databasePath } = temporaryDatabasePath();
    const prepared = prepareBootstrapOperation(databasePath);
    const team = prepared.coordination.recordStep({
      operationId: prepared.operation.operationId,
      expectedRevision: prepared.operation.revision,
      step: 'team-storage',
      state: 'succeeded',
      receiptId: 'receipt-team',
    });
    if (!team) throw new Error('Expected Team storage success');
    const failed = prepared.coordination.recordStep({
      operationId: team.operationId,
      expectedRevision: team.revision,
      step: 'workspace-storage',
      state: 'failed',
      receiptId: 'receipt-workspace-attempt',
      failureCode: 'unavailable',
      retryable: true,
      reconciliationRequired: false,
    });
    if (!failed) throw new Error('Expected Workspace storage failure');
    prepared.store.close();

    const restartedStore = openStore(databasePath);
    const restarted = new BootstrapCoordinationService(
      restartedStore,
      prepared.tokens,
      () => FIXED_NOW,
    ).read(prepared.operation.operationId);

    expect(restarted).toEqual(failed);
    expect(restarted).toMatchObject({
      ...OPERATION_INTENT,
      operationId: prepared.operation.operationId,
      setupSessionId: prepared.operation.setupSessionId,
      state: 'failed',
      revision: 3,
      teamStorage: { state: 'succeeded', receiptId: 'receipt-team' },
      workspaceStorage: { state: 'failed', receiptId: 'receipt-workspace-attempt' },
      firstDirectory: { state: 'pending' },
      failureStep: 'workspace-storage',
      failureCode: 'unavailable',
      retryable: true,
      reconciliationRequired: true,
    });
    expect(restarted?.idempotencyKeyDigest).not.toBe(IDEMPOTENCY_KEY);
  });

  it('uses revision CAS with one winner and never replaces an accepted receipt', () => {
    const { databasePath } = temporaryDatabasePath();
    const prepared = prepareBootstrapOperation(databasePath);
    const competing = new BootstrapCoordinationService(
      openStore(databasePath),
      prepared.tokens,
      () => FIXED_NOW,
    );
    const request = {
      operationId: prepared.operation.operationId,
      expectedRevision: prepared.operation.revision,
      step: 'team-storage' as const,
      state: 'succeeded' as const,
      receiptId: 'receipt-team',
    };

    const outcomes = [
      prepared.coordination.recordStep(request),
      competing.recordStep({ ...request, receiptId: 'receipt-team-competing' }),
    ];
    expect(outcomes.filter(Boolean)).toHaveLength(1);
    const winner = outcomes.find(Boolean);
    expect(winner?.teamStorage).toEqual({
      state: 'succeeded',
      receiptId: 'receipt-team',
    });
    expect(
      prepared.coordination.recordStep({
        ...request,
        expectedRevision: winner!.revision,
        receiptId: 'receipt-team-replacement',
      }),
    ).toBeUndefined();
    expect(prepared.coordination.read(prepared.operation.operationId)?.teamStorage).toEqual({
      state: 'succeeded',
      receiptId: 'receipt-team',
    });
  });

  it('resumes only retryable failures on the same operation and stable IDs', () => {
    const { databasePath } = temporaryDatabasePath();
    const prepared = prepareBootstrapOperation(databasePath);
    const failed = prepared.coordination.recordStep({
      operationId: prepared.operation.operationId,
      expectedRevision: prepared.operation.revision,
      step: 'workspace-storage',
      state: 'failed',
      failureCode: 'unavailable',
      retryable: true,
      reconciliationRequired: true,
    });
    if (!failed) throw new Error('Expected retryable failure');

    const resumed = prepared.coordination.resume(failed.operationId, failed.revision);
    expect(resumed).toMatchObject({
      operationId: prepared.operation.operationId,
      state: 'prepared',
      revision: failed.revision + 1,
      workspaceStorage: { state: 'failed' },
      ...OPERATION_INTENT,
    });
    expect(resumed?.failureStep).toBeUndefined();
    expect(resumed?.failureCode).toBeUndefined();
    expect(resumed?.retryable).toBeUndefined();

    const reconciled = prepared.coordination.recordStep({
      operationId: resumed!.operationId,
      expectedRevision: resumed!.revision,
      step: 'workspace-storage',
      state: 'succeeded',
      receiptId: 'receipt-workspace',
    });
    expect(reconciled).toMatchObject({
      operationId: prepared.operation.operationId,
      workspaceStorage: { state: 'succeeded', receiptId: 'receipt-workspace' },
      ...OPERATION_INTENT,
    });
  });

  it('stops a non-retryable failure and rejects premature commit', () => {
    const { databasePath } = temporaryDatabasePath();
    const prepared = prepareBootstrapOperation(databasePath);
    expect(
      prepared.coordination.commit(
        prepared.operation.operationId,
        prepared.operation.revision,
        prepared.setupSessionToken,
        120_000,
      ),
    ).toBeUndefined();

    const failed = prepared.coordination.recordStep({
      operationId: prepared.operation.operationId,
      expectedRevision: prepared.operation.revision,
      step: 'first-directory',
      state: 'failed',
      failureCode: 'conflict',
      retryable: false,
      reconciliationRequired: true,
    });
    if (!failed) throw new Error('Expected non-retryable failure');
    expect(prepared.coordination.resume(failed.operationId, failed.revision)).toBeUndefined();
    expect(prepared.security.readBootstrap().state).toBe('configuring');
  });

  it('atomically commits the operation, ready state, authority grant, setup shutdown, and audits', () => {
    const { databasePath } = temporaryDatabasePath();
    const prepared = prepareBootstrapOperation(databasePath);
    const readyToCommit = succeedMandatorySteps(
      prepared.coordination,
      prepared.operation.operationId,
      prepared.operation.revision,
    );

    const committed = prepared.coordination.commit(
      readyToCommit.operationId,
      readyToCommit.revision,
      prepared.setupSessionToken,
      120_000,
    );
    expect(committed).toMatchObject({
      operation: {
        state: 'committed',
        revision: readyToCommit.revision + 1,
        reconciliationRequired: false,
        committedAt: FIXED_NOW.toISOString(),
      },
      normalSession: {
        session: {
          principalId: OPERATION_INTENT.principalId,
          issuedAt: FIXED_NOW.toISOString(),
        },
      },
    });
    expect(committed?.normalSession.token).not.toContain(OPERATION_INTENT.principalId);
    expect(committed?.recoveryCode).toMatch(/^[A-Za-z0-9_-]{40,}$/);
    expect(committed?.recoveryCode).not.toContain(OPERATION_INTENT.principalId);
    expect(readFileSync(databasePath).toString('latin1')).not.toContain(committed!.recoveryCode);
    expect(prepared.security.lookupNormalSession(committed!.normalSession.token)).toEqual(
      committed!.normalSession.session,
    );
    expect(prepared.security.readBootstrap()).toMatchObject({ state: 'ready' });
    expect(prepared.security.canManageStorage(OPERATION_INTENT.principalId)).toBe(true);
    expect(prepared.security.lookupSetupSession(prepared.setupSessionToken)).toBeUndefined();
    expect(
      prepared.store
        .transaction(transaction => transaction.listAuditEvents())
        .map(event => event.type),
    ).toEqual(
      expect.arrayContaining([
        'bootstrap-operation-committed',
        'bootstrap-state-changed',
        'permission-granted',
        'setup-session-revoked',
        'recovery-issued',
      ]),
    );

    expect(
      prepared.coordination.commit(
        readyToCommit.operationId,
        readyToCommit.revision,
        prepared.setupSessionToken,
        120_000,
      ),
    ).toBeUndefined();
    expect(
      prepared.coordination.resume(committed!.operation.operationId, committed!.operation.revision),
    ).toBeUndefined();
    expect(prepared.security.transitionBootstrap(3, 'storage-error')).toBeUndefined();
  });

  it('rolls back every local completion effect when a safe audit insert fails', () => {
    const { databasePath } = temporaryDatabasePath();
    const prepared = prepareBootstrapOperation(databasePath);
    const readyToCommit = succeedMandatorySteps(
      prepared.coordination,
      prepared.operation.operationId,
      prepared.operation.revision,
    );
    const duplicateEventId = prepared.store.transaction(
      transaction => transaction.listAuditEvents()[0]!.eventId,
    );

    expect(() =>
      prepared.store.transaction(transaction =>
        transaction.commitBootstrapOperation({
          operationId: readyToCommit.operationId,
          expectedRevision: readyToCommit.revision,
          setupSessionTokenDigest: prepared.tokens.digest(prepared.setupSessionToken),
          normalSession: {
            sessionId: 'session-atomic-rollback',
            principalId: OPERATION_INTENT.principalId,
            tokenDigest: prepared.tokens.digest('normal-session-atomic-rollback'),
            issuedAt: FIXED_NOW.toISOString(),
            expiresAt: new Date(FIXED_NOW.getTime() + 120_000).toISOString(),
          },
          recoveryCredential: {
            recoveryId: 'recovery-atomic-rollback',
            principalId: OPERATION_INTENT.principalId,
            tokenDigest: prepared.tokens.digest('recovery-code-atomic-rollback'),
            issuedAt: FIXED_NOW.toISOString(),
          },
          handoffSecretReference: { secretId: 'secret-atomic-rollback' },
          handoffLookupDigest: prepared.tokens.digest(prepared.setupSessionToken),
          committedAt: FIXED_NOW.toISOString(),
          audits: {
            permission: audit(duplicateEventId, 'permission-granted'),
            operation: audit('audit-commit-operation', 'bootstrap-operation-committed'),
            bootstrap: audit('audit-commit-bootstrap', 'bootstrap-state-changed'),
            setupSession: audit('audit-commit-setup', 'setup-session-revoked'),
            normalSession: audit('audit-commit-session', 'session-issued'),
            recovery: audit('audit-commit-recovery', 'recovery-issued'),
          },
        }),
      ),
    ).toThrow();

    expect(prepared.coordination.read(readyToCommit.operationId)).toEqual(readyToCommit);
    expect(prepared.security.readBootstrap().state).toBe('configuring');
    expect(prepared.security.canManageStorage(OPERATION_INTENT.principalId)).toBe(false);
    expect(prepared.security.lookupSetupSession(prepared.setupSessionToken)).toBeDefined();
    expect(prepared.security.lookupNormalSession('normal-session-atomic-rollback')).toBeUndefined();
    expect(
      prepared.store
        .transaction(transaction => transaction.listAuditEvents())
        .map(event => event.type),
    ).not.toContain('bootstrap-operation-committed');
  });

  it('persists only digests, canonical intent, safe receipts, and safe errors', () => {
    const { databasePath } = temporaryDatabasePath();
    const prepared = prepareBootstrapOperation(databasePath);
    const providerCredential = 'provider-credential-plaintext';
    const providerResponse = `{"token":"${providerCredential}"}`;
    let errorText = '';
    try {
      prepared.coordination.recordStep({
        operationId: prepared.operation.operationId,
        expectedRevision: prepared.operation.revision,
        step: 'team-storage',
        state: 'failed',
        receiptId: providerResponse,
        failureCode: 'internal',
        retryable: false,
        reconciliationRequired: true,
      });
    } catch (error) {
      errorText = error instanceof Error ? error.message : String(error);
    }

    const operation = prepared.coordination.read(prepared.operation.operationId);
    const audits = prepared.store.transaction(transaction => transaction.listAuditEvents());
    const databaseBytes = readFileSync(databasePath).toString('latin1');
    const persistedViews = JSON.stringify({ operation, audits, errorText });
    for (const plaintext of [
      IDEMPOTENCY_KEY,
      prepared.setupSessionToken,
      providerCredential,
      providerResponse,
    ]) {
      expect(databaseBytes).not.toContain(plaintext);
      expect(persistedViews).not.toContain(plaintext);
    }
    expect(errorText).toBe('Bootstrap coordination receipt is invalid');
    expect(JSON.stringify(operation)).not.toContain('metadata');
    expect(operation?.idempotencyKeyDigest).not.toBe(IDEMPOTENCY_KEY);
  });

  it('fails closed for unsupported schema versions', () => {
    const { databasePath } = temporaryDatabasePath();
    const database = new DatabaseSync(databasePath);
    database.exec('PRAGMA user_version = 999');
    database.close();

    expect(() => new SqliteControlStore({ databasePath })).toThrow(ControlStoreUnavailableError);
  });

  it('migrates the prior schema forward transactionally', () => {
    const { databasePath } = temporaryDatabasePath();
    const initial = openStore(databasePath);
    initial.close();
    const prior = new DatabaseSync(databasePath);
    prior.exec(`
      DROP TABLE team_member_mutation_lease;
      DROP TABLE terminal_session_handoff;
      DROP TABLE invitation_security;
      DROP TABLE recovery_credential;
      DROP TABLE bootstrap_storage_binding;
      DROP TABLE bootstrap_operation;
      DROP TABLE storage_configuration;
      ALTER TABLE encrypted_secret DROP COLUMN revision;
      PRAGMA user_version = 1;
    `);
    prior.close();

    const migrated = openStore(databasePath);
    migrated.close();
    const verification = new DatabaseSync(databasePath);
    const version = verification.prepare('PRAGMA user_version').get() as {
      user_version: number | bigint;
    };
    const columns = verification.prepare('PRAGMA table_info(encrypted_secret)').all() as Array<{
      name: string;
    }>;
    const configurationTable = verification
      .prepare(
        `SELECT name FROM sqlite_master
         WHERE type = 'table' AND name = 'storage_configuration'`,
      )
      .get();
    verification.close();

    expect(Number(version.user_version)).toBe(ADMIN_CONTROL_SCHEMA_VERSION);
    expect(columns.map(column => column.name)).toContain('revision');
    expect(configurationTable).toBeDefined();
  });

  it('applies the bootstrap-operation migration once from schema version 2', () => {
    const { databasePath } = temporaryDatabasePath();
    const initial = openStore(databasePath);
    initial.close();
    const prior = new DatabaseSync(databasePath);
    prior.exec(`
      DROP TABLE team_member_mutation_lease;
      DROP TABLE terminal_session_handoff;
      DROP TABLE invitation_security;
      DROP TABLE recovery_credential;
      DROP TABLE bootstrap_storage_binding;
      DROP TABLE bootstrap_operation;
      PRAGMA user_version = 2;
    `);
    prior.close();

    const migrated = openStore(databasePath);
    migrated.close();
    const verification = new DatabaseSync(databasePath);
    const version = verification.prepare('PRAGMA user_version').get() as {
      user_version: number | bigint;
    };
    const columns = verification.prepare('PRAGMA table_info(bootstrap_operation)').all() as Array<{
      name: string;
    }>;
    verification.close();

    expect(Number(version.user_version)).toBe(ADMIN_CONTROL_SCHEMA_VERSION);
    expect(columns.map(column => column.name)).toEqual(
      expect.arrayContaining([
        'operation_id',
        'idempotency_key_digest',
        'request_fingerprint',
        'revision',
        'committed_at',
      ]),
    );
  });

  it('adds the invitation-security table when migrating schema version 6', () => {
    const { databasePath } = temporaryDatabasePath();
    const initial = openStore(databasePath);
    initial.close();
    const prior = new DatabaseSync(databasePath);
    prior.exec(`
      DROP TABLE team_member_mutation_lease;
      DROP TABLE terminal_session_handoff;
      DROP TABLE invitation_security;
      PRAGMA user_version = 6;
    `);
    prior.close();

    const migrated = openStore(databasePath);
    migrated.close();
    const verification = new DatabaseSync(databasePath);
    const version = verification.prepare('PRAGMA user_version').get() as {
      user_version: number | bigint;
    };
    const columns = verification.prepare('PRAGMA table_info(invitation_security)').all() as Array<{
      name: string;
    }>;
    verification.close();

    expect(Number(version.user_version)).toBe(ADMIN_CONTROL_SCHEMA_VERSION);
    expect(columns.map(column => column.name)).toEqual(
      expect.arrayContaining([
        'invite_id',
        'prospective_user_id',
        'code_digest',
        'status',
        'revision',
      ]),
    );
  });

  it('adds the terminal-session handoff table when migrating schema version 7', () => {
    const { databasePath } = temporaryDatabasePath();
    const initial = openStore(databasePath);
    initial.close();
    const prior = new DatabaseSync(databasePath);
    prior.exec(`
      DROP TABLE team_member_mutation_lease;
      DROP TABLE terminal_session_handoff;
      PRAGMA user_version = 7;
    `);
    prior.close();

    const migrated = openStore(databasePath);
    migrated.close();
    const verification = new DatabaseSync(databasePath);
    const version = verification.prepare('PRAGMA user_version').get() as {
      user_version: number | bigint;
    };
    const columns = verification
      .prepare('PRAGMA table_info(terminal_session_handoff)')
      .all() as Array<{ name: string }>;
    verification.close();

    expect(Number(version.user_version)).toBe(ADMIN_CONTROL_SCHEMA_VERSION);
    expect(columns.map(column => column.name)).toEqual(
      expect.arrayContaining([
        'kind',
        'lookup_digest',
        'subject_id',
        'secret_id',
        'normal_session_id',
        'recovery_id',
      ]),
    );
  });

  it('adds the Team member mutation lease table when migrating schema version 8', () => {
    const { databasePath } = temporaryDatabasePath();
    const initial = openStore(databasePath);
    initial.close();
    const prior = new DatabaseSync(databasePath);
    prior.exec(`
      DROP TABLE team_member_mutation_lease;
      PRAGMA user_version = 8;
    `);
    prior.close();

    const migrated = openStore(databasePath);
    migrated.close();
    const verification = new DatabaseSync(databasePath);
    const version = verification.prepare('PRAGMA user_version').get() as {
      user_version: number | bigint;
    };
    const columns = verification
      .prepare('PRAGMA table_info(team_member_mutation_lease)')
      .all() as Array<{ name: string }>;
    verification.close();

    expect(Number(version.user_version)).toBe(ADMIN_CONTROL_SCHEMA_VERSION);
    expect(columns.map(column => column.name)).toEqual([
      'team_id',
      'holder_id',
      'acquired_at',
      'expires_at',
    ]);
  });

  it('fails closed when the bootstrap-operation schema is corrupted', () => {
    const { databasePath } = temporaryDatabasePath();
    const initial = openStore(databasePath);
    initial.close();
    const corrupted = new DatabaseSync(databasePath);
    corrupted.exec(
      'ALTER TABLE bootstrap_operation RENAME COLUMN committed_at TO unsafe_committed_at',
    );
    corrupted.close();

    expect(() => new SqliteControlStore({ databasePath })).toThrow(ControlStoreUnavailableError);
  });
});
