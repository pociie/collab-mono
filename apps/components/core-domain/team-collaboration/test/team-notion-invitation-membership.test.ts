import type { Client } from '@notionhq/client';
import { describe, expect, it } from 'vitest';
import type { TeamInvitationRedemptionClaim } from '../application/ports/inbound/team-invitation-security.js';
import type { TeamNotionPersistedResourceBinding } from '../adapters/outbound/notion/team-notion-directory-provisioner.adapter.js';
import {
  createTeamNotionInvitationMembershipComposition,
  createTeamNotionMemberAdministrationFromCredential,
} from '../composition/team/team-invitation-redemption-membership-composition.js';

interface StoredPage {
  readonly object: 'page';
  readonly id: string;
  readonly properties: Record<string, unknown>;
}

class FakeNotion {
  readonly usersId = '11111111-1111-1111-1111-111111111111';
  readonly membershipsId = '22222222-2222-2222-2222-222222222222';
  readonly queryCalls: unknown[] = [];
  readonly createCalls: unknown[] = [];
  readonly updateCalls: unknown[] = [];
  readonly pagesBySource = new Map<string, StoredPage[]>([
    [this.usersId, []],
    [this.membershipsId, []],
  ]);
  paginateNextQuery = false;
  throwAfterCreateFor: 'users' | 'memberships' | undefined;
  failCreateFor: 'users' | 'memberships' | undefined;
  queryFailure: Error | undefined;
  throwAfterUpdate = false;
  relationTarget = this.usersId;
  private nextPage = 1;

  readonly client: Client;

  constructor() {
    this.client = {
      dataSources: {
        retrieve: async (request: { data_source_id: string }) =>
          this.dataSource(request.data_source_id),
        query: async (request: {
          data_source_id: string;
          filter?: unknown;
          start_cursor?: string;
        }) => {
          this.queryCalls.push(structuredClone(request));
          if (this.queryFailure) throw this.queryFailure;
          const matches = (this.pagesBySource.get(request.data_source_id) ?? []).filter(page =>
            matchesFilter(page, request.filter),
          );
          if (this.paginateNextQuery && !request.start_cursor) {
            this.paginateNextQuery = false;
            return {
              object: 'list',
              results: [],
              has_more: true,
              next_cursor: 'cursor-2',
            };
          }
          return {
            object: 'list',
            results: matches,
            has_more: false,
            next_cursor: null,
          };
        },
      },
      pages: {
        create: async (request: {
          parent: { data_source_id: string };
          properties: Record<string, unknown>;
        }) => {
          this.createCalls.push(structuredClone(request));
          const resource = request.parent.data_source_id === this.usersId ? 'users' : 'memberships';
          if (this.failCreateFor === resource) throw new Error('provider-secret-before-write');
          const page = this.storePage(request.parent.data_source_id, request.properties);
          if (this.throwAfterCreateFor === resource) {
            this.throwAfterCreateFor = undefined;
            throw new Error('provider-secret-after-write');
          }
          return page;
        },
        update: async (request: {
          page_id: string;
          archived?: boolean;
          properties?: Record<string, unknown>;
        }) => {
          this.updateCalls.push(structuredClone(request));
          const pages = [...this.pagesBySource.values()].flat();
          const page = pages.find(candidate => candidate.id === request.page_id);
          if (!page) throw new Error('provider page unavailable');
          if (request.archived) {
            for (const [source, stored] of this.pagesBySource) {
              this.pagesBySource.set(
                source,
                stored.filter(candidate => candidate.id !== request.page_id),
              );
            }
          }
          if (request.properties) {
            Object.assign(page.properties, normalizePageProperties(request.properties));
          }
          if (this.throwAfterUpdate) {
            this.throwAfterUpdate = false;
            throw new Error('provider-secret-after-update');
          }
          return page;
        },
      },
    } as unknown as Client;
  }

  seedUser(userId: string, displayName: string): StoredPage {
    return this.storePage(this.usersId, {
      DisplayName: titleRequest(displayName),
      UserId: richTextRequest(userId),
    });
  }

  seedMembership(
    userPageId: string,
    values: {
      teamId?: string;
      userId?: string;
      role?: string;
      title?: string;
      enrolledAt?: string;
    } = {},
  ): StoredPage {
    return this.storePage(this.membershipsId, {
      UserId: titleRequest(values.userId ?? 'user-7'),
      TeamId: richTextRequest(values.teamId ?? 'team-9'),
      User: { type: 'relation', relation: [{ id: userPageId }] },
      Role: { type: 'select', select: { name: values.role ?? 'member' } },
      Title: richTextRequest(values.title ?? 'Engineer'),
      EnrolledAt: {
        type: 'date',
        date: { start: values.enrolledAt ?? '2026-07-28T01:00:00.000Z' },
      },
    });
  }

  private storePage(dataSourceId: string, requestProperties: Record<string, unknown>): StoredPage {
    const page: StoredPage = {
      object: 'page',
      id: `page-${this.nextPage++}`,
      properties: normalizePageProperties(requestProperties),
    };
    const pages = this.pagesBySource.get(dataSourceId);
    if (!pages) throw new Error('unknown data source');
    pages.push(page);
    return page;
  }

  private dataSource(dataSourceId: string): unknown {
    if (dataSourceId === this.usersId) {
      return {
        object: 'data_source',
        id: dataSourceId,
        title: [{ plain_text: 'Collab Users' }],
        parent: { type: 'database_id', database_id: 'db-users' },
        properties: {
          DisplayName: { type: 'title', title: {} },
          UserId: { type: 'rich_text', rich_text: {} },
        },
      };
    }
    if (dataSourceId === this.membershipsId) {
      return {
        object: 'data_source',
        id: dataSourceId,
        title: [{ plain_text: 'Collab Memberships' }],
        parent: { type: 'database_id', database_id: 'db-memberships' },
        properties: {
          UserId: { type: 'title', title: {} },
          TeamId: { type: 'rich_text', rich_text: {} },
          User: {
            type: 'relation',
            relation: {
              data_source_id: this.relationTarget,
              type: 'single_property',
              single_property: {},
            },
          },
          Role: {
            type: 'select',
            select: {
              options: [{ name: 'owner' }, { name: 'member' }, { name: 'observer' }],
            },
          },
          Title: { type: 'rich_text', rich_text: {} },
          EnrolledAt: { type: 'date', date: {} },
        },
      };
    }
    throw new Error('not found');
  }
}

const claim: TeamInvitationRedemptionClaim = {
  redemptionId: 'redeem-4',
  inviteId: 'invite-3',
  teamId: 'team-9',
  prospectiveUserId: 'user-7',
  displayName: 'Ada Example',
  role: 'member',
  title: 'Engineer',
  claimedAt: '2026-07-28T01:00:00.000Z',
};

describe('Team Notion claimed invitation membership collaboration', () => {
  it('creates the exact user and relation-backed membership with a redacted receipt', async () => {
    const fake = new FakeNotion();
    const collaboration = composition(fake);

    const result = await collaboration.conduct({ claim });

    expect(result).toMatchObject({
      ok: true,
      receipt: {
        version: 1,
        disposition: 'present',
        user: 'created',
        membership: 'created',
      },
    });
    expect(fake.createCalls).toHaveLength(2);
    expect(fake.queryCalls).toContainEqual(
      expect.objectContaining({
        data_source_id: fake.usersId,
        filter: { property: 'UserId', rich_text: { equals: 'user-7' } },
        page_size: 100,
      }),
    );
    expect(fake.queryCalls).toContainEqual(
      expect.objectContaining({
        data_source_id: fake.membershipsId,
        filter: {
          and: [
            { property: 'TeamId', rich_text: { equals: 'team-9' } },
            { property: 'User', relation: { contains: 'page-1' } },
          ],
        },
        page_size: 100,
      }),
    );
    expect(JSON.stringify(result)).not.toContain('Ada Example');
    expect(JSON.stringify(result)).not.toContain('Engineer');
    expect(JSON.stringify(result)).not.toContain('redeem-4');
  });

  it('matches replayed exact records and returns the same deterministic receipt', async () => {
    const fake = new FakeNotion();
    const collaboration = composition(fake);
    const first = await collaboration.conduct({ claim });
    const second = await collaboration.conduct({ claim });

    expect(second).toMatchObject({
      ok: true,
      receipt: { user: 'matched', membership: 'matched' },
    });
    expect(successReceiptId(second)).toBe(successReceiptId(first));
    expect(fake.createCalls).toHaveLength(2);
  });

  it('rejects duplicate stable users and conflicting display-name identity', async () => {
    const duplicate = new FakeNotion();
    duplicate.seedUser('user-7', 'Ada Example');
    duplicate.seedUser('user-7', 'Ada Example');
    expect(await composition(duplicate).conduct({ claim })).toEqual({
      ok: false,
      failureCode: 'conflict',
      retryable: false,
      reconciliationRequired: false,
    });

    const conflict = new FakeNotion();
    conflict.seedUser('user-7', 'Someone Else');
    expect(await composition(conflict).conduct({ claim })).toEqual({
      ok: false,
      failureCode: 'conflict',
      retryable: false,
      reconciliationRequired: false,
    });
  });

  it('rejects duplicate or conflicting exact TeamId plus User-relation memberships', async () => {
    const fake = new FakeNotion();
    const user = fake.seedUser('user-7', 'Ada Example');
    fake.seedMembership(user.id);
    fake.seedMembership(user.id);
    expect(await composition(fake).conduct({ claim })).toMatchObject({
      ok: false,
      failureCode: 'conflict',
    });

    const conflict = new FakeNotion();
    const conflictUser = conflict.seedUser('user-7', 'Ada Example');
    conflict.seedMembership(conflictUser.id, { role: 'observer' });
    expect(await composition(conflict).conduct({ claim })).toMatchObject({
      ok: false,
      failureCode: 'conflict',
    });
  });

  it('follows pagination for exact queries without arbitrary search', async () => {
    const fake = new FakeNotion();
    fake.seedUser('user-7', 'Ada Example');
    fake.paginateNextQuery = true;

    const result = await composition(fake).conduct({ claim });

    expect(result).toMatchObject({ ok: true, receipt: { user: 'matched' } });
    expect(fake.queryCalls).toContainEqual(expect.objectContaining({ start_cursor: 'cursor-2' }));
  });

  it('recovers both user and membership create calls whose outcome was uncertain', async () => {
    const userUncertain = new FakeNotion();
    userUncertain.throwAfterCreateFor = 'users';
    const userResult = await composition(userUncertain).conduct({ claim });
    expect(userResult).toMatchObject({
      ok: true,
      receipt: { user: 'reconciled', membership: 'created' },
    });

    const membershipUncertain = new FakeNotion();
    membershipUncertain.throwAfterCreateFor = 'memberships';
    const membershipResult = await composition(membershipUncertain).conduct({ claim });
    expect(membershipResult).toMatchObject({
      ok: true,
      receipt: { user: 'created', membership: 'reconciled' },
    });
  });

  it('reports partial unknown create safely and succeeds idempotently on retry', async () => {
    const fake = new FakeNotion();
    fake.failCreateFor = 'memberships';
    const partial = await composition(fake).conduct({ claim });
    expect(partial).toEqual({
      ok: false,
      failureCode: 'unknown-create-outcome',
      retryable: true,
      reconciliationRequired: true,
    });

    fake.failCreateFor = undefined;
    const retry = await composition(fake).conduct({ claim });
    expect(retry).toMatchObject({
      ok: true,
      receipt: { user: 'matched', membership: 'created' },
    });
  });

  it('fails closed on malformed bindings or relation targets', async () => {
    const missing = new FakeNotion();
    const missingResult = await composition(missing, bindings(missing).slice(0, 1)).conduct({
      claim,
    });
    expect(missingResult).toMatchObject({
      ok: false,
      failureCode: 'invalid-binding',
      reconciliationRequired: false,
    });

    const malformed = new FakeNotion();
    malformed.relationTarget = 'different-users-source';
    expect(await composition(malformed).conduct({ claim })).toMatchObject({
      ok: false,
      failureCode: 'invalid-binding',
      reconciliationRequired: false,
    });
    expect(malformed.queryCalls).toHaveLength(0);
  });

  it('never discloses provider errors and rejects owner intent before the adapter', async () => {
    const fake = new FakeNotion();
    fake.queryFailure = new Error(
      'provider token secret-token-123, https://provider.invalid/request/secret',
    );
    const unavailable = await composition(fake).conduct({ claim });
    expect(unavailable).toEqual({
      ok: false,
      failureCode: 'unavailable',
      retryable: true,
      reconciliationRequired: false,
    });
    expect(JSON.stringify(unavailable)).not.toContain('secret-token-123');
    expect(JSON.stringify(unavailable)).not.toContain('provider.invalid');

    const ownerClaim = { ...claim, role: 'owner' } as unknown as TeamInvitationRedemptionClaim;
    const owner = await composition(new FakeNotion()).conduct({ claim: ownerClaim });
    expect(owner).toEqual({
      ok: false,
      failureCode: 'invalid-input',
      retryable: false,
      reconciliationRequired: false,
    });
  });
});

describe('Team Notion member administration', () => {
  it('reads the exact team roster and recovers a lost role-update response', async () => {
    const fake = new FakeNotion();
    const owner = fake.seedUser('owner-1', 'Owner One');
    const member = fake.seedUser('member-1', 'Member One');
    fake.seedMembership(owner.id, { userId: 'owner-1', role: 'owner', title: 'Lead' });
    fake.seedMembership(member.id, { userId: 'member-1', role: 'member', title: 'Engineer' });
    fake.throwAfterUpdate = true;
    const administration = memberAdministration(fake);

    expect(await administration.list({ teamId: 'team-9', actorId: 'owner-1' })).toMatchObject({
      ok: true,
      team: {
        members: [
          { userId: 'owner-1', displayName: 'Owner One', role: 'owner', title: 'Lead' },
          { userId: 'member-1', displayName: 'Member One', role: 'member', title: 'Engineer' },
        ],
      },
    });
    const changed = await administration.changeRole({
      teamId: 'team-9',
      actorId: 'owner-1',
      userId: 'member-1',
      role: 'observer',
    });
    expect(changed).toMatchObject({ ok: true });
    expect(
      changed.ok && changed.team.members.find(item => item.userId === 'member-1'),
    ).toMatchObject({
      userId: 'member-1',
      role: 'observer',
    });
    expect(JSON.stringify(fake.updateCalls)).not.toContain('provider-secret');
  });

  it('denies non-owners and serializes concurrent sole-owner mutations', async () => {
    const fake = new FakeNotion();
    const owner = fake.seedUser('owner-1', 'Owner One');
    const member = fake.seedUser('member-1', 'Member One');
    fake.seedMembership(owner.id, { userId: 'owner-1', role: 'owner' });
    fake.seedMembership(member.id, { userId: 'member-1', role: 'member' });
    const administration = memberAdministration(fake);

    expect(
      await administration.changeRole({
        teamId: 'team-9',
        actorId: 'member-1',
        userId: 'owner-1',
        role: 'member',
      }),
    ).toEqual({ ok: false, failureCode: 'forbidden' });
    const outcomes = await Promise.all([
      administration.changeRole({
        teamId: 'team-9',
        actorId: 'owner-1',
        userId: 'owner-1',
        role: 'member',
      }),
      administration.remove({
        teamId: 'team-9',
        actorId: 'owner-1',
        userId: 'owner-1',
      }),
    ]);
    expect(outcomes).toEqual([
      { ok: false, failureCode: 'conflict' },
      { ok: false, failureCode: 'conflict' },
    ]);
    expect(fake.updateCalls).toHaveLength(0);
  });

  it('removes a member idempotently and keeps unknown providers out of this adapter', async () => {
    const fake = new FakeNotion();
    const owner = fake.seedUser('owner-1', 'Owner One');
    const member = fake.seedUser('member-1', 'Member One');
    fake.seedMembership(owner.id, { userId: 'owner-1', role: 'owner' });
    fake.seedMembership(member.id, { userId: 'member-1', role: 'member' });
    const administration = memberAdministration(fake);

    expect(
      await administration.remove({ teamId: 'team-9', actorId: 'owner-1', userId: 'member-1' }),
    ).toMatchObject({ ok: true, team: { members: [{ userId: 'owner-1' }] } });
    expect(
      await administration.remove({ teamId: 'team-9', actorId: 'owner-1', userId: 'member-1' }),
    ).toMatchObject({ ok: true, team: { members: [{ userId: 'owner-1' }] } });
    expect(fake.updateCalls).toEqual([expect.objectContaining({ archived: true })]);
  });
});

function composition(
  fake: FakeNotion,
  persisted: readonly TeamNotionPersistedResourceBinding[] = bindings(fake),
) {
  return createTeamNotionInvitationMembershipComposition({
    notion: fake.client,
    async loadResourceBindings() {
      return persisted;
    },
  });
}

function memberAdministration(fake: FakeNotion) {
  return createTeamNotionMemberAdministrationFromCredential({
    credential: 'not-a-live-provider-token',
    createClient: () => fake.client,
    async loadResourceBindings() {
      return bindings(fake);
    },
  });
}

function bindings(fake: FakeNotion): TeamNotionPersistedResourceBinding[] {
  return [
    persistedBinding('users', 'db-users', fake.usersId),
    persistedBinding('memberships', 'db-memberships', fake.membershipsId),
  ];
}

function persistedBinding(
  resource: 'users' | 'memberships',
  containerId: string,
  collectionId: string,
): TeamNotionPersistedResourceBinding {
  return {
    operationId: 'directory-operation-1',
    configurationRevision: 4,
    provider: 'notion',
    parentId: 'parent-page-1',
    binding: { resource, containerId, collectionId },
    schemaContractVersion: 'team-notion-schema-v1',
  };
}

function normalizePageProperties(properties: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(properties).map(([name, value]) => {
      const property = value as Record<string, unknown>;
      if (Array.isArray(property.title)) {
        return [
          name,
          {
            type: 'title',
            title: property.title.map(item => ({
              plain_text: requestText(item),
            })),
          },
        ];
      }
      if (Array.isArray(property.rich_text)) {
        return [
          name,
          {
            type: 'rich_text',
            rich_text: property.rich_text.map(item => ({
              plain_text: requestText(item),
            })),
          },
        ];
      }
      return [name, structuredClone(value)];
    }),
  );
}

function requestText(item: unknown): string {
  return (
    (item as { text?: { content?: string }; plain_text?: string }).text?.content ??
    (item as { plain_text?: string }).plain_text ??
    ''
  );
}

function matchesFilter(page: StoredPage, filter: unknown): boolean {
  const candidate = filter as
    | {
        and?: unknown[];
        property?: string;
        rich_text?: { equals?: string };
        relation?: { contains?: string };
        title?: { equals?: string };
      }
    | undefined;
  if (!candidate) return true;
  if (candidate.and) return candidate.and.every(item => matchesFilter(page, item));
  if (!candidate.property) return false;
  if (candidate.rich_text) {
    return richText(page, candidate.property) === candidate.rich_text.equals;
  }
  if (candidate.title) {
    return titleText(page, candidate.property) === candidate.title.equals;
  }
  if (candidate.relation) {
    const ids = (
      page.properties[candidate.property] as { relation?: Array<{ id?: string }> }
    )?.relation?.map(item => item.id);
    return ids?.includes(candidate.relation.contains) ?? false;
  }
  return false;
}

function titleText(page: StoredPage, propertyName: string): string {
  const property = page.properties[propertyName] as
    | { title?: Array<{ plain_text?: string }> }
    | undefined;
  return (property?.title ?? []).map(item => item.plain_text ?? '').join('');
}

function richText(page: StoredPage, propertyName: string): string {
  const property = page.properties[propertyName] as
    | { rich_text?: Array<{ plain_text?: string }> }
    | undefined;
  return (property?.rich_text ?? []).map(item => item.plain_text ?? '').join('');
}

function titleRequest(value: string): unknown {
  return { type: 'title', title: [{ type: 'text', text: { content: value } }] };
}

function richTextRequest(value: string): unknown {
  return {
    type: 'rich_text',
    rich_text: value ? [{ type: 'text', text: { content: value } }] : [],
  };
}

function successReceiptId(result: unknown): string | undefined {
  return (result as { receipt?: { receiptId?: string } }).receipt?.receiptId;
}
