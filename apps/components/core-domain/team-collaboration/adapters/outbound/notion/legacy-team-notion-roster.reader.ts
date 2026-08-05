import { Client } from '@notionhq/client';
import { parse } from 'yaml';
import type { TeamStoreRecord } from '../storage/team-record.js';
import type { ColabTeamRoster } from '../storage/team-collab.js';
import {
  queryAllTeamNotionPages,
  resolveExactTeamNotionDataSource,
  TEAM_NOTION_API_VERSION,
} from './notion-data-source.js';

async function extractYamlFromPage(notion: Client, pageId: string): Promise<string | null> {
  try {
    const blocks = await notion.blocks.children.list({ block_id: pageId, page_size: 100 });
    const chunks: string[] = [];

    for (const block of blocks.results) {
      if (block.object !== 'block') continue;
      const b = block as {
        type: string;
        code?: { rich_text: { plain_text: string }[]; language: string };
      };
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
  private readonly configuredResourceId: string;
  discoveredDatabaseId: string | undefined;

  constructor(apiKey: string, databaseId: string, notion?: Client) {
    this.notion =
      notion ??
      new Client({
        auth: apiKey,
        notionVersion: TEAM_NOTION_API_VERSION,
      });
    this.configuredResourceId = databaseId;
  }

  async loadTeams(): Promise<TeamStoreRecord[]> {
    const binding = await resolveExactTeamNotionDataSource(
      this.notion,
      this.configuredResourceId,
      'Collab Teams',
    );
    if (!binding) return [];

    const pages = await queryAllTeamNotionPages(this.notion, binding.dataSourceId);
    if (!pages) return [];
    this.discoveredDatabaseId = binding.databaseId;

    const teams: TeamStoreRecord[] = [];
    for (const page of pages) {
      const pageId = (page as { id?: string }).id;
      if (!pageId) continue;

      const yaml = await extractYamlFromPage(this.notion, pageId);
      if (yaml) {
        try {
          const roster = parse(yaml) as ColabTeamRoster;
          if (roster.kind === 'team-roster' && Array.isArray(roster.teams)) {
            teams.push(
              ...roster.teams.map(team => ({
                ...(team as unknown as TeamStoreRecord),
                workAreas: (team as unknown as Partial<TeamStoreRecord>).workAreas ?? [],
              })),
            );
            continue;
          }
        } catch {
          // Fall through to single-page properties below.
        }
      }

      const props = (
        page as {
          properties: Record<
            string,
            {
              rich_text?: { plain_text: string }[];
              title?: { plain_text: string }[];
            }
          >;
        }
      ).properties;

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

    return [...new Map(teams.map(team => [team.id, team])).values()];
  }
}
