import { createHash } from 'node:crypto';
import type { Client } from '@notionhq/client';
import { describe, expect, it, vi } from 'vitest';
import {
  TeamNotionDirectoryProvisioner,
  type TeamNotionPersistedResourceBinding,
} from '../adapters/outbound/notion/team-notion-directory-provisioner.adapter.js';
import type {
  ProvisionTeamDirectoryInput,
  TeamDirectoryProvisioningResource,
  TeamDirectoryProvisioningResourceBinding,
} from '../application/ports/inbound/team-directory-provisioning.js';
import { createProvisionTeamDirectoryUseCase } from '../application/use-cases/team-directory/provision-team-directory-use-case.js';

const resources: readonly TeamDirectoryProvisioningResource[] = [
  'teams',
  'users',
  'memberships',
  'projects',
  'work-areas',
];

const titles: Readonly<Record<TeamDirectoryProvisioningResource, string>> = {
  teams: 'Collab Teams',
  users: 'Collab Users',
  memberships: 'Collab Memberships',
  projects: 'Collab Projects',
  'work-areas': 'Collab Work Areas',
};

const UUID_PARENT_COMPACT = '11111111222233334444555555555555';
const UUID_PARENT_HYPHENATED = '11111111-2222-3333-4444-555555555555';

describe('Team Notion directory provisioning', () => {
  it('separates storage provisioning from first-directory writes and keeps both replay-safe', async () => {
    const fake = new FakeNotion();
    const persisted: TeamNotionPersistedResourceBinding[] = [];
    const canonicalReceipts: string[] = [];
    const provision = useCase(fake, persisted, canonicalReceipts);
    const request = input();

    const storageCreated = await provision.conduct(request);
    if (!storageCreated.ok) throw new Error(JSON.stringify(storageCreated));

    expect(storageCreated).toMatchObject({
      ok: true,
      receipt: {
        scope: 'storage',
        contractVersion: 'team-storage-v1',
        disposition: 'created',
        resources: resources.map(resource => ({
          resource,
          outcome: 'created',
          addedProperties: [],
        })),
      },
    });
    if (!storageCreated.ok) throw new Error('Expected created storage receipt');
    expect(storageCreated.receipt.entities).toEqual([]);
    expect(fake.databases.create).toHaveBeenCalledTimes(5);
    expect(fake.pages.create).not.toHaveBeenCalled();

    const directoryCreated = await provision.conduct(directoryInput());
    if (!directoryCreated.ok) throw new Error(JSON.stringify(directoryCreated));
    expect(directoryCreated).toMatchObject({
      ok: true,
      receipt: {
        scope: 'directory',
        contractVersion: 'team-directory-v1',
        disposition: 'created',
      },
    });
    expect(directoryCreated.receipt.entities).toHaveLength(6);
    expect(directoryCreated.receipt.entities.every(entity => entity.outcome === 'created')).toBe(
      true,
    );
    expect(fake.pages.create).toHaveBeenCalledTimes(6);
    expect(fake.pages.create).toHaveBeenCalledWith(
      expect.objectContaining({
        parent: expect.objectContaining({
          type: 'data_source_id',
          data_source_id: expect.stringMatching(/^ds-/),
        }),
      }),
    );

    fake.paginateBlocks = true;
    fake.paginateQueries = true;
    const storageReplay = await provision.conduct(request);
    const directoryReplay = await provision.conduct(directoryInput());

    expect(storageReplay).toMatchObject({
      ok: true,
      receipt: {
        scope: 'storage',
        disposition: 'matched',
        resources: resources.map(resource => ({
          resource,
          outcome: 'matched',
          addedProperties: [],
        })),
      },
    });
    expect(directoryReplay).toMatchObject({
      ok: true,
      receipt: {
        scope: 'directory',
        disposition: 'matched',
      },
    });
    if (!storageReplay.ok || !directoryReplay.ok) throw new Error('Expected matched receipts');
    expect(storageReplay.receipt.receiptId).toBe(storageCreated.receipt.receiptId);
    expect(directoryReplay.receipt.receiptId).toBe(directoryCreated.receipt.receiptId);
    expect(storageReplay.receipt.resourceRevision).toBe(storageCreated.receipt.resourceRevision);
    expect(storageReplay.receipt.schemaRevision).toBe(storageCreated.receipt.schemaRevision);
    expect(storageReplay.receipt.projectionRevision).toBe(
      storageCreated.receipt.projectionRevision,
    );
    expect(fake.databases.create).toHaveBeenCalledTimes(5);
    expect(fake.pages.create).toHaveBeenCalledTimes(6);
    expect(fake.blocks.children.list).toHaveBeenCalledWith({
      block_id: 'parent-page-1',
      start_cursor: 'parent-page-1:page-2',
      page_size: 100,
    });
    expect(fake.dataSources.query).toHaveBeenCalledWith(
      expect.objectContaining({
        data_source_id: expect.stringMatching(/^ds-/),
        start_cursor: expect.stringMatching(/:query-page-2$/),
      }),
    );

    const serialized = JSON.stringify([
      storageCreated,
      directoryCreated,
      storageReplay,
      directoryReplay,
      canonicalReceipts,
    ]);
    expect(serialized).not.toMatch(
      /notion-token-secret-marker|credential-handle-secret-marker|provider response body|request[_-]?id|https?:/i,
    );
    expect(serialized).not.toMatch(/db-teams|ds-teams/);
    expect(persisted).toHaveLength(20);
    expect((fake as unknown as { search?: unknown }).search).toBeUndefined();
    expect(fake.dataSourceById.get('ds-memberships')!.properties).toMatchObject({
      User: {
        type: 'relation',
        relation: {
          data_source_id: 'ds-users',
          type: 'single_property',
          single_property: {},
        },
      },
      Title: { type: 'rich_text', rich_text: {} },
      EnrolledAt: { type: 'date', date: {} },
    });
  });

  it('reuses one parent across compact, hyphenated, and case-varied Notion ID responses', async () => {
    const fake = new FakeNotion();
    fake.parentPageId = UUID_PARENT_HYPHENATED;
    const provision = useCase(fake);

    const created = await provision.conduct(
      input({
        selection: {
          parentId: UUID_PARENT_COMPACT.toUpperCase(),
          mode: 'provision-new',
        },
      }),
    );
    const replay = await provision.conduct(
      input({
        selection: {
          parentId: UUID_PARENT_HYPHENATED.toUpperCase(),
          mode: 'provision-new',
        },
      }),
    );

    expect(created).toMatchObject({ ok: true, receipt: { disposition: 'created' } });
    expect(replay).toMatchObject({ ok: true, receipt: { disposition: 'matched' } });
    expect(fake.databases.create).toHaveBeenCalledTimes(5);
    expect(fake.pages.create).not.toHaveBeenCalled();
  });

  it('additively reconciles a missing property through dataSources.update and preserves replay identity', async () => {
    const fake = new FakeNotion();
    const provision = useCase(fake);
    const created = await provision.conduct(input());
    if (!created.ok) throw new Error('Expected initial creation');

    const teamProperties = fake.dataSourceById.get('ds-teams')!.properties;
    delete teamProperties.Language;
    teamProperties.Status = {
      type: 'select',
      select: { options: [{ name: 'active' }, { name: 'legacy-status' }] },
    };
    const reconciled = await provision.conduct(
      input({
        selection: {
          parentId: 'parent-page-1',
          mode: 'use-existing',
          bindings: bindings(),
        },
      }),
    );

    expect(reconciled).toMatchObject({
      ok: true,
      receipt: {
        disposition: 'reconciled',
        resources: [
          {
            resource: 'teams',
            outcome: 'patched',
            addedProperties: ['Language'],
          },
          ...resources.slice(1).map(resource => ({
            resource,
            outcome: 'matched',
            addedProperties: [],
          })),
        ],
      },
    });
    expect(fake.dataSources.update).toHaveBeenCalledWith({
      data_source_id: 'ds-teams',
      properties: {
        Language: { rich_text: {} },
        Status: {
          select: {
            options: [{ name: 'active' }, { name: 'archived' }, { name: 'legacy-status' }],
          },
        },
      },
    });
    expect(fake.databases.update).toBeUndefined();
  });

  it('fails closed for zero, multiple, and title-mismatched configured resources', async () => {
    for (const scenario of ['zero', 'multiple', 'title-mismatch'] as const) {
      const fake = new FakeNotion();
      const provision = useCase(fake);
      const created = await provision.conduct(input());
      if (!created.ok) throw new Error('Expected initial creation');
      fake.pages.create.mockClear();
      fake.dataSources.update.mockClear();

      const database = fake.databaseById.get('db-teams')!;
      if (scenario === 'zero') database.data_sources = [];
      if (scenario === 'multiple') {
        database.data_sources = [
          { id: 'ds-teams', name: 'Collab Teams' },
          { id: 'ds-teams-other', name: 'Collab Teams' },
        ];
      }
      if (scenario === 'title-mismatch') {
        database.title = responseText('Different Teams');
      }

      const result = await provision.conduct(
        input({
          selection: {
            parentId: 'parent-page-1',
            mode: 'use-existing',
            bindings: bindings(),
          },
        }),
      );

      expect(result).toMatchObject({
        ok: false,
        phase: 'inspect',
        failureCode: 'conflict',
        reconciliationRequired: true,
        diagnostics: [scenario === 'title-mismatch' ? 'title-mismatch' : 'ambiguous-resource'],
      });
      expect(fake.pages.create).not.toHaveBeenCalled();
      expect(fake.dataSources.update).not.toHaveBeenCalled();
    }
  });

  it('rejects multiple marker matches without selecting the first resource', async () => {
    const fake = new FakeNotion();
    fake.seedDatabase({
      databaseId: 'db-teams-a',
      dataSourceId: 'ds-teams-a',
      title: 'Collab Teams',
      marker: marker('operation-1', 'teams'),
      properties: schemaFor('teams'),
    });
    fake.seedDatabase({
      databaseId: 'db-teams-b',
      dataSourceId: 'ds-teams-b',
      title: 'Collab Teams',
      marker: marker('operation-1', 'teams'),
      properties: schemaFor('teams'),
    });
    const result = await useCase(fake).conduct(input());

    expect(result).toMatchObject({
      ok: false,
      phase: 'inspect',
      failureCode: 'conflict',
      diagnostics: ['ambiguous-resource'],
    });
    expect(fake.databases.create).not.toHaveBeenCalled();
  });

  it('stops every schema mutation when any canonical property has a conflicting type', async () => {
    const fake = new FakeNotion();
    const provision = useCase(fake);
    const created = await provision.conduct(input());
    if (!created.ok) throw new Error('Expected initial creation');
    fake.dataSources.update.mockClear();
    fake.pages.create.mockClear();
    fake.dataSourceById.get('ds-projects')!.properties.ProjectId = {
      type: 'number',
      number: {},
    };

    const result = await provision.conduct(
      input({
        selection: {
          parentId: 'parent-page-1',
          mode: 'use-existing',
          bindings: bindings(),
        },
      }),
    );

    expect(result).toMatchObject({
      ok: false,
      phase: 'reconcile-schema',
      failureCode: 'invalid-schema',
      retryable: false,
      reconciliationRequired: true,
      diagnostics: ['property-type-mismatch'],
    });
    expect(fake.dataSources.update).not.toHaveBeenCalled();
    expect(fake.pages.create).not.toHaveBeenCalled();
  });

  it('returns a bounded cleanup receipt after partial provider failure without leaking the provider error', async () => {
    const fake = new FakeNotion();
    fake.failDatabaseTitle = 'Collab Users';
    const persisted: TeamNotionPersistedResourceBinding[] = [];
    const result = await useCase(fake, persisted).conduct(input());

    expect(result).toMatchObject({
      ok: false,
      phase: 'inspect',
      failureCode: 'cleanup-required',
      retryable: false,
      reconciliationRequired: true,
      diagnostics: ['unknown-create-outcome', 'partial-provider-state'],
      receiptId: expect.stringMatching(/^team-storage-failure-v1-[A-Za-z0-9_-]{43}$/),
    });
    expect(persisted).toHaveLength(1);
    expect(JSON.stringify(result)).not.toMatch(
      /notion-token-secret-marker|provider response body|request[_-]?id|https?:/i,
    );
  });

  it('rejects a divergent stable-ID row without updating or appending a page', async () => {
    const fake = new FakeNotion();
    const provision = useCase(fake);
    const storage = await provision.conduct(input());
    if (!storage.ok) throw new Error('Expected initial storage creation');
    const created = await provision.conduct(directoryInput());
    if (!created.ok) throw new Error('Expected initial directory creation');
    fake.pages.create.mockClear();
    const teamPage = fake.pagesByDataSource.get('ds-teams')![0]!;
    teamPage.properties.Name = responseProperty('title', 'Different Team');

    const result = await provision.conduct(directoryInput());

    expect(result).toMatchObject({
      ok: false,
      phase: 'upsert-directory',
      failureCode: 'conflict',
      retryable: false,
      reconciliationRequired: true,
      diagnostics: ['identity-conflict'],
    });
    expect(fake.pages.create).not.toHaveBeenCalled();
    expect(fake.pages.update).toBeUndefined();
  });

  it('sanitizes malformed provider outcomes at the application boundary', async () => {
    const provision = createProvisionTeamDirectoryUseCase({
      provisioner: {
        async provision() {
          return {
            ok: false,
            provider: 'notion',
            phase: 'raw-provider-phase',
            failureCode: 'provider response body with token',
            retryable: 'perhaps',
            reconciliationRequired: false,
            diagnostics: ['request_id=https://provider.invalid'],
          } as never;
        },
      },
      receiptDigester: { digest },
    });

    const result = await provision.conduct(input());

    expect(result).toMatchObject({
      ok: false,
      phase: 'inspect',
      failureCode: 'internal',
      diagnostics: ['internal-error'],
    });
    expect(JSON.stringify(result)).not.toMatch(
      /raw-provider|provider response|token|request_id|https?:/i,
    );
  });

  it('rejects malformed first-directory input before invoking the provider', async () => {
    const provider = vi.fn();
    const provision = createProvisionTeamDirectoryUseCase({
      provisioner: { provision: provider },
      receiptDigester: { digest },
    });

    const result = await provision.conduct({
      operationId: 'operation-1',
      provider: 'notion',
    } as ProvisionTeamDirectoryInput);

    expect(result).toMatchObject({
      ok: false,
      phase: 'inspect',
      failureCode: 'invalid-input',
      retryable: false,
      reconciliationRequired: false,
      diagnostics: ['input-invalid'],
      receiptId: expect.stringMatching(/^team-bootstrap-failure-v1-[A-Za-z0-9_-]{43}$/),
    });
    expect(provider).not.toHaveBeenCalled();
  });
});

function useCase(
  fake: FakeNotion,
  persisted: TeamNotionPersistedResourceBinding[] = [],
  canonicalReceipts: string[] = [],
) {
  return createProvisionTeamDirectoryUseCase({
    provisioner: new TeamNotionDirectoryProvisioner({
      async resolveCredential() {
        return 'notion-token-secret-marker';
      },
      async persistResourceBinding(binding) {
        persisted.push(binding);
      },
      createClient() {
        return fake as unknown as Client;
      },
    }),
    receiptDigester: {
      digest(value) {
        canonicalReceipts.push(value);
        return digest(value);
      },
    },
  });
}

function input(overrides: Partial<ProvisionTeamDirectoryInput> = {}): ProvisionTeamDirectoryInput {
  return {
    operationId: 'operation-1',
    configurationRevision: 1,
    provider: 'notion',
    scope: 'storage',
    credentialHandleId: 'credential-handle-secret-marker',
    selection: {
      parentId: 'parent-page-1',
      mode: 'provision-new',
    },
    user: {
      userId: 'user-1',
      displayName: 'Owner User',
    },
    team: {
      teamId: 'team-1',
      name: 'First Team',
      handle: 'FST',
      color: '#2563EB',
      language: 'English',
      status: 'active',
    },
    membership: {
      teamId: 'team-1',
      userId: 'user-1',
      role: 'owner',
      enrolledAt: new Date('2026-07-27T00:00:00.000Z'),
    },
    project: {
      projectId: 'project-1',
      teamId: 'team-1',
      name: 'First Project',
      description: 'Initial project',
      color: '#7C3AED',
      status: 'active',
      activeWorkAreaIds: ['engineering', 'review'],
    },
    workAreas: [
      {
        workAreaId: 'engineering',
        label: 'Engineering',
        color: '#2563EB',
        order: 1,
      },
      {
        workAreaId: 'review',
        label: 'Review',
        color: '#7C3AED',
        order: 2,
      },
    ],
    ...overrides,
  };
}

function directoryInput(
  overrides: Partial<ProvisionTeamDirectoryInput> = {},
): ProvisionTeamDirectoryInput {
  return input({
    scope: 'directory',
    selection: {
      parentId: 'parent-page-1',
      mode: 'use-existing',
      bindings: bindings(),
    },
    ...overrides,
  });
}

function bindings(): TeamDirectoryProvisioningResourceBinding[] {
  return resources.map(resource => ({
    resource,
    containerId: `db-${resource}`,
    collectionId: `ds-${resource}`,
  }));
}

function marker(operationId: string, resource: TeamDirectoryProvisioningResource): string {
  return `collab:team-directory:v1:${operationId}:${resource}`;
}

function digest(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('base64url');
}

interface FakeProperty {
  type: string;
  [key: string]: unknown;
}

interface FakeDatabase {
  object: 'database';
  id: string;
  title: Array<{ plain_text: string }>;
  description: Array<{ plain_text: string }>;
  parent: { type: 'page_id'; page_id: string };
  data_sources: Array<{ id: string; name: string }>;
}

interface FakeDataSource {
  object: 'data_source';
  id: string;
  title: Array<{ plain_text: string }>;
  parent: { type: 'database_id'; database_id: string };
  properties: Record<string, FakeProperty>;
}

interface FakePage {
  object: 'page';
  id: string;
  properties: Record<string, FakeProperty>;
}

class FakeNotion {
  readonly databaseById = new Map<string, FakeDatabase>();
  readonly dataSourceById = new Map<string, FakeDataSource>();
  readonly pagesByDataSource = new Map<string, FakePage[]>();
  paginateBlocks = false;
  paginateQueries = false;
  failDatabaseTitle: string | undefined;
  parentPageId = 'parent-page-1';

  readonly blocks = {
    children: {
      list: vi.fn(
        async ({ block_id, start_cursor }: { block_id: string; start_cursor?: string }) => {
          const ids = [...this.databaseById.values()]
            .filter(database => notionIdentityEquals(database.parent.page_id, block_id))
            .map(database => database.id);
          if (this.paginateBlocks && !start_cursor) {
            return {
              results: [],
              has_more: true,
              next_cursor: `${block_id}:page-2`,
            };
          }
          return {
            results: ids.map(id => ({
              object: 'block',
              id,
              type: 'child_database',
            })),
            has_more: false,
            next_cursor: null,
          };
        },
      ),
    },
  };

  readonly databases = {
    retrieve: vi.fn(async ({ database_id }: { database_id: string }) => {
      const database = this.databaseById.get(database_id);
      if (!database) throw notionError('object_not_found');
      return database;
    }),
    create: vi.fn(async (request: Record<string, unknown>) => {
      const title = requestText(request.title);
      if (title === this.failDatabaseTitle) {
        throw new Error(
          'provider response body includes notion-token-secret-marker and request_id',
        );
      }
      const resource = resources.find(candidate => titles[candidate] === title);
      if (!resource) throw new Error('unexpected fake title');
      const initial = request.initial_data_source as {
        properties: Record<string, unknown>;
      };
      return this.seedDatabase({
        databaseId: `db-${resource}`,
        dataSourceId: `ds-${resource}`,
        title,
        marker: requestText(request.description),
        properties: normalizeSchema(initial.properties),
      });
    }),
  } as const;

  readonly dataSources = {
    retrieve: vi.fn(async ({ data_source_id }: { data_source_id: string }) => {
      const dataSource = this.dataSourceById.get(data_source_id);
      if (!dataSource) throw notionError('object_not_found');
      return dataSource;
    }),
    update: vi.fn(
      async ({
        data_source_id,
        properties,
      }: {
        data_source_id: string;
        properties: Record<string, unknown>;
      }) => {
        const dataSource = this.dataSourceById.get(data_source_id);
        if (!dataSource) throw notionError('object_not_found');
        Object.assign(dataSource.properties, normalizeSchema(properties));
        return dataSource;
      },
    ),
    query: vi.fn(
      async ({
        data_source_id,
        filter,
        start_cursor,
      }: {
        data_source_id: string;
        filter?: unknown;
        start_cursor?: string;
      }) => {
        const pages = (this.pagesByDataSource.get(data_source_id) ?? []).filter(page =>
          matchesFilter(page, filter),
        );
        if (this.paginateQueries && !start_cursor) {
          return {
            results: [],
            has_more: true,
            next_cursor: `${data_source_id}:query-page-2`,
          };
        }
        return { results: pages, has_more: false, next_cursor: null };
      },
    ),
  };

  readonly pages = {
    create: vi.fn(
      async ({
        parent,
        properties,
      }: {
        parent: { data_source_id: string };
        properties: Record<string, unknown>;
      }) => {
        const pages = this.pagesByDataSource.get(parent.data_source_id);
        if (!pages) throw notionError('object_not_found');
        const page: FakePage = {
          object: 'page',
          id: `page-${parent.data_source_id}-${pages.length + 1}`,
          properties: normalizePageProperties(properties),
        };
        pages.push(page);
        return page;
      },
    ),
    update: undefined,
  };

  seedDatabase(input: {
    databaseId: string;
    dataSourceId: string;
    title: string;
    marker: string;
    properties: Record<string, FakeProperty>;
  }): FakeDatabase {
    const database: FakeDatabase = {
      object: 'database',
      id: input.databaseId,
      title: responseText(input.title),
      description: responseText(input.marker),
      parent: { type: 'page_id', page_id: this.parentPageId },
      data_sources: [{ id: input.dataSourceId, name: input.title }],
    };
    this.databaseById.set(database.id, database);
    this.dataSourceById.set(input.dataSourceId, {
      object: 'data_source',
      id: input.dataSourceId,
      title: responseText(input.title),
      parent: { type: 'database_id', database_id: database.id },
      properties: input.properties,
    });
    this.pagesByDataSource.set(input.dataSourceId, []);
    return database;
  }
}

function notionIdentityEquals(left: string, right: string): boolean {
  return left.replaceAll('-', '').toLowerCase() === right.replaceAll('-', '').toLowerCase();
}

function schemaFor(resource: TeamDirectoryProvisioningResource): Record<string, FakeProperty> {
  const definitions: Readonly<Record<TeamDirectoryProvisioningResource, Record<string, string>>> = {
    teams: {
      Name: 'title',
      TeamId: 'rich_text',
      Short: 'rich_text',
      Accent: 'rich_text',
      Language: 'rich_text',
      Status: 'select',
    },
    users: {
      DisplayName: 'title',
      UserId: 'rich_text',
    },
    memberships: {
      UserId: 'title',
      TeamId: 'rich_text',
      Role: 'select',
    },
    projects: {
      Name: 'title',
      ProjectId: 'rich_text',
      TeamId: 'rich_text',
      Description: 'rich_text',
      Color: 'rich_text',
      Status: 'select',
      ActiveWorkAreaIds: 'multi_select',
    },
    'work-areas': {
      Label: 'title',
      WorkAreaId: 'rich_text',
      Description: 'rich_text',
      Color: 'rich_text',
      Order: 'number',
    },
  };
  return Object.fromEntries(
    Object.entries(definitions[resource]).map(([name, type]) => [
      name,
      {
        type,
        [type]: type === 'select' || type === 'multi_select' ? { options: [] } : {},
      },
    ]),
  );
}

function normalizeSchema(properties: Record<string, unknown>): Record<string, FakeProperty> {
  return Object.fromEntries(
    Object.entries(properties).map(([name, property]) => {
      const request = property as Record<string, unknown>;
      const type = Object.keys(request)[0]!;
      return [name, { type, [type]: request[type] }];
    }),
  );
}

function normalizePageProperties(
  properties: Record<string, unknown>,
): Record<string, FakeProperty> {
  return Object.fromEntries(
    Object.entries(properties).map(([name, property]) => {
      const request = property as Record<string, unknown>;
      const type = Object.keys(request)[0]!;
      const value = request[type];
      if (type === 'title' || type === 'rich_text') {
        return [
          name,
          {
            type,
            [type]: ((value as Array<{ text: { content: string } }>) ?? []).map(item => ({
              plain_text: item.text.content,
            })),
          },
        ];
      }
      return [name, { type, [type]: value }];
    }),
  );
}

function responseProperty(type: string, value: string): FakeProperty {
  return {
    type,
    [type]: [{ plain_text: value }],
  };
}

function requestText(value: unknown): string {
  return ((value as Array<{ text?: { content?: string } }>) ?? [])
    .map(item => item.text?.content ?? '')
    .join('');
}

function responseText(value: string): Array<{ plain_text: string }> {
  return [{ plain_text: value }];
}

function notionError(code: string): Error & { code: string } {
  return Object.assign(new Error('provider response body'), { code });
}

function matchesFilter(page: FakePage, filter: unknown): boolean {
  if (!filter) return true;
  const value = filter as {
    and?: unknown[];
    property?: string;
    rich_text?: { equals?: string };
    title?: { equals?: string };
  };
  if (value.and) return value.and.every(item => matchesFilter(page, item));
  if (!value.property) return true;
  const property = page.properties[value.property];
  if (!property) return false;
  const text = value.rich_text?.equals ?? value.title?.equals;
  if (text === undefined) return true;
  const values = (property[property.type] as Array<{ plain_text?: string }>) ?? [];
  return values.map(item => item.plain_text ?? '').join('') === text;
}
