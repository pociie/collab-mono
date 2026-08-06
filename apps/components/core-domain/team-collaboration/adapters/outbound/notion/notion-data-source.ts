import type { Client } from '@notionhq/client';

export const TEAM_NOTION_API_VERSION = '2025-09-03';

interface NotionRichText {
  plain_text: string;
}

export interface TeamNotionDataSourceBinding {
  dataSourceId: string;
  databaseId?: string;
}

function titleOf(resource: unknown): string {
  const title = (resource as { title?: NotionRichText[] }).title ?? [];
  return title.map(item => item.plain_text).join('');
}

function parentDatabaseId(resource: unknown): string | undefined {
  const parent = (
    resource as {
      parent?: { type?: string; database_id?: string };
    }
  ).parent;
  return parent?.type === 'database_id' ? parent.database_id : undefined;
}

function sameNotionId(left: string, right: string): boolean {
  return left.replaceAll('-', '').toLowerCase() === right.replaceAll('-', '').toLowerCase();
}

async function retrieveExactDataSource(
  notion: Client,
  dataSourceId: string,
  expectedTitle: string,
  expectedDatabaseId?: string,
): Promise<TeamNotionDataSourceBinding | undefined> {
  try {
    const dataSource = await notion.dataSources.retrieve({
      data_source_id: dataSourceId,
    });
    if (dataSource.object !== 'data_source' || titleOf(dataSource) !== expectedTitle) {
      return undefined;
    }

    const databaseId = parentDatabaseId(dataSource);
    if (expectedDatabaseId && (!databaseId || !sameNotionId(databaseId, expectedDatabaseId))) {
      return undefined;
    }

    return {
      dataSourceId: dataSource.id,
      ...(databaseId ? { databaseId } : {}),
    };
  } catch {
    return undefined;
  }
}

export async function resolveConfiguredTeamNotionDataSource(
  notion: Client,
  configuredResourceId: string,
  expectedTitle: string,
): Promise<TeamNotionDataSourceBinding | undefined> {
  const directDataSource = await retrieveExactDataSource(
    notion,
    configuredResourceId,
    expectedTitle,
  );
  if (directDataSource) return directDataSource;

  try {
    const database = await notion.databases.retrieve({
      database_id: configuredResourceId,
    });
    if (
      database.object !== 'database' ||
      titleOf(database) !== expectedTitle ||
      !('data_sources' in database) ||
      database.data_sources.length !== 1
    ) {
      return undefined;
    }

    const [child] = database.data_sources;
    if (!child || child.name !== expectedTitle) return undefined;

    return await retrieveExactDataSource(notion, child.id, expectedTitle, database.id);
  } catch {
    return undefined;
  }
}

export async function discoverExactTeamNotionDataSource(
  notion: Client,
  expectedTitle: string,
): Promise<TeamNotionDataSourceBinding | undefined> {
  const exactMatches: TeamNotionDataSourceBinding[] = [];
  const seenCursors = new Set<string>();
  let cursor: string | undefined;

  try {
    do {
      const response = await notion.search({
        filter: { value: 'data_source', property: 'object' },
        query: expectedTitle,
        page_size: 100,
        start_cursor: cursor,
      });

      for (const result of response.results) {
        if (result.object !== 'data_source' || titleOf(result) !== expectedTitle) {
          continue;
        }
        const databaseId = parentDatabaseId(result);
        exactMatches.push({
          dataSourceId: result.id,
          ...(databaseId ? { databaseId } : {}),
        });
      }

      if (!response.has_more) break;
      const nextCursor = response.next_cursor ?? undefined;
      if (!nextCursor || seenCursors.has(nextCursor)) return undefined;
      seenCursors.add(nextCursor);
      cursor = nextCursor;
    } while (cursor);
  } catch {
    return undefined;
  }

  return exactMatches.length === 1 ? exactMatches[0] : undefined;
}

export async function resolveExactTeamNotionDataSource(
  notion: Client,
  configuredResourceId: string,
  expectedTitle: string,
): Promise<TeamNotionDataSourceBinding | undefined> {
  return configuredResourceId
    ? resolveConfiguredTeamNotionDataSource(notion, configuredResourceId, expectedTitle)
    : discoverExactTeamNotionDataSource(notion, expectedTitle);
}

export async function queryAllTeamNotionPages(
  notion: Client,
  dataSourceId: string,
): Promise<unknown[] | undefined> {
  const pages: unknown[] = [];
  const seenCursors = new Set<string>();
  let cursor: string | undefined;

  try {
    do {
      const response = await notion.dataSources.query({
        data_source_id: dataSourceId,
        start_cursor: cursor,
        page_size: 100,
      });
      pages.push(...response.results.filter(page => page.object === 'page'));

      if (!response.has_more) break;
      const nextCursor = response.next_cursor ?? undefined;
      if (!nextCursor || seenCursors.has(nextCursor)) return undefined;
      seenCursors.add(nextCursor);
      cursor = nextCursor;
    } while (cursor);
  } catch {
    return undefined;
  }

  return pages;
}
