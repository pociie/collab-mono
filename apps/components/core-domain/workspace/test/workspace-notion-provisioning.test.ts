import type { Client } from '@notionhq/client';
import { describe, expect, it, vi } from 'vitest';
import {
  WorkspaceNotionAdapter,
  WorkspaceNotionAdapterError,
  type NotionSchemaCheck,
} from '../adapters/outbound/notion/workspace-notion.adapter.js';
import {
  WorkspaceNotionStorageProvisioner,
  type WorkspaceNotionProvisioningAdapter,
} from '../adapters/outbound/notion/workspace-notion-provisioner.adapter.js';
import type { ProvisionWorkspaceStorageInput } from '../application/ports/inbound/workspace-storage.js';
import type { WorkspaceStoreSnapshot } from '../adapters/outbound/storage/workspace-projection.js';

const UUID_PARENT_COMPACT = '11111111222233334444555555555555';
const UUID_PARENT_HYPHENATED = '11111111-2222-3333-4444-555555555555';

describe('Workspace Notion API 2025-09-03 adapter', () => {
  it('resolves a configured database to exactly one data source and uses it for query and page creation', async () => {
    const notion = fakeClient();
    notion.dataSources.retrieve.mockRejectedValueOnce(new Error('not a data source'));
    notion.databases.retrieve.mockResolvedValue(database('database-1', ['data-source-1']));
    notion.dataSources.query.mockResolvedValue(emptyQuery());
    notion.pages.create.mockResolvedValue({ object: 'page', id: 'page-1' });
    const adapter = createAdapter(notion, 'database-1');

    await expect(adapter.findOrCreateDatabase()).resolves.toEqual({
      id: 'database-1',
      databaseId: 'database-1',
      dataSourceId: 'data-source-1',
      isNew: false,
    });
    await adapter.loadSnapshot();
    await adapter.createDocument({
      teamId: 'team-1',
      projectId: 'project-1',
      workAreaId: 'area-1',
      title: 'Document',
      dueDate: '2026-07-27',
    });

    expect(notion.dataSources.query).toHaveBeenCalledWith({
      data_source_id: 'data-source-1',
      start_cursor: undefined,
      page_size: 100,
    });
    expect(notion.pages.create).toHaveBeenCalledWith(
      expect.objectContaining({
        parent: { type: 'data_source_id', data_source_id: 'data-source-1' },
      }),
    );
  });

  it('accepts a directly configured data source and retains its database container identity', async () => {
    const notion = fakeClient();
    notion.dataSources.retrieve.mockResolvedValue(
      dataSource('data-source-1', 'database-1', schema(['area-1'])),
    );
    const adapter = createAdapter(notion, 'data-source-1');

    await expect(adapter.findOrCreateDatabase()).resolves.toMatchObject({
      databaseId: 'database-1',
      dataSourceId: 'data-source-1',
      isNew: false,
    });
    expect(notion.databases.retrieve).not.toHaveBeenCalled();
  });

  it.each([[[]], [['data-source-1', 'data-source-2']]] as const)(
    'closes configured database resolution when it has %s child data sources',
    async childIds => {
      const notion = fakeClient();
      notion.dataSources.retrieve.mockRejectedValueOnce(new Error('not a data source'));
      notion.databases.retrieve.mockResolvedValue(database('database-1', childIds));
      const adapter = createAdapter(notion, 'database-1');

      await expect(adapter.findOrCreateDatabase()).rejects.toMatchObject<
        Partial<WorkspaceNotionAdapterError>
      >({ code: 'resource-conflict' });
      expect(notion.search).not.toHaveBeenCalled();
    },
  );

  it('creates only under an explicitly selected page and never adopts a title mismatch', async () => {
    const notion = fakeClient();
    notion.dataSources.retrieve.mockRejectedValue(new Error('not a data source'));
    notion.databases.retrieve.mockRejectedValue(new Error('not a database'));
    notion.pages.retrieve.mockResolvedValue({ object: 'page', id: 'parent-page' });
    notion.search.mockResolvedValueOnce(
      searchResults([
        dataSource('wrong-data-source', 'wrong-database', schema([]), 'Collab Documents Copy'),
      ]),
    );
    notion.databases.create.mockResolvedValue(
      database('database-created', ['data-source-created']),
    );
    const adapter = createAdapter(notion, 'parent-page');

    await expect(adapter.findOrCreateDatabase()).resolves.toMatchObject({
      databaseId: 'database-created',
      dataSourceId: 'data-source-created',
      isNew: true,
    });
    expect(notion.search).toHaveBeenNthCalledWith(1, {
      filter: { value: 'data_source', property: 'object' },
      query: 'Collab Documents',
      page_size: 100,
      start_cursor: undefined,
    });
    expect(notion.databases.create).toHaveBeenCalledWith(
      expect.objectContaining({
        parent: { type: 'page_id', page_id: 'parent-page' },
        initial_data_source: {
          properties: expect.objectContaining({
            Name: { title: {} },
            WorkAreaId: { select: { options: [] } },
          }),
        },
      }),
    );
  });

  it('reuses an exact database when equivalent parent IDs differ by hyphens and case', async () => {
    const notion = fakeClient();
    notion.dataSources.retrieve.mockRejectedValueOnce(new Error('not a data source'));
    notion.databases.retrieve
      .mockRejectedValueOnce(new Error('not a database'))
      .mockResolvedValueOnce(
        database('database-existing', ['data-source-existing'], UUID_PARENT_COMPACT.toUpperCase()),
      );
    notion.pages.retrieve.mockResolvedValue({
      object: 'page',
      id: UUID_PARENT_HYPHENATED,
    });
    notion.search.mockResolvedValueOnce(
      searchResults([dataSource('data-source-existing', 'database-existing', schema([]))]),
    );
    const adapter = createAdapter(notion, UUID_PARENT_COMPACT.toUpperCase());

    await expect(adapter.findOrCreateDatabase()).resolves.toEqual({
      id: 'database-existing',
      databaseId: 'database-existing',
      dataSourceId: 'data-source-existing',
      isNew: false,
    });
    expect(notion.databases.create).not.toHaveBeenCalled();
  });

  it('fails closed without an explicit parent when no exact data source exists', async () => {
    const notion = fakeClient();
    notion.search.mockResolvedValue(searchResults([]));
    const adapter = createAdapter(notion);

    await expect(adapter.findOrCreateDatabase()).rejects.toMatchObject<
      Partial<WorkspaceNotionAdapterError>
    >({ code: 'resource-not-found' });
    expect(notion.pages.retrieve).not.toHaveBeenCalled();
    expect(notion.databases.create).not.toHaveBeenCalled();
  });

  it('retrieves and reconciles schema through dataSources while preserving existing options', async () => {
    const notion = fakeClient();
    notion.dataSources.retrieve
      .mockResolvedValueOnce(dataSource('data-source-1', 'database-1', schema(['legacy-area'])))
      .mockResolvedValueOnce(
        dataSource('data-source-1', 'database-1', schema(['legacy-area'], { DueDate: undefined })),
      );
    const adapter = createAdapter(notion, 'data-source-1');
    await adapter.findOrCreateDatabase();

    await expect(adapter.ensureSchema(['new-area'])).resolves.toMatchObject({
      missingPropertyNames: ['DueDate'],
      workAreaOptions: ['legacy-area', 'new-area'],
      typeMismatches: [],
    });
    expect(notion.dataSources.update).toHaveBeenCalledWith({
      data_source_id: 'data-source-1',
      properties: expect.objectContaining({
        DueDate: { date: {} },
        WorkAreaId: {
          select: { options: [{ name: 'legacy-area' }, { name: 'new-area' }] },
        },
      }),
    });
    expect(notion.databases.update).not.toHaveBeenCalled();
  });
});

describe('Workspace Notion provider-neutral provisioner', () => {
  it.each([
    ['matched', false, completeSchema(['area-1']), completeSchema(['area-1'])],
    ['created', true, completeSchema(['area-1']), completeSchema(['area-1'])],
    ['reconciled', false, completeSchema([], ['DueDate']), completeSchema(['area-1'])],
  ] as const)(
    'returns bounded %s evidence after resource, schema, and projection validation',
    async (expectedDisposition, isNew, before, after) => {
      const adapter = fakeProvisioningAdapter({ isNew, before, after });
      const provisioner = createProvisioner(adapter);

      const result = await provisioner.provision(input());

      expect(result).toMatchObject({
        ok: true,
        provider: 'notion',
        evidence: {
          provider: 'notion',
          resourceKind: 'notion-database',
          disposition: expectedDisposition,
        },
        diagnostics: [],
      });
      if (!result.ok) throw new Error('Expected success evidence');
      expect(JSON.stringify(result)).not.toMatch(
        /secret-value|credential-handle|database-1|data-source-1/,
      );
      expect(result.evidence.resourceFingerprint).toMatch(/^notion-resource-v1-[A-Za-z0-9_-]{43}$/);
      expect(adapter.loadSnapshot).toHaveBeenCalledWith({ syncMissingManifests: false });
    },
  );

  it('replays stable evidence for the same validated provider state', async () => {
    const adapter = fakeProvisioningAdapter({});
    const provisioner = createProvisioner(adapter);

    const first = await provisioner.provision(input());
    const replay = await provisioner.provision(input());

    expect(first).toEqual(replay);
  });

  it('stops before reconciliation on a property type mismatch', async () => {
    const before = completeSchema(['area-1']);
    before.typeMismatches = [{ property: 'DueDate', expected: 'date', actual: 'rich_text' }];
    const adapter = fakeProvisioningAdapter({ before });
    const provisioner = createProvisioner(adapter);

    await expect(provisioner.provision(input())).resolves.toEqual({
      ok: false,
      provider: 'notion',
      phase: 'reconcile',
      failureCode: 'invalid-schema',
      retryable: false,
      reconciliationRequired: true,
      diagnostics: ['schema-invalid'],
    });
    expect(adapter.ensureSchema).not.toHaveBeenCalled();
    expect(adapter.loadSnapshot).not.toHaveBeenCalled();
  });

  it('withholds success evidence when schema reconciliation does not validate', async () => {
    const adapter = fakeProvisioningAdapter({
      before: completeSchema([], ['DueDate']),
      after: completeSchema([], ['DueDate']),
    });
    const provisioner = createProvisioner(adapter);

    const result = await provisioner.provision(input());

    expect(result).toMatchObject({
      ok: false,
      failureCode: 'invalid-schema',
      diagnostics: ['schema-invalid'],
    });
    expect(JSON.stringify(result)).not.toMatch(/secret-value|provider response body/);
    expect(adapter.loadSnapshot).not.toHaveBeenCalled();
  });

  it('maps deterministic resource conflicts to the bounded neutral outcome', async () => {
    const adapter = fakeProvisioningAdapter({});
    adapter.findOrCreateDatabase = vi.fn(async () => {
      throw new WorkspaceNotionAdapterError('resource-conflict');
    });

    await expect(createProvisioner(adapter).provision(input())).resolves.toEqual({
      ok: false,
      provider: 'notion',
      phase: 'inspect',
      failureCode: 'conflict',
      retryable: false,
      reconciliationRequired: true,
      diagnostics: ['resource-conflict'],
    });
  });

  it('never copies a raw provider exception or credential into a failure', async () => {
    const adapter = fakeProvisioningAdapter({});
    adapter.findOrCreateDatabase = vi.fn(async () => {
      throw new Error('provider response body includes secret-value');
    });

    const result = await createProvisioner(adapter).provision(input());

    expect(result).toEqual({
      ok: false,
      provider: 'notion',
      phase: 'inspect',
      failureCode: 'unavailable',
      retryable: true,
      reconciliationRequired: false,
      diagnostics: ['endpoint-unreachable'],
    });
    expect(JSON.stringify(result)).not.toMatch(/provider response body|secret-value|credential/);
  });
});

function createProvisioner(adapter: WorkspaceNotionProvisioningAdapter) {
  return new WorkspaceNotionStorageProvisioner({
    async resolveCredential() {
      return 'secret-value';
    },
    readConfiguredResourceId() {
      return 'database-1';
    },
    createAdapter() {
      return adapter;
    },
  });
}

function input(): ProvisionWorkspaceStorageInput {
  return {
    operationId: 'operation-1',
    configurationRevision: 1,
    provider: 'notion',
    teamId: 'team-1',
    projectId: 'project-1',
    workAreaIds: ['area-1'],
    credentialHandleId: 'credential-handle',
  };
}

function fakeProvisioningAdapter(options: {
  isNew?: boolean;
  before?: NotionSchemaCheck;
  after?: NotionSchemaCheck;
}): WorkspaceNotionProvisioningAdapter & {
  ensureSchema: ReturnType<typeof vi.fn>;
  loadSnapshot: ReturnType<typeof vi.fn>;
} {
  const before = options.before ?? completeSchema(['area-1']);
  const after = options.after ?? completeSchema(['area-1']);
  let schemaRead = 0;
  return {
    findOrCreateDatabase: vi.fn(async () => ({
      id: 'database-1',
      databaseId: 'database-1',
      dataSourceId: 'data-source-1',
      isNew: options.isNew ?? false,
    })),
    checkSchema: vi.fn(async () => (schemaRead++ === 0 ? before : after)),
    ensureSchema: vi.fn(async () => after),
    loadSnapshot: vi.fn(async () => snapshot()),
  };
}

function completeSchema(
  workAreaOptions: string[],
  missingPropertyNames: string[] = [],
): NotionSchemaCheck {
  return {
    workAreaOptions,
    missingPropertyNames,
    typeMismatches: [],
  };
}

function snapshot(): WorkspaceStoreSnapshot {
  return {
    source: 'notion',
    revision: 'snapshot-revision',
    syncedAt: '2026-07-27T00:00:00.000Z',
    documentCount: 0,
    documents: [],
    overviews: [],
    summaries: [],
    deadlines: [],
  };
}

function createAdapter(notion: FakeClient, configuredResourceId = ''): WorkspaceNotionAdapter {
  return new WorkspaceNotionAdapter(
    'secret-value',
    configuredResourceId,
    'team-1',
    notion as unknown as Client,
  );
}

type FakeClient = ReturnType<typeof fakeClient>;

function fakeClient() {
  return {
    search: vi.fn(),
    databases: {
      retrieve: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    dataSources: {
      retrieve: vi.fn(),
      update: vi.fn(),
      query: vi.fn(),
    },
    pages: {
      create: vi.fn(),
      retrieve: vi.fn(),
      update: vi.fn(),
    },
    blocks: {
      children: {
        list: vi.fn(),
      },
    },
    fileUploads: {
      create: vi.fn(),
      send: vi.fn(),
    },
  };
}

function database(id: string, childIds: readonly string[], parentPageId?: string) {
  return {
    object: 'database',
    id,
    title: [{ plain_text: 'Collab Documents' }],
    ...(parentPageId ? { parent: { type: 'page_id', page_id: parentPageId } } : {}),
    data_sources: childIds.map(childId => ({ id: childId, name: 'Collab Documents' })),
  };
}

function dataSource(
  id: string,
  databaseId: string,
  properties: Record<string, unknown>,
  title = 'Collab Documents',
) {
  return {
    object: 'data_source',
    id,
    title: [{ plain_text: title }],
    parent: { type: 'database_id', database_id: databaseId },
    properties,
  };
}

function schema(
  workAreaOptions: string[],
  overrides: { DueDate?: undefined } = {},
): Record<string, unknown> {
  const value: Record<string, unknown> = {
    Name: { type: 'title', title: {} },
    DocId: { type: 'rich_text', rich_text: {} },
    Status: { type: 'select', select: { options: [] } },
    DueDate: { type: 'date', date: {} },
    TeamId: { type: 'rich_text', rich_text: {} },
    manifest: { type: 'files', files: {} },
    ProjectId: { type: 'rich_text', rich_text: {} },
    WorkAreaId: {
      type: 'select',
      select: { options: workAreaOptions.map(name => ({ name })) },
    },
  };
  if (overrides.DueDate === undefined && 'DueDate' in overrides) {
    delete value['DueDate'];
  }
  return value;
}

function searchResults(results: unknown[]) {
  return {
    object: 'list',
    results,
    has_more: false,
    next_cursor: null,
  };
}

function emptyQuery() {
  return {
    object: 'list',
    results: [],
    has_more: false,
    next_cursor: null,
  };
}
