import {
  createNodeInvitationCodeSecurity,
  createTeamInvitationSecurityComposition,
} from '../../../../../core-domain/team-collaboration/composition/index.js';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { NodeSecurityTokenService } from '../secret-store/node-security-token-service.js';
import { SqliteControlStore } from './sqlite-control-store.js';
import { ControlStoreInvitationSecurityAuditPublisher } from './control-store-invitation-security-audit.publisher.js';
import { SqliteInvitationSecurityRepository } from './sqlite-invitation-security-repository.js';

const opened: Array<{ close(): void }> = [];
const directories: string[] = [];
const issuedAt = new Date('2026-07-28T00:00:00.000Z');
const expiresAt = new Date('2026-08-04T00:00:00.000Z');

afterEach(() => {
  while (opened.length > 0) opened.pop()?.close();
  while (directories.length > 0) rmSync(directories.pop()!, { recursive: true, force: true });
});

describe('SqliteInvitationSecurityRepository', () => {
  it('persists protected member intent across restart and keeps one CAS winner', async () => {
    const databasePath = temporaryDatabasePath();
    const first = repository(databasePath);
    const lifecycle = createTeamInvitationSecurityComposition({
      codes: createNodeInvitationCodeSecurity({
        keyId: 'invitation-key-v1',
        pepper: new Uint8Array(32).fill(19),
      }),
      records: first,
      audit: { async publish() {} },
    });
    const issued = await lifecycle.issue.conduct(issueInput());
    first.close();
    opened.splice(opened.indexOf(first), 1);

    const restarted = repository(databasePath);
    const record = await restarted.findByInviteId('invite-1');
    expect(record).toMatchObject({
      prospectiveUserId: 'user-1',
      displayName: 'Invited member',
      role: 'member',
      title: 'Engineer',
      status: 'pending',
      revision: 1,
    });
    expect(JSON.stringify(record)).not.toContain(issued.code);

    if (!record) throw new Error('expected invitation');
    const [left, right] = await Promise.all([
      restarted.compareAndSet(record.inviteId, record.revision, {
        ...record,
        status: 'revoked',
        revokedAt: new Date('2026-07-29T00:00:00.000Z'),
        revokedBy: 'owner-1',
        revision: 2,
      }),
      restarted.compareAndSet(record.inviteId, record.revision, {
        ...record,
        status: 'redeeming',
        redemptionId: 'redemption-1',
        claimedAt: new Date('2026-07-29T00:00:00.000Z'),
        revision: 2,
      }),
    ]);
    expect([left, right].filter(Boolean)).toHaveLength(1);
    await expect(restarted.listByTeam('team-1')).resolves.toHaveLength(1);
  });

  it('rejects immutable member retargeting and publishes protected audit evidence', async () => {
    const databasePath = temporaryDatabasePath();
    const records = repository(databasePath);
    const controlStore = control(databasePath);
    const tokens = new NodeSecurityTokenService();
    const lifecycle = createTeamInvitationSecurityComposition({
      codes: createNodeInvitationCodeSecurity({
        keyId: 'invitation-key-v1',
        pepper: new Uint8Array(32).fill(23),
      }),
      records,
      audit: new ControlStoreInvitationSecurityAuditPublisher({
        store: controlStore,
        issueEventId: () => tokens.issueIdentifier('audit'),
      }),
    });

    const issued = await lifecycle.issue.conduct(issueInput());
    const record = await records.findByInviteId('invite-1');
    if (!record) throw new Error('expected invitation');
    await expect(
      records.compareAndSet(record.inviteId, record.revision, {
        ...record,
        prospectiveUserId: 'attacker',
        revision: 2,
      }),
    ).resolves.toBe(false);

    await lifecycle.claim.conduct({
      code: issued.code,
      claimedAt: new Date('2026-07-29T00:00:00.000Z'),
    });
    const events = controlStore.transaction(transaction => transaction.listAuditEvents());
    expect(events.map(event => event.type)).toEqual(['invitation-issued', 'invitation-claimed']);
    expect(JSON.stringify(events)).not.toContain(issued.code);
    expect(JSON.stringify(events)).not.toContain(record.protectedCode.digest);
    expect(JSON.stringify(events)).not.toContain(record.protectedCode.codePrefix);
  });
});

function repository(databasePath: string): SqliteInvitationSecurityRepository {
  const value = new SqliteInvitationSecurityRepository({ databasePath });
  opened.push(value);
  return value;
}

function control(databasePath: string): SqliteControlStore {
  const value = new SqliteControlStore({ databasePath });
  opened.push(value);
  return value;
}

function temporaryDatabasePath(): string {
  const directory = mkdtempSync(join(tmpdir(), 'collab-invitation-security-'));
  directories.push(directory);
  return join(directory, 'control.db');
}

function issueInput() {
  return {
    inviteId: 'invite-1',
    teamId: 'team-1',
    prospectiveUserId: 'user-1',
    displayName: 'Invited member',
    role: 'member' as const,
    title: 'Engineer',
    issuedAt,
    expiresAt,
    issuedBy: 'owner-1',
  };
}
