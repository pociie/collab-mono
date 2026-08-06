import { timingSafeEqual } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { NodeInvitationCodeSecurityAdapter } from '../adapters/outbound/crypto/node-invitation-code-security.adapter.js';
import { InMemoryInvitationSecurityRepository } from '../adapters/outbound/in-memory/in-memory-invitation-security-repository.js';
import type { TeamInvitationUnavailable } from '../application/ports/inbound/team-invitation-security.js';
import type {
  InvitationSecurityAuditEvent,
  InvitationSecurityAuditPublisher,
} from '../application/ports/outbound/invitation-security-audit.js';
import {
  InvitationRedemptionUnavailableError,
  InvitationSecurityStateConflictError,
  createTeamInvitationSecurityLifecycle,
} from '../application/use-cases/invitation-security/index.js';

const issuedAt = new Date('2026-07-28T00:00:00.000Z');
const expiresAt = new Date('2026-08-04T00:00:00.000Z');

describe('Team invitation security', () => {
  it('issues codes with a fixed high-entropy shape and independent redemption IDs', async () => {
    const codes = createCodes();
    const issued = await Promise.all(Array.from({ length: 64 }, () => codes.issueCode()));
    const redemptionIds = await Promise.all(
      Array.from({ length: 64 }, () => codes.issueRedemptionId()),
    );

    expect(
      issued.every(value => /^tiv1_[A-Za-z0-9_-]{16}_[A-Za-z0-9_-]{43}$/.test(value.code)),
    ).toBe(true);
    expect(new Set(issued.map(value => value.code)).size).toBe(issued.length);
    expect(redemptionIds.every(value => /^red_[A-Za-z0-9_-]{24}$/.test(value))).toBe(true);
    expect(new Set(redemptionIds).size).toBe(redemptionIds.length);
    expect(
      redemptionIds.every(redemptionId => !issued.some(value => redemptionId.includes(value.code))),
    ).toBe(true);
  });

  it('persists only protected code state', async () => {
    const harness = createHarness();
    const issued = await harness.lifecycle.issue.conduct(issueInput());
    const [record] = harness.records.snapshot();

    expect(record).toMatchObject({
      inviteId: 'invite-1',
      teamId: 'team-1',
      prospectiveUserId: 'user-1',
      displayName: 'Invited member',
      role: 'member',
      title: 'Engineer',
      status: 'pending',
      revision: 1,
      protectedCode: {
        digestAlgorithm: 'hmac-sha256',
        keyId: 'test-key',
      },
    });
    expect(record).not.toHaveProperty('code');
    expect(record?.protectedCode.digest).not.toBe(issued.code);
    expect(JSON.stringify(record)).not.toContain(issued.code);
  });

  it('keeps member intent immutable and exposes only protected deterministic views', async () => {
    const harness = createHarness();
    await harness.lifecycle.issue.conduct(issueInput('invite-b'));
    await harness.lifecycle.issue.conduct({
      ...issueInput('invite-a'),
      issuedAt: day(1),
      expiresAt: day(8),
      prospectiveUserId: 'observer-1',
      displayName: 'Invited observer',
      role: 'observer',
      title: undefined,
    });

    await expect(harness.lifecycle.listByTeam.conduct({ teamId: 'team-1' })).resolves.toEqual({
      invitations: [
        {
          inviteId: 'invite-a',
          teamId: 'team-1',
          prospectiveUserId: 'observer-1',
          displayName: 'Invited observer',
          role: 'observer',
          title: undefined,
          status: 'pending',
          issuedAt: day(1).toISOString(),
          expiresAt: day(8).toISOString(),
          revision: 1,
        },
        {
          inviteId: 'invite-b',
          teamId: 'team-1',
          prospectiveUserId: 'user-1',
          displayName: 'Invited member',
          role: 'member',
          title: 'Engineer',
          status: 'pending',
          issuedAt: issuedAt.toISOString(),
          expiresAt: expiresAt.toISOString(),
          revision: 1,
        },
      ],
    });

    const [record] = harness.records.snapshot();
    if (!record) throw new Error('expected record');
    await expect(
      harness.records.compareAndSet(record.inviteId, record.revision, {
        ...record,
        displayName: 'Tampered',
        revision: record.revision + 1,
      }),
    ).resolves.toBe(false);

    const view = await harness.lifecycle.read.conduct({ inviteId: 'invite-a' });
    expect(view).not.toHaveProperty('protectedCode');
    expect(view).not.toHaveProperty('redemptionId');
    expect(view).not.toHaveProperty('issuedBy');
  });

  it('uses a fixed-size timing-safe comparison for matches and mismatches', async () => {
    const comparisons: Array<readonly [number, number]> = [];
    const codes = createCodes({
      timingSafeCompare(left, right) {
        comparisons.push([left.byteLength, right.byteLength]);
        return timingSafeEqual(Buffer.from(left), Buffer.from(right));
      },
    });
    const issued = await codes.issueCode();
    const changedLastCharacter = issued.code.slice(0, -1) + (issued.code.endsWith('A') ? 'B' : 'A');

    await expect(codes.matches(issued.code, issued.protectedCode)).resolves.toBe(true);
    await expect(codes.matches(changedLastCharacter, issued.protectedCode)).resolves.toBe(false);
    await expect(codes.matches('malformed', undefined)).resolves.toBe(false);
    await expect(
      codes.matches(issued.code, { ...issued.protectedCode, digest: 'malformed' }),
    ).resolves.toBe(false);

    expect(comparisons).toEqual([
      [32, 32],
      [32, 32],
      [32, 32],
      [32, 32],
    ]);
  });

  it('allows exactly one concurrent claimant and rejects replay', async () => {
    const harness = createHarness();
    const issued = await harness.lifecycle.issue.conduct(issueInput());
    const [left, right] = await Promise.all([
      harness.lifecycle.claim.conduct({ code: issued.code, claimedAt: day(1) }),
      harness.lifecycle.claim.conduct({ code: issued.code, claimedAt: day(1) }),
    ]);
    const claimedResults = [left, right].filter(result => result.outcome === 'claimed');
    const unavailableResults = [left, right].filter(result => result.outcome === 'unavailable');

    expect(claimedResults).toHaveLength(1);
    expect(unavailableResults).toEqual([genericUnavailable()]);
    expect(harness.records.snapshot()[0]).toMatchObject({
      status: 'redeeming',
      revision: 2,
    });
    expect(harness.audit.filter(event => event.action === 'claimed')).toHaveLength(1);

    const claim = claimedResults[0];
    if (!claim || claim.outcome !== 'claimed') throw new Error('expected one claim');
    await expect(
      harness.lifecycle.complete.conduct({
        redemptionId: claim.claim.redemptionId,
        redeemedAt: day(1, 1),
      }),
    ).resolves.toMatchObject({ status: 'redeemed', revision: 3 });
    await expect(
      harness.lifecycle.complete.conduct({
        redemptionId: claim.claim.redemptionId,
        redeemedAt: day(1, 2),
      }),
    ).resolves.toMatchObject({ status: 'redeemed', revision: 3 });
    await expect(
      harness.lifecycle.claim.conduct({ code: issued.code, claimedAt: day(1, 3) }),
    ).resolves.toEqual(genericUnavailable());
  });

  it('expires, revokes, and rotates without revealing validity classifications', async () => {
    const invalidHarness = createHarness();
    const invalid = await invalidHarness.lifecycle.claim.conduct({
      code: 'not-an-invitation-code',
      claimedAt: day(1),
    });

    const expiredHarness = createHarness();
    const expiring = await expiredHarness.lifecycle.issue.conduct({
      ...issueInput('expired'),
      expiresAt: day(1),
    });
    const expired = await expiredHarness.lifecycle.claim.conduct({
      code: expiring.code,
      claimedAt: day(1),
    });
    expect(expiredHarness.records.snapshot()[0]).toMatchObject({
      status: 'expired',
      revision: 2,
    });

    const revokedHarness = createHarness();
    const revocable = await revokedHarness.lifecycle.issue.conduct(issueInput('revoked'));
    await revokedHarness.lifecycle.revoke.conduct({
      inviteId: 'revoked',
      revokedAt: day(1),
      revokedBy: 'owner-1',
    });
    const revoked = await revokedHarness.lifecycle.claim.conduct({
      code: revocable.code,
      claimedAt: day(1, 1),
    });

    const rotatedHarness = createHarness();
    const original = await rotatedHarness.lifecycle.issue.conduct(issueInput('rotated'));
    const rotated = await rotatedHarness.lifecycle.rotate.conduct({
      inviteId: 'rotated',
      rotatedAt: day(1),
      expiresAt: day(8),
      rotatedBy: 'owner-1',
    });
    const oldCode = await rotatedHarness.lifecycle.claim.conduct({
      code: original.code,
      claimedAt: day(2),
    });
    const newCode = await rotatedHarness.lifecycle.claim.conduct({
      code: rotated.code,
      claimedAt: day(2),
    });

    expect([invalid, expired, revoked, oldCode].map(JSON.stringify)).toEqual(
      Array.from({ length: 4 }, () => JSON.stringify(genericUnavailable())),
    );
    expect(newCode.outcome).toBe('claimed');
    expect(JSON.stringify(invalid)).toBe(JSON.stringify(expired));
    expect(JSON.stringify(expired)).toBe(JSON.stringify(revoked));
  });

  it('reports stuck claims for resume-or-revoke without opening a second claim', async () => {
    const harness = createHarness();
    const issued = await harness.lifecycle.issue.conduct(issueInput());
    const first = await harness.lifecycle.claim.conduct({
      code: issued.code,
      claimedAt: day(1),
    });
    if (first.outcome !== 'claimed') throw new Error('expected claim');

    await expect(
      harness.lifecycle.reconcileStuck.conduct({
        evaluatedAt: day(1, 9),
        stuckAfterMs: 10 * 60 * 1_000,
      }),
    ).resolves.toEqual({ redemptions: [] });
    const stuck = await harness.lifecycle.reconcileStuck.conduct({
      evaluatedAt: day(1, 10),
      stuckAfterMs: 10 * 60 * 1_000,
    });

    expect(stuck.redemptions).toEqual([
      {
        redemptionId: first.claim.redemptionId,
        inviteId: first.claim.inviteId,
        teamId: first.claim.teamId,
        claimedAt: first.claim.claimedAt,
        recovery: 'resume_or_revoke',
      },
    ]);
    await expect(
      harness.lifecycle.resume.conduct({ redemptionId: first.claim.redemptionId }),
    ).resolves.toEqual(first);
    await expect(
      harness.lifecycle.resumeByInviteId.conduct({ inviteId: first.claim.inviteId }),
    ).resolves.toEqual(first);
    await expect(
      harness.lifecycle.claim.conduct({ code: issued.code, claimedAt: day(1, 11) }),
    ).resolves.toEqual(genericUnavailable());

    await harness.lifecycle.revoke.conduct({
      inviteId: 'invite-1',
      revokedAt: day(1, 12),
      revokedBy: 'owner-1',
    });
    await expect(
      harness.lifecycle.resume.conduct({ redemptionId: first.claim.redemptionId }),
    ).resolves.toEqual(genericUnavailable());
    await expect(
      harness.lifecycle.complete.conduct({
        redemptionId: first.claim.redemptionId,
        redeemedAt: day(1, 13),
      }),
    ).rejects.toBeInstanceOf(InvitationRedemptionUnavailableError);
  });

  it('keeps plaintext out of records, audit evidence, receipt IDs, and errors', async () => {
    const harness = createHarness();
    const issued = await harness.lifecycle.issue.conduct(issueInput());
    const result = await harness.lifecycle.claim.conduct({
      code: issued.code,
      claimedAt: day(1),
    });
    if (result.outcome !== 'claimed') throw new Error('expected claim');

    let conflict: unknown;
    try {
      await harness.lifecycle.issue.conduct(issueInput());
    } catch (error) {
      conflict = error;
    }

    expect(conflict).toBeInstanceOf(InvitationSecurityStateConflictError);
    expect(result.claim.redemptionId).not.toContain(issued.code);
    expect(JSON.stringify(harness.records.snapshot())).not.toContain(issued.code);
    expect(JSON.stringify(harness.audit)).not.toContain(issued.code);
    expect(JSON.stringify(result)).not.toContain(issued.code);
    expect(String(conflict)).not.toContain(issued.code);
    expect(
      harness.audit.every(
        event =>
          !('code' in event) &&
          !('codePrefix' in event) &&
          !('digest' in event) &&
          !('pepper' in event),
      ),
    ).toBe(true);
  });
});

function createHarness() {
  const records = new InMemoryInvitationSecurityRepository();
  const audit: InvitationSecurityAuditEvent[] = [];
  const publisher: InvitationSecurityAuditPublisher = {
    async publish(event) {
      audit.push(event);
    },
  };
  return {
    records,
    audit,
    lifecycle: createTeamInvitationSecurityLifecycle({
      codes: createCodes(),
      records,
      audit: publisher,
    }),
  };
}

function createCodes(
  overrides: Partial<{
    timingSafeCompare: (left: Uint8Array, right: Uint8Array) => boolean;
  }> = {},
) {
  return new NodeInvitationCodeSecurityAdapter({
    keyId: 'test-key',
    pepper: new Uint8Array(32).fill(7),
    ...overrides,
  });
}

function issueInput(inviteId = 'invite-1') {
  return {
    inviteId,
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

function day(days: number, minutes = 0): Date {
  return new Date(issuedAt.getTime() + days * 24 * 60 * 60 * 1_000 + minutes * 60 * 1_000);
}

function genericUnavailable(): TeamInvitationUnavailable {
  return {
    outcome: 'unavailable',
    code: 'INVITATION_UNAVAILABLE',
  };
}
