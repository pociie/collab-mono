import {
  createNodeInvitationCodeSecurity,
  createTeamInvitationSecurityComposition,
} from '@collab/feature-team-collaboration/composition';
import type {
  EnsureClaimedTeamInvitationMembership,
  TeamInvitationSecurityLifecycle,
} from '@collab/feature-team-collaboration/inbound';
import { randomBytes } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SqliteControlStore } from '../../adapters/outbound/control-store/sqlite-control-store.js';
import { SqliteInvitationSecurityRepository } from '../../adapters/outbound/control-store/sqlite-invitation-security-repository.js';
import { EncryptedLocalSecretStore } from '../../adapters/outbound/secret-store/encrypted-local-secret-store.js';
import { NodeSecurityTokenService } from '../../adapters/outbound/secret-store/node-security-token-service.js';
import { AdminSecurityApplicationService } from '../../application/security-control/admin-security-application.service.js';
import { BootstrapCoordinationService } from '../../application/security-control/bootstrap-coordination.service.js';
import type { InvitationRedemptionRateLimit } from '../../application/security-control/invitation-redemption-rate-limiter.js';
import { InvitationRedemptionService } from '../../application/security-control/invitation-redemption.service.js';
import { InvitationSessionHandoffService } from '../../application/security-control/invitation-session-handoff.service.js';
import { SecurityControlService } from '../../application/security-control/security-control.service.js';
import type { TeamSecurityDirectory } from '../../application/security-control/ports/team-security-directory.js';
import {
  createAdminSecurityControlComposition,
  type AdminSecurityControlComposition,
} from './security-control.composition.js';

const NOW = new Date('2026-08-05T09:00:00.000Z');
const INVITATION_PEPPER = new Uint8Array(32).fill(47);
const directories: string[] = [];
const closeables: Array<{ close(): void }> = [];

afterEach(() => {
  while (closeables.length > 0) closeables.pop()?.close();
  while (directories.length > 0) rmSync(directories.pop()!, { recursive: true, force: true });
});

describe('terminal session handoff durability', () => {
  it('recovers the exact bootstrap session and recovery code after commit response loss', async () => {
    const { databasePath, key } = database();
    const first = adminComposition(databasePath, key);
    const claimed = first.application.claimBootstrap('bootstrap-token');
    if (claimed.outcome !== 'claimed') throw new Error('expected bootstrap claim');
    const configured = first.storageSecurityControl?.initializeConfiguration({
      expectedRevision: 0,
      provider: 'notion',
      resourceKind: 'notion-parent',
      resourceId: 'disposable-parent',
      credential: 'provider-credential-plaintext',
      actorId: 'bootstrap-setup',
    });
    if (!configured) throw new Error('expected storage configuration');

    const prepared = first.bootstrapCoordination.prepare({
      setupSessionToken: claimed.setupToken,
      idempotencyKey: '0123456789abcdef012345',
      intent: {
        principalId: 'principal-first',
        principalDisplayName: 'First Administrator',
        teamId: 'team-first',
        teamName: 'First Team',
        teamHandle: 'first-team',
        projectId: 'project-first',
        projectName: 'First Project',
        storageProvider: 'notion',
        workAreaIds: ['planning'],
        storageConfigurationRevision: configured.configuration.revision,
        storageSecretId: configured.secret.secretId,
      },
    });
    if (prepared.outcome !== 'created') throw new Error('expected prepared operation');
    let operation = prepared.operation;
    for (const [step, receiptId] of [
      ['team-storage', 'receipt-team'],
      ['workspace-storage', 'receipt-workspace'],
      ['first-directory', 'receipt-directory'],
    ] as const) {
      const updated = first.bootstrapCoordination.recordStep({
        operationId: operation.operationId,
        expectedRevision: operation.revision,
        step,
        state: 'succeeded',
        receiptId,
      });
      if (!updated) throw new Error(`expected ${step} receipt`);
      operation = updated;
    }
    first.controlStore.transaction(transaction =>
      transaction.persistBootstrapStorageBinding({
        binding: {
          operationId: operation.operationId,
          configurationRevision: configured.configuration.revision,
          provider: 'notion',
          parentId: 'disposable-parent',
          resource: 'teams',
          containerId: 'database-teams',
          collectionId: 'data-source-teams',
          schemaContractVersion: 'team-notion-schema-v1',
          createdAt: NOW.toISOString(),
        },
        audit: {
          eventId: 'audit-binding',
          type: 'storage-binding-saved',
          occurredAt: NOW.toISOString(),
        },
      }),
    );

    const committed = await first.application.completeBootstrap(
      claimed.setupToken,
      operation.operationId,
      operation.revision,
    );
    if (committed.outcome !== 'committed') throw new Error('expected bootstrap commit');
    first.close();
    closeables.splice(closeables.indexOf(first), 1);

    const restarted = adminComposition(databasePath, key);
    const recovered = await restarted.application.completeBootstrap(
      claimed.setupToken,
      operation.operationId,
      operation.revision,
    );

    expect(recovered).toEqual(committed);
    expect(restarted.securityControl.readBootstrap()).toMatchObject({ state: 'ready' });
    expect(restarted.securityControl.lookupSetupSession(claimed.setupToken)).toBeUndefined();
    expect(restarted.securityControl.canManageStorage('principal-first')).toBe(true);
    expect(restarted.storageSecurityControl?.readConfiguration()).toEqual(configured.configuration);
    expect(restarted.storageSecurityControl?.resolveCredential(configured.secret.secretId)).toBe(
      'provider-credential-plaintext',
    );
    expect(
      restarted.controlStore.transaction(transaction =>
        transaction.listBootstrapStorageBindings(configured.configuration.revision),
      ),
    ).toHaveLength(1);
    expect(restarted.bootstrapCoordination.read(operation.operationId)).toMatchObject({
      state: 'committed',
      teamStorage: { receiptId: 'receipt-team' },
      workspaceStorage: { receiptId: 'receipt-workspace' },
      firstDirectory: { receiptId: 'receipt-directory' },
    });
    if (recovered.outcome !== 'committed') throw new Error('expected recovered handoff');
    expect(await restarted.application.readSession(recovered.session.token)).toMatchObject({
      authenticated: true,
      user: { userId: 'principal-first' },
    });
    const bytes = readFileSync(databasePath).toString('latin1');
    expect(bytes).not.toContain(recovered.session.token);
    expect(bytes).not.toContain(recovered.recoveryCode);
    expect(bytes).not.toContain('provider-credential-plaintext');
  });

  it('resumes a prepared invitation handoff after completion failure and restart', async () => {
    const { databasePath, key } = database();
    const issuer = invitationHarness(databasePath, key);
    const issued = await issueInvitation(issuer.lifecycle, 'invite-fault');
    issuer.close();
    closeables.splice(closeables.indexOf(issuer), 1);

    const failing = invitationHarness(databasePath, key, { failCompletion: true });
    await expect(failing.service.redeem(issued.code, 'client-a')).resolves.toEqual({
      outcome: 'failed',
    });
    expect(await failing.lifecycle.read.conduct({ inviteId: 'invite-fault' })).toMatchObject({
      status: 'redeeming',
    });
    failing.close();
    closeables.splice(closeables.indexOf(failing), 1);

    const restarted = invitationHarness(databasePath, key);
    const recovered = await restarted.service.redeem(issued.code, 'client-a');
    expect(recovered).toMatchObject({ outcome: 'accepted' });
    expect(await restarted.lifecycle.read.conduct({ inviteId: 'invite-fault' })).toMatchObject({
      status: 'redeemed',
    });
    expect(activeSessionCount(databasePath, 'user-1')).toBe(1);
  });

  it('recovers after invitation completion when session projection fails before delivery', async () => {
    const { databasePath, key } = database();
    const issuer = invitationHarness(databasePath, key);
    const issued = await issueInvitation(issuer.lifecycle, 'invite-session-projection-fault');
    issuer.close();
    closeables.splice(closeables.indexOf(issuer), 1);

    const failing = invitationHarness(databasePath, key, { failSessionRead: true });
    await expect(failing.service.redeem(issued.code, 'client-a')).resolves.toEqual({
      outcome: 'failed',
    });
    expect(
      await failing.lifecycle.read.conduct({ inviteId: 'invite-session-projection-fault' }),
    ).toMatchObject({ status: 'redeemed' });
    failing.close();
    closeables.splice(closeables.indexOf(failing), 1);

    const restarted = invitationHarness(databasePath, key);
    await expect(restarted.service.redeem(issued.code, 'client-a')).resolves.toMatchObject({
      outcome: 'accepted',
    });
    expect(activeSessionCount(databasePath, 'user-1')).toBe(1);
  });

  it('returns one logical invitation handoff across response loss, restart, and concurrency', async () => {
    const { databasePath, key } = database();
    const issuer = invitationHarness(databasePath, key);
    const firstCode = await issueInvitation(issuer.lifecycle, 'invite-response-loss');
    const concurrentCode = await issueInvitation(issuer.lifecycle, 'invite-concurrent', 'user-2');
    issuer.close();
    closeables.splice(closeables.indexOf(issuer), 1);

    const first = invitationHarness(databasePath, key);
    const delivered = await first.service.redeem(firstCode.code, 'client-a');
    if (delivered.outcome !== 'accepted') throw new Error('expected accepted invitation');
    first.close();
    closeables.splice(closeables.indexOf(first), 1);

    const restarted = invitationHarness(databasePath, key);
    const replayed = await restarted.service.redeem(firstCode.code, 'client-a');
    expect(replayed).toEqual(delivered);
    await expect(restarted.service.redeem(firstCode.code, 'client-other')).resolves.toEqual({
      outcome: 'failed',
    });
    expect(activeSessionCount(databasePath, 'user-1')).toBe(1);
    restarted.close();
    closeables.splice(closeables.indexOf(restarted), 1);

    const membership = vi.fn<EnsureClaimedTeamInvitationMembership['conduct']>(async () => ({
      ok: true,
      receipt: {
        version: 1,
        receiptId: 'team-invitation-membership-v1-safe',
        disposition: 'present',
        user: 'matched',
        membership: 'matched',
      },
    }));
    const left = invitationHarness(databasePath, key, { membership });
    const right = invitationHarness(databasePath, key, { membership });
    const outcomes = await Promise.all([
      left.service.redeem(concurrentCode.code, 'client-left'),
      right.service.redeem(concurrentCode.code, 'client-right'),
    ]);

    expect(outcomes.filter(result => result.outcome === 'accepted')).toHaveLength(1);
    expect(outcomes.filter(result => result.outcome === 'failed')).toEqual([{ outcome: 'failed' }]);
    expect(membership).toHaveBeenCalledTimes(1);
    expect(activeSessionCount(databasePath, 'user-1')).toBe(1);
    expect(activeSessionCount(databasePath, 'user-2')).toBe(1);
    const bytes = readFileSync(databasePath).toString('latin1');
    expect(bytes).not.toContain(firstCode.code);
    expect(bytes).not.toContain(concurrentCode.code);
    for (const result of outcomes) {
      if (result.outcome === 'accepted') expect(bytes).not.toContain(result.session.token);
    }
  });
});

function adminComposition(databasePath: string, key: string): AdminSecurityControlComposition {
  const composition = createAdminSecurityControlComposition(
    {
      databasePath,
      authMode: 'session',
      trustedOrigins: ['https://admin.example'],
      secureCookies: true,
      setupSessionTtlMs: 60_000,
      normalSessionTtlMs: 120_000,
      bootstrapToken: 'bootstrap-token',
      secretStore: {
        activeKeyVersion: 1,
        readableKeyVersions: [1],
        environment: { COLLAB_CONTROL_SECRET_KEY_V1: key },
      },
      now: () => NOW,
    },
    teams(),
  );
  closeables.push(composition);
  return composition;
}

function invitationHarness(
  databasePath: string,
  key: string,
  options: {
    readonly failCompletion?: boolean;
    readonly failSessionRead?: boolean;
    readonly membership?: EnsureClaimedTeamInvitationMembership['conduct'];
  } = {},
) {
  const store = new SqliteControlStore({ databasePath });
  const secrets = EncryptedLocalSecretStore.fromEnvironment({
    databasePath,
    environment: { COLLAB_CONTROL_SECRET_KEY_V1: key },
    now: () => NOW,
  });
  const records = new SqliteInvitationSecurityRepository({ databasePath });
  const tokens = new NodeSecurityTokenService();
  const security = new SecurityControlService(store, tokens, () => NOW);
  const bootstrap = new BootstrapCoordinationService(store, tokens, () => NOW, secrets);
  const application = new AdminSecurityApplicationService(
    security,
    bootstrap,
    store,
    teams(),
    60_000,
    120_000,
    'invitation',
  );
  const durableLifecycle = createTeamInvitationSecurityComposition({
    codes: createNodeInvitationCodeSecurity({
      keyId: 'invitation-v1',
      pepper: INVITATION_PEPPER,
    }),
    records,
    audit: { async publish() {} },
  });
  const lifecycle: TeamInvitationSecurityLifecycle = options.failCompletion
    ? {
        ...durableLifecycle,
        complete: {
          async conduct() {
            throw new Error('fault-after-handoff-before-completion');
          },
        },
      }
    : durableLifecycle;
  const membership: EnsureClaimedTeamInvitationMembership = {
    conduct:
      options.membership ??
      (async () => ({
        ok: true,
        receipt: {
          version: 1,
          receiptId: 'team-invitation-membership-v1-safe',
          disposition: 'present',
          user: 'matched',
          membership: 'matched',
        },
      })),
  };
  const handoffs = new InvitationSessionHandoffService(store, secrets, tokens, 120_000, () => NOW);
  const rateLimit: InvitationRedemptionRateLimit = { consume: () => true };
  const service = new InvitationRedemptionService(
    lifecycle,
    membership,
    options.failSessionRead
      ? ({
          async readSession() {
            return { authenticated: false as const };
          },
        } as unknown as AdminSecurityApplicationService)
      : application,
    handoffs,
    rateLimit,
    () => NOW,
  );
  const harness = {
    lifecycle: durableLifecycle,
    service,
    close() {
      records.close();
      secrets.close();
      store.close();
    },
  };
  closeables.push(harness);
  return harness;
}

async function issueInvitation(
  lifecycle: TeamInvitationSecurityLifecycle,
  inviteId: string,
  prospectiveUserId = 'user-1',
) {
  return lifecycle.issue.conduct({
    inviteId,
    teamId: 'team-first',
    prospectiveUserId,
    displayName: 'Invited Member',
    role: 'member',
    issuedAt: NOW,
    expiresAt: new Date(NOW.getTime() + 86_400_000),
    issuedBy: 'principal-first',
  });
}

function teams(): TeamSecurityDirectory {
  return {
    async listTeams() {
      return [
        {
          teamId: 'team-first',
          projectIds: ['project-first'],
          memberships: [
            {
              principalId: 'principal-first',
              displayName: 'First Administrator',
              role: 'owner' as const,
            },
            {
              principalId: 'user-1',
              displayName: 'Invited Member',
              role: 'member' as const,
            },
            {
              principalId: 'user-2',
              displayName: 'Invited Member',
              role: 'member' as const,
            },
          ],
        },
      ];
    },
  };
}

function database(): { readonly databasePath: string; readonly key: string } {
  const directory = mkdtempSync(join(tmpdir(), 'collab-terminal-handoff-'));
  directories.push(directory);
  return {
    databasePath: join(directory, 'control.db'),
    key: randomBytes(32).toString('base64'),
  };
}

function activeSessionCount(databasePath: string, principalId: string): number {
  const database = new DatabaseSync(databasePath);
  try {
    const row = database
      .prepare(
        `SELECT count(*) AS count FROM normal_session
         WHERE principal_id = ? AND revoked_at IS NULL`,
      )
      .get(principalId) as { count: number | bigint };
    return Number(row.count);
  } finally {
    database.close();
  }
}
