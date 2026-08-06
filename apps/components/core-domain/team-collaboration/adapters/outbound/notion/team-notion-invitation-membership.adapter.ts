import type { Client } from '@notionhq/client';
import type {
  ClaimedTeamInvitationMembershipIntent,
  TeamInvitationMembershipWriteFailure,
  TeamInvitationMembershipWriteOutcome,
  TeamInvitationMembershipWriteResult,
  TeamInvitationMembershipWriter,
} from '../../../application/ports/outbound/team-invitation-membership-writer.js';
import {
  TeamMemberAdministrationStoreError,
  type TeamMemberAdministrationStore,
} from '../../../application/ports/outbound/team-member-administration-store.js';
import type { TeamMemberAdministrationSnapshot } from '../../../application/ports/inbound/team-member-administration.js';
import type { MemberRole } from '../../../domain/team/team-role.js';
import type { TeamNotionPersistedResourceBinding } from './team-notion-directory-provisioner.adapter.js';

const SCHEMA_CONTRACT_VERSION = 'team-notion-schema-v1';
const PAGE_SIZE = 100;

interface BoundDataSources {
  readonly users: {
    readonly databaseId: string;
    readonly dataSourceId: string;
  };
  readonly memberships: {
    readonly databaseId: string;
    readonly dataSourceId: string;
  };
}

interface PresentPage {
  readonly pageId: string;
  readonly outcome: TeamInvitationMembershipWriteOutcome;
}

class MembershipWriteError extends Error {
  constructor(
    readonly failure: TeamInvitationMembershipWriteFailure['failureCode'],
    readonly retryable: boolean,
    readonly reconciliationRequired: boolean,
  ) {
    super(failure);
  }
}

export interface TeamNotionInvitationMembershipWriterDependencies {
  readonly notion: Client;
  loadResourceBindings(): Promise<readonly TeamNotionPersistedResourceBinding[]>;
}

/**
 * Provider adapter for the protected claim-to-membership collaboration.
 * It never discovers resources, matches display names, or retains claim data.
 */
export class TeamNotionInvitationMembershipWriter
  implements TeamInvitationMembershipWriter, TeamMemberAdministrationStore
{
  constructor(private readonly dependencies: TeamNotionInvitationMembershipWriterDependencies) {}

  async ensurePresent(
    intent: ClaimedTeamInvitationMembershipIntent,
  ): Promise<TeamInvitationMembershipWriteResult> {
    let mutationOccurred = false;
    try {
      const bound = await this.resolveBindings();
      await this.validateSchemas(bound);

      const user = await this.ensureUser(bound.users.dataSourceId, intent);
      mutationOccurred = user.outcome !== 'matched';
      const membership = await this.ensureMembership(
        bound.memberships.dataSourceId,
        user.pageId,
        intent,
        mutationOccurred,
      );
      return {
        ok: true,
        user: user.outcome,
        membership: membership.outcome,
      };
    } catch (error) {
      if (error instanceof MembershipWriteError) {
        return {
          ok: false,
          failureCode: error.failure,
          retryable: error.retryable,
          reconciliationRequired: error.reconciliationRequired || mutationOccurred,
        };
      }
      return {
        ok: false,
        failureCode: 'unavailable',
        retryable: true,
        reconciliationRequired: mutationOccurred,
      };
    }
  }

  async readTeam(teamId: string): Promise<TeamMemberAdministrationSnapshot | undefined> {
    try {
      const bound = await this.resolveBindings();
      await this.validateSchemas(bound);
      const membershipPages = await queryExactPages(
        this.dependencies.notion,
        bound.memberships.dataSourceId,
        { property: 'TeamId', rich_text: { equals: teamId } },
      );
      if (membershipPages.length === 0) return undefined;

      const members = await Promise.all(
        membershipPages.map(async page => {
          const userId = titleOf(page, 'UserId');
          const role = selectOf(page, 'Role');
          const enrolledAt = dateOf(page, 'EnrolledAt');
          if (
            !userId ||
            !memberRole(role) ||
            !enrolledAt ||
            Number.isNaN(new Date(enrolledAt).valueOf())
          ) {
            throw new TeamMemberAdministrationStoreError('conflict');
          }
          const users = await queryExactPages(this.dependencies.notion, bound.users.dataSourceId, {
            property: 'UserId',
            rich_text: { equals: userId },
          });
          if (users.length !== 1) throw new TeamMemberAdministrationStoreError('conflict');
          const displayName = titleOf(users[0], 'DisplayName');
          if (!displayName) throw new TeamMemberAdministrationStoreError('conflict');
          const title = richTextOf(page, 'Title');
          return {
            userId,
            displayName,
            ...(title ? { title } : {}),
            role,
            enrolledAt: new Date(enrolledAt),
          };
        }),
      );
      if (new Set(members.map(member => member.userId)).size !== members.length) {
        throw new TeamMemberAdministrationStoreError('conflict');
      }
      return { teamId, members };
    } catch (error) {
      throw memberAdministrationError(error);
    }
  }

  async updateRole(teamId: string, userId: string, role: MemberRole): Promise<void> {
    try {
      const bound = await this.resolveBindings();
      await this.validateSchemas(bound);
      const query = () =>
        queryExactPages(this.dependencies.notion, bound.memberships.dataSourceId, {
          and: [
            { property: 'TeamId', rich_text: { equals: teamId } },
            { property: 'UserId', title: { equals: userId } },
          ],
        });
      const existing = await query();
      if (existing.length !== 1) {
        throw new TeamMemberAdministrationStoreError(
          existing.length === 0 ? 'unavailable' : 'conflict',
        );
      }
      if (selectOf(existing[0], 'Role') === role) return;
      const pageId = idOf(existing[0]);
      if (!pageId) throw new TeamMemberAdministrationStoreError('conflict');
      try {
        await this.dependencies.notion.pages.update({
          page_id: pageId,
          properties: {
            Role: { type: 'select', select: { name: role } },
          },
        });
      } catch {
        // A lost provider response is recovered only by an exact re-read.
      }
      const verified = await query();
      if (verified.length !== 1 || selectOf(verified[0], 'Role') !== role) {
        throw new TeamMemberAdministrationStoreError('unavailable');
      }
    } catch (error) {
      throw memberAdministrationError(error);
    }
  }

  async removeMember(teamId: string, userId: string): Promise<void> {
    try {
      const bound = await this.resolveBindings();
      await this.validateSchemas(bound);
      const query = () =>
        queryExactPages(this.dependencies.notion, bound.memberships.dataSourceId, {
          and: [
            { property: 'TeamId', rich_text: { equals: teamId } },
            { property: 'UserId', title: { equals: userId } },
          ],
        });
      const existing = await query();
      if (existing.length === 0) return;
      if (existing.length !== 1) throw new TeamMemberAdministrationStoreError('conflict');
      const pageId = idOf(existing[0]);
      if (!pageId) throw new TeamMemberAdministrationStoreError('conflict');
      try {
        await this.dependencies.notion.pages.update({ page_id: pageId, archived: true });
      } catch {
        // A lost provider response is recovered only by an exact re-read.
      }
      if ((await query()).length !== 0) {
        throw new TeamMemberAdministrationStoreError('unavailable');
      }
    } catch (error) {
      throw memberAdministrationError(error);
    }
  }

  private async resolveBindings(): Promise<BoundDataSources> {
    let bindings: readonly TeamNotionPersistedResourceBinding[];
    try {
      bindings = await this.dependencies.loadResourceBindings();
    } catch {
      throw new MembershipWriteError('unavailable', true, false);
    }
    if (!Array.isArray(bindings)) {
      throw new MembershipWriteError('invalid-binding', false, false);
    }

    const users = bindings.filter(binding => binding?.binding?.resource === 'users');
    const memberships = bindings.filter(binding => binding?.binding?.resource === 'memberships');
    if (users.length !== 1 || memberships.length !== 1) {
      throw new MembershipWriteError('invalid-binding', false, false);
    }

    const user = users[0]!;
    const membership = memberships[0]!;
    if (
      !isValidPersistedBinding(user) ||
      !isValidPersistedBinding(membership) ||
      user.operationId !== membership.operationId ||
      user.configurationRevision !== membership.configurationRevision ||
      !sameNotionId(user.parentId, membership.parentId) ||
      sameNotionId(user.binding.collectionId, membership.binding.collectionId)
    ) {
      throw new MembershipWriteError('invalid-binding', false, false);
    }
    return {
      users: {
        databaseId: user.binding.containerId,
        dataSourceId: user.binding.collectionId,
      },
      memberships: {
        databaseId: membership.binding.containerId,
        dataSourceId: membership.binding.collectionId,
      },
    };
  }

  private async validateSchemas(bound: BoundDataSources): Promise<void> {
    let users: unknown;
    let memberships: unknown;
    try {
      [users, memberships] = await Promise.all([
        this.dependencies.notion.dataSources.retrieve({
          data_source_id: bound.users.dataSourceId,
        }),
        this.dependencies.notion.dataSources.retrieve({
          data_source_id: bound.memberships.dataSourceId,
        }),
      ]);
    } catch {
      throw new MembershipWriteError('unavailable', true, false);
    }
    if (
      !hasExactDataSourceIdentity(
        users,
        bound.users.dataSourceId,
        bound.users.databaseId,
        'Collab Users',
      ) ||
      !hasExactDataSourceIdentity(
        memberships,
        bound.memberships.dataSourceId,
        bound.memberships.databaseId,
        'Collab Memberships',
      ) ||
      !hasProperties(users, {
        DisplayName: 'title',
        UserId: 'rich_text',
      }) ||
      !hasProperties(memberships, {
        UserId: 'title',
        TeamId: 'rich_text',
        User: 'relation',
        Role: 'select',
        Title: 'rich_text',
        EnrolledAt: 'date',
      }) ||
      !hasMembershipRoleOptions(memberships) ||
      !hasSingleRelationTo(memberships, 'User', bound.users.dataSourceId)
    ) {
      throw new MembershipWriteError('invalid-binding', false, false);
    }
  }

  private async ensureUser(
    dataSourceId: string,
    intent: ClaimedTeamInvitationMembershipIntent,
  ): Promise<PresentPage> {
    const query = () =>
      queryExactPages(this.dependencies.notion, dataSourceId, {
        property: 'UserId',
        rich_text: { equals: intent.prospectiveUserId },
      });
    const existing = await safeQuery(query, false);
    return reconcileSingle(
      existing,
      page => userMatches(page, intent),
      async () => {
        await this.dependencies.notion.pages.create({
          parent: { type: 'data_source_id', data_source_id: dataSourceId },
          properties: {
            DisplayName: titleValue(intent.displayName),
            UserId: richTextValue(intent.prospectiveUserId),
          } as Parameters<typeof this.dependencies.notion.pages.create>[0]['properties'],
        });
      },
      query,
      false,
    );
  }

  private async ensureMembership(
    dataSourceId: string,
    userPageId: string,
    intent: ClaimedTeamInvitationMembershipIntent,
    priorMutation: boolean,
  ): Promise<PresentPage> {
    const query = () =>
      queryExactPages(this.dependencies.notion, dataSourceId, {
        and: [
          { property: 'TeamId', rich_text: { equals: intent.teamId } },
          { property: 'User', relation: { contains: userPageId } },
        ],
      });
    const existing = await safeQuery(query, priorMutation);
    return reconcileSingle(
      existing,
      page => membershipMatches(page, userPageId, intent),
      async () => {
        await this.dependencies.notion.pages.create({
          parent: { type: 'data_source_id', data_source_id: dataSourceId },
          properties: {
            UserId: titleValue(intent.prospectiveUserId),
            TeamId: richTextValue(intent.teamId),
            User: { type: 'relation', relation: [{ id: userPageId }] },
            Role: { type: 'select', select: { name: intent.role } },
            Title: richTextValue(intent.title ?? ''),
            EnrolledAt: {
              type: 'date',
              date: { start: intent.enrolledAt },
            },
          } as Parameters<typeof this.dependencies.notion.pages.create>[0]['properties'],
        });
      },
      query,
      priorMutation,
    );
  }
}

async function reconcileSingle(
  existing: readonly unknown[],
  matches: (page: unknown) => boolean,
  create: () => Promise<void>,
  requery: () => Promise<unknown[]>,
  priorMutation: boolean,
): Promise<PresentPage> {
  const present = classifyExisting(existing, matches, priorMutation);
  if (present) return present;

  let createReturned = false;
  try {
    await create();
    createReturned = true;
  } catch {
    // An interrupted provider response is not proof that the create failed.
  }

  let verified: unknown[];
  try {
    verified = await requery();
  } catch {
    throw new MembershipWriteError('unknown-create-outcome', true, true);
  }
  const recovered = classifyExisting(verified, matches, true);
  if (recovered) {
    return {
      pageId: recovered.pageId,
      outcome: createReturned ? 'created' : 'reconciled',
    };
  }
  throw new MembershipWriteError('unknown-create-outcome', true, true);
}

function classifyExisting(
  pages: readonly unknown[],
  matches: (page: unknown) => boolean,
  reconciliationRequired: boolean,
): PresentPage | undefined {
  if (pages.length > 1) {
    throw new MembershipWriteError('conflict', false, reconciliationRequired);
  }
  const page = pages[0];
  if (!page) return undefined;
  if (!matches(page)) {
    throw new MembershipWriteError('conflict', false, reconciliationRequired);
  }
  const pageId = idOf(page);
  if (!pageId) {
    throw new MembershipWriteError('conflict', false, reconciliationRequired);
  }
  return { pageId, outcome: 'matched' };
}

async function safeQuery(
  query: () => Promise<unknown[]>,
  reconciliationRequired: boolean,
): Promise<unknown[]> {
  try {
    return await query();
  } catch (error) {
    if (error instanceof MembershipWriteError) throw error;
    throw new MembershipWriteError('unavailable', true, reconciliationRequired);
  }
}

async function queryExactPages(
  notion: Client,
  dataSourceId: string,
  filter: unknown,
): Promise<unknown[]> {
  const pages: unknown[] = [];
  const seenCursors = new Set<string>();
  let cursor: string | undefined;
  do {
    const response = await notion.dataSources.query({
      data_source_id: dataSourceId,
      filter: filter as Parameters<typeof notion.dataSources.query>[0]['filter'],
      start_cursor: cursor,
      page_size: PAGE_SIZE,
    });
    pages.push(...response.results.filter(result => result.object === 'page'));
    if (!response.has_more) return pages;
    const next = response.next_cursor ?? undefined;
    if (!next || seenCursors.has(next)) {
      throw new MembershipWriteError('conflict', false, false);
    }
    seenCursors.add(next);
    cursor = next;
  } while (cursor);
  return pages;
}

function isValidPersistedBinding(binding: TeamNotionPersistedResourceBinding): boolean {
  return (
    binding.provider === 'notion' &&
    binding.schemaContractVersion === SCHEMA_CONTRACT_VERSION &&
    isNonEmpty(binding.operationId) &&
    Number.isSafeInteger(binding.configurationRevision) &&
    binding.configurationRevision >= 0 &&
    isNonEmpty(binding.parentId) &&
    isNonEmpty(binding.binding.containerId) &&
    isNonEmpty(binding.binding.collectionId)
  );
}

function hasExactDataSourceIdentity(
  resource: unknown,
  expectedId: string,
  expectedDatabaseId: string,
  expectedTitle: string,
): boolean {
  const dataSource = resource as {
    object?: string;
    id?: string;
    title?: Array<{ plain_text?: string }>;
    parent?: { type?: string; database_id?: string };
  };
  return (
    dataSource.object === 'data_source' &&
    typeof dataSource.id === 'string' &&
    sameNotionId(dataSource.id, expectedId) &&
    dataSource.parent?.type === 'database_id' &&
    typeof dataSource.parent.database_id === 'string' &&
    sameNotionId(dataSource.parent.database_id, expectedDatabaseId) &&
    (dataSource.title ?? []).map(item => item.plain_text ?? '').join('') === expectedTitle
  );
}

function hasProperties(resource: unknown, expected: Readonly<Record<string, string>>): boolean {
  const properties = (resource as { properties?: Record<string, { type?: string }> }).properties;
  return (
    !!properties &&
    Object.entries(expected).every(([name, type]) => properties[name]?.type === type)
  );
}

function hasMembershipRoleOptions(resource: unknown): boolean {
  const role = (
    resource as {
      properties?: {
        Role?: { select?: { options?: Array<{ name?: string }> } };
      };
    }
  ).properties?.Role;
  const names = new Set((role?.select?.options ?? []).map(option => option.name));
  return names.has('owner') && names.has('member') && names.has('observer');
}

function hasSingleRelationTo(
  resource: unknown,
  propertyName: string,
  expectedDataSourceId: string,
): boolean {
  const property = (
    resource as {
      properties?: Record<
        string,
        {
          relation?: {
            data_source_id?: string;
            type?: string;
            single_property?: unknown;
          };
        }
      >;
    }
  ).properties?.[propertyName];
  return (
    typeof property?.relation?.data_source_id === 'string' &&
    sameNotionId(property.relation.data_source_id, expectedDataSourceId) &&
    property.relation.type === 'single_property' &&
    property.relation.single_property !== undefined
  );
}

function userMatches(page: unknown, intent: ClaimedTeamInvitationMembershipIntent): boolean {
  return (
    richTextOf(page, 'UserId') === intent.prospectiveUserId &&
    titleOf(page, 'DisplayName') === intent.displayName
  );
}

function membershipMatches(
  page: unknown,
  userPageId: string,
  intent: ClaimedTeamInvitationMembershipIntent,
): boolean {
  const relationIds = relationOf(page, 'User');
  return (
    titleOf(page, 'UserId') === intent.prospectiveUserId &&
    richTextOf(page, 'TeamId') === intent.teamId &&
    relationIds.length === 1 &&
    sameNotionId(relationIds[0]!, userPageId) &&
    selectOf(page, 'Role') === intent.role &&
    richTextOf(page, 'Title') === (intent.title ?? '') &&
    dateOf(page, 'EnrolledAt') === intent.enrolledAt
  );
}

function propertiesOf(page: unknown): Record<string, unknown> {
  return (page as { properties?: Record<string, unknown> }).properties ?? {};
}

function titleOf(page: unknown, property: string): string {
  const value = propertiesOf(page)[property] as
    | { title?: Array<{ plain_text?: string }> }
    | undefined;
  return (value?.title ?? []).map(item => item.plain_text ?? '').join('');
}

function richTextOf(page: unknown, property: string): string {
  const value = propertiesOf(page)[property] as
    | { rich_text?: Array<{ plain_text?: string }> }
    | undefined;
  return (value?.rich_text ?? []).map(item => item.plain_text ?? '').join('');
}

function selectOf(page: unknown, property: string): string | undefined {
  const value = propertiesOf(page)[property] as { select?: { name?: string } | null } | undefined;
  return value?.select?.name;
}

function relationOf(page: unknown, property: string): string[] {
  const value = propertiesOf(page)[property] as { relation?: Array<{ id?: string }> } | undefined;
  return (value?.relation ?? []).flatMap(item => (typeof item.id === 'string' ? [item.id] : []));
}

function dateOf(page: unknown, property: string): string | undefined {
  const value = propertiesOf(page)[property] as { date?: { start?: string } | null } | undefined;
  return value?.date?.start;
}

function titleValue(value: string): unknown {
  return {
    type: 'title',
    title: [{ type: 'text', text: { content: value } }],
  };
}

function richTextValue(value: string): unknown {
  return {
    type: 'rich_text',
    rich_text: value ? [{ type: 'text', text: { content: value } }] : [],
  };
}

function idOf(page: unknown): string | undefined {
  const id = (page as { id?: unknown }).id;
  return typeof id === 'string' && id.length > 0 ? id : undefined;
}

function isNonEmpty(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function sameNotionId(left: string, right: string): boolean {
  return left.replaceAll('-', '').toLowerCase() === right.replaceAll('-', '').toLowerCase();
}

function memberRole(value: unknown): value is MemberRole {
  return value === 'owner' || value === 'member' || value === 'observer';
}

function memberAdministrationError(error: unknown): TeamMemberAdministrationStoreError {
  if (error instanceof TeamMemberAdministrationStoreError) return error;
  if (error instanceof MembershipWriteError && error.failure === 'conflict') {
    return new TeamMemberAdministrationStoreError('conflict');
  }
  return new TeamMemberAdministrationStoreError('unavailable');
}
