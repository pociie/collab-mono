import { Client } from '@notionhq/client';
import { parse } from 'yaml';
import type { WorkAreaDto } from '@collab/team-contracts';
import type { TeamStoreRecord } from '../storage/team-record.js';
import type { ColabTeamRoster } from '../storage/team-collab.js';

// Notion select option colors → CSS hex values
const NOTION_COLOR_HEX: Record<string, string> = {
  default: '#6B7280',
  gray:    '#6B7280',
  brown:   '#92400E',
  orange:  '#EA580C',
  yellow:  '#CA8A04',
  green:   '#16A34A',
  blue:    '#2563EB',
  purple:  '#7C3AED',
  pink:    '#DB2777',
  red:     '#DC2626',
};

// ── Notion 페이지 본문에서 YAML 추출 ──────────────────────────────────────────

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

// ── 어댑터 ────────────────────────────────────────────────────────────────────

export class TeamNotionAdapter {
  private readonly notion: Client;
  private readonly databaseId: string;
  private readonly documentsDbId: string;
  discoveredDatabaseId: string | undefined;

  constructor(apiKey: string, databaseId: string, documentsDbId = '') {
    this.notion = new Client({ auth: apiKey });
    this.databaseId = databaseId;
    this.documentsDbId = documentsDbId;
  }

  /**
   * Notion 문서 DB의 WorkAreaId(또는 Category) select 옵션을 읽어 WorkAreaDto 배열로 반환.
   * YAML 팀 로스터에 workAreas가 정의되지 않은 경우 폴백 출처로 사용한다.
   */
  private async fetchDocumentDbWorkAreas(): Promise<WorkAreaDto[]> {
    if (!this.documentsDbId) return [];
    try {
      const db = await this.notion.databases.retrieve({ database_id: this.documentsDbId });
      const props = db.properties as Record<string, {
        type: string;
        select?: { options: { name: string; color: string }[] };
      }>;

      const options =
        props['WorkAreaId']?.select?.options ??
        props['Category']?.select?.options ?? [];

      return options
        .filter(o => o.name && o.name !== 'default')
        .map((o, index) => ({
          workAreaId: o.name,
          label: o.name,
          color: NOTION_COLOR_HEX[o.color] ?? NOTION_COLOR_HEX['default'],
          order: index,
        }));
    } catch {
      return [];
    }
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
        } catch { /* try next DB */ }
      }
    } catch { /* search unavailable */ }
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

        // 페이지 본문 YAML 전체 파싱 (teams.collab.yaml 포맷)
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
          } catch { /* next fallback */ }
        }

        // YAML 파싱 실패 시 properties에서 단일 팀 조립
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

    const deduped = [...new Map(teams.map(team => [team.id, team])).values()];

    // YAML 로스터에 workAreas가 없는 팀이 있으면 문서 DB Category 옵션으로 채운다.
    const teamsWithoutAreas = deduped.filter(t => t.workAreas.length === 0);
    if (teamsWithoutAreas.length > 0) {
      const docWorkAreas = await this.fetchDocumentDbWorkAreas();
      if (docWorkAreas.length > 0) {
        for (const team of teamsWithoutAreas) {
          team.workAreas = docWorkAreas;
        }
      }
    }

    return deduped;
  }
}
