import { Client } from '@notionhq/client';
import { parse } from 'yaml';
import type { TeamStoreRecord } from '../storage/team-record.js';
import type { ColabTeamRoster } from '../storage/team-collab.js';

async function extractYamlFromPage(notion: Client, pageId: string): Promise<string | null> {
  try {
    const blocks = await notion.blocks.children.list({ block_id: pageId, page_size: 100 });
    const chunks: string[] = [];

    for (const block of blocks.results) {
      if (block.object !== 'block') continue;
      const b = block as { type: string; code?: { rich_text: { plain_text: string }[]; language: string } };
      if (b.type === 'code' && b.code?.language === 'yaml') {
        chunks.push(b.code.rich_text.map(rt => rt.plain_text).join(''));
      }
    }

    return chunks.length > 0 ? chunks.join('') : null;
  } catch {
    return null;
  }
}

export class LegacyTeamNotionRosterReader {
  private readonly notion: Client;
  private readonly databaseId: string;
  discoveredDatabaseId: string | undefined;

  constructor(apiKey: string, databaseId: string) {
    this.notion = new Client({ auth: apiKey });
    this.databaseId = databaseId;
  }

  private async findTeamsDatabase(): Promise<string | undefined> {
    try {
      const response = await this.notion.search({
        filter: { value: 'database', property: 'object' },
        page_size: 20,
      });
      for (const result of response.results) {
        if (result.object !== 'database') continue;
        const dbId = result.id;
        try {
          const pages = await this.notion.databases.query({ database_id: dbId, page_size: 5 });
          for (const page of pages.results) {
            if (page.object !== 'page') continue;
            const yaml = await extractYamlFromPage(this.notion, page.id);
            if (yaml) {
              const roster = parse(yaml) as ColabTeamRoster;
              if (roster.kind === 'team-roster' && Array.isArray(roster.teams)) {
                return dbId;
              }
            }
          }
        } catch {
          // Try next database.
        }
      }
    } catch {
      // Search unavailable.
    }
    return undefined;
  }

  async loadTeams(): Promise<TeamStoreRecord[]> {
    let resolvedDbId = this.databaseId;
    if (!resolvedDbId) {
      resolvedDbId = await this.findTeamsDatabase() ?? '';
      if (resolvedDbId) this.discoveredDatabaseId = resolvedDbId;
    }
    if (!resolvedDbId) return [];

    const teams: TeamStoreRecord[] = [];
    let cursor: string | undefined;

    do {
      const response = await this.notion.databases.query({
        database_id: resolvedDbId,
        start_cursor: cursor,
        page_size: 100,
      });

      for (const page of response.results) {
        if (page.object !== 'page') continue;

        const yaml = await extractYamlFromPage(this.notion, page.id);
        if (yaml) {
          try {
            const roster = parse(yaml) as ColabTeamRoster;
            if (roster.kind === 'team-roster' && Array.isArray(roster.teams)) {
              teams.push(...roster.teams.map(t => ({
                ...(t as unknown as TeamStoreRecord),
                workAreas: (t as unknown as Partial<TeamStoreRecord>).workAreas ?? [],
              })));
              continue;
            }
          } catch {
            // Fall through to single-page properties below.
          }
        }

        const props = (page as {
          properties: Record<string, {
            rich_text?: { plain_text: string }[];
            title?: { plain_text: string }[];
          }>;
        }).properties;

        const text = (key: string) =>
          props[key]?.rich_text?.[0]?.plain_text ?? props[key]?.title?.[0]?.plain_text ?? '';

        const teamId = text('TeamId');
        if (!teamId) continue;

        teams.push({
          id: teamId,
          name: text('Name') || text('name'),
          short: text('Short'),
          accent: text('Accent') || '#6B7280',
          language: text('Language') || 'English',
          role: text('Role') || 'Member',
          members: [],
          projects: [],
          workAreas: [],
        });
      }

      cursor = response.has_more ? (response.next_cursor ?? undefined) : undefined;
    } while (cursor);

    return [...new Map(teams.map(team => [team.id, team])).values()];
  }
}
