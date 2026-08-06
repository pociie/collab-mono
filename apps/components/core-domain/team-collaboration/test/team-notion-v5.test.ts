import type { Client } from '@notionhq/client';
import { describe, expect, it, vi } from 'vitest';
import { LegacyTeamNotionRosterReader } from '../adapters/outbound/notion/legacy-team-notion-roster.reader.js';
import {
  discoverExactTeamNotionDataSource,
  resolveConfiguredTeamNotionDataSource,
} from '../adapters/outbound/notion/notion-data-source.js';
import { TeamNotionAdapter } from '../adapters/outbound/notion/team-notion.adapter.js';

function richTextTitle(title: string) {
  return [{ plain_text: title }];
}

function dataSource(id: string, title: string, databaseId = `${id}-database`) {
  return {
    object: 'data_source',
    id,
    title: richTextTitle(title),
    parent: { type: 'database_id', database_id: databaseId },
  };
}

function database(id: string, title: string, children: Array<{ id: string; name: string }>) {
  return {
    object: 'database',
    id,
    title: richTextTitle(title),
    data_sources: children,
  };
}

function page(id: string, properties: Record<string, unknown>) {
  return { object: 'page', id, properties };
}

function textProperty(value: string) {
  return { rich_text: [{ plain_text: value }] };
}

function asClient(fake: unknown): Client {
  return fake as Client;
}

describe('Team Notion API 2025-09-03 data-source bindings', () => {
  it('accepts a configured database only when it has one exact child data source', async () => {
    const notion = asClient({
      dataSources: {
        retrieve: vi.fn(async ({ data_source_id }: { data_source_id: string }) => {
          if (data_source_id === 'teams-db') throw new Error('not a data source');
          return dataSource('teams-ds', 'Collab Teams', 'teams-db');
        }),
      },
      databases: {
        retrieve: vi.fn(async () =>
          database('teams-db', 'Collab Teams', [{ id: 'teams-ds', name: 'Collab Teams' }]),
        ),
      },
    });

    await expect(
      resolveConfiguredTeamNotionDataSource(notion, 'teams-db', 'Collab Teams'),
    ).resolves.toEqual({
      dataSourceId: 'teams-ds',
      databaseId: 'teams-db',
    });
  });

  it.each([
    ['zero children', database('teams-db', 'Collab Teams', [])],
    [
      'multiple children',
      database('teams-db', 'Collab Teams', [
        { id: 'teams-ds-1', name: 'Collab Teams' },
        { id: 'teams-ds-2', name: 'Collab Teams' },
      ]),
    ],
    [
      'database title mismatch',
      database('teams-db', 'Wrong Teams', [{ id: 'teams-ds', name: 'Collab Teams' }]),
    ],
    [
      'child title mismatch',
      database('teams-db', 'Collab Teams', [{ id: 'teams-ds', name: 'Wrong Teams' }]),
    ],
  ])('rejects a configured database with %s', async (_label, configuredDatabase) => {
    const notion = asClient({
      dataSources: {
        retrieve: vi.fn(async () => {
          throw new Error('not a data source');
        }),
      },
      databases: {
        retrieve: vi.fn(async () => configuredDatabase),
      },
    });

    await expect(
      resolveConfiguredTeamNotionDataSource(notion, 'teams-db', 'Collab Teams'),
    ).resolves.toBeUndefined();
  });

  it('paginates search and ignores a first-result title mismatch', async () => {
    const search = vi.fn(async ({ start_cursor }: { start_cursor?: string }) =>
      start_cursor
        ? {
            results: [dataSource('teams-ds', 'Collab Teams', 'teams-db')],
            has_more: false,
            next_cursor: null,
          }
        : {
            results: [dataSource('wrong-ds', 'Collab Team', 'wrong-db')],
            has_more: true,
            next_cursor: 'search-page-2',
          },
    );
    const notion = asClient({ search });

    await expect(discoverExactTeamNotionDataSource(notion, 'Collab Teams')).resolves.toEqual({
      dataSourceId: 'teams-ds',
      databaseId: 'teams-db',
    });
    expect(search).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ start_cursor: 'search-page-2' }),
    );
    expect(search).toHaveBeenCalledWith(
      expect.objectContaining({
        filter: { value: 'data_source', property: 'object' },
      }),
    );
  });

  it('rejects multiple exact-title search matches instead of selecting the first', async () => {
    const notion = asClient({
      search: vi.fn(async () => ({
        results: [
          dataSource('teams-ds-1', 'Collab Teams', 'teams-db-1'),
          dataSource('teams-ds-2', 'Collab Teams', 'teams-db-2'),
        ],
        has_more: false,
        next_cursor: null,
      })),
    });

    await expect(
      discoverExactTeamNotionDataSource(notion, 'Collab Teams'),
    ).resolves.toBeUndefined();
  });
});

describe('Team Notion data-source readers', () => {
  it('accepts a direct data-source ID and paginates TeamNotionAdapter queries', async () => {
    const query = vi.fn(
      async ({
        data_source_id,
        start_cursor,
      }: {
        data_source_id: string;
        start_cursor?: string;
      }) => {
        if (data_source_id !== 'teams-ds') {
          return { results: [], has_more: false, next_cursor: null };
        }
        if (start_cursor === 'team-page-2') {
          return {
            results: [
              page('team-page-2', {
                TeamId: textProperty('team-2'),
                Name: textProperty('Second Team'),
              }),
            ],
            has_more: false,
            next_cursor: null,
          };
        }
        return {
          results: [
            page('team-page-1', {
              TeamId: textProperty('team-1'),
              Name: textProperty('First Team'),
            }),
          ],
          has_more: true,
          next_cursor: 'team-page-2',
        };
      },
    );
    const notion = asClient({
      search: vi.fn(async ({ query: title }: { query: string }) => ({
        results: [dataSource(`${title}-ds`, title)],
        has_more: false,
        next_cursor: null,
      })),
      databases: {
        retrieve: vi.fn(async () => {
          throw new Error('direct data source must not resolve as a database');
        }),
      },
      dataSources: {
        retrieve: vi.fn(async () => dataSource('teams-ds', 'Collab Teams', 'teams-db')),
        query,
      },
    });

    const teams = await new TeamNotionAdapter('token', 'teams-ds', notion).loadTeams();

    expect(teams.map(team => team.id)).toEqual(['team-1', 'team-2']);
    expect(query).toHaveBeenCalledWith({
      data_source_id: 'teams-ds',
      start_cursor: undefined,
      page_size: 100,
    });
    expect(query).toHaveBeenCalledWith({
      data_source_id: 'teams-ds',
      start_cursor: 'team-page-2',
      page_size: 100,
    });
  });

  it('rejects a direct data-source title mismatch before querying rows', async () => {
    const query = vi.fn();
    const notion = asClient({
      search: vi.fn(async ({ query: title }: { query: string }) => ({
        results: [dataSource(`${title}-ds`, title)],
        has_more: false,
        next_cursor: null,
      })),
      databases: {
        retrieve: vi.fn(async () => {
          throw new Error('not a database');
        }),
      },
      dataSources: {
        retrieve: vi.fn(async () => dataSource('teams-ds', 'Different Teams', 'teams-db')),
        query,
      },
    });

    await expect(new TeamNotionAdapter('token', 'teams-ds', notion).loadTeams()).resolves.toEqual(
      [],
    );
    expect(query).not.toHaveBeenCalled();
  });

  it('resolves a legacy configured database and paginates its child data source', async () => {
    const query = vi.fn(async ({ start_cursor }: { start_cursor?: string }) =>
      start_cursor
        ? {
            results: [
              page('legacy-page-2', {
                TeamId: textProperty('legacy-team-2'),
                Name: textProperty('Legacy Team Two'),
              }),
            ],
            has_more: false,
            next_cursor: null,
          }
        : {
            results: [
              page('legacy-page-1', {
                TeamId: textProperty('legacy-team-1'),
                Name: textProperty('Legacy Team One'),
              }),
            ],
            has_more: true,
            next_cursor: 'legacy-page-2',
          },
    );
    const notion = asClient({
      blocks: {
        children: {
          list: vi.fn(async () => ({ results: [] })),
        },
      },
      databases: {
        retrieve: vi.fn(async () =>
          database('teams-db', 'Collab Teams', [{ id: 'teams-ds', name: 'Collab Teams' }]),
        ),
      },
      dataSources: {
        retrieve: vi.fn(async ({ data_source_id }: { data_source_id: string }) => {
          if (data_source_id === 'teams-db') throw new Error('not a data source');
          return dataSource('teams-ds', 'Collab Teams', 'teams-db');
        }),
        query,
      },
    });
    const reader = new LegacyTeamNotionRosterReader('token', 'teams-db', notion);

    await expect(reader.loadTeams()).resolves.toEqual([
      expect.objectContaining({ id: 'legacy-team-1', name: 'Legacy Team One' }),
      expect.objectContaining({ id: 'legacy-team-2', name: 'Legacy Team Two' }),
    ]);
    expect(reader.discoveredDatabaseId).toBe('teams-db');
    expect(query).toHaveBeenNthCalledWith(2, {
      data_source_id: 'teams-ds',
      start_cursor: 'legacy-page-2',
      page_size: 100,
    });
  });
});
