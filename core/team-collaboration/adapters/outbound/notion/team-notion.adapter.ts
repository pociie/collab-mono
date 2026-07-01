import { Client } from '@notionhq/client';
import type { WorkAreaDto } from '../../../read-model.js';
import type { TeamStoreMember, TeamStoreRecord } from '../storage/team-record.js';
import type {
  CollabMemberRole,
  CollabProject,
  CollabTeam,
  CollabTeamMembership,
  CollabUser,
  CollabWorkArea,
} from '../storage/team-contracts.js';
import { computeAvatarColor, computeInitials } from '../storage/team-contracts.js';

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

interface NotionRichText {
  plain_text: string;
}

interface NotionPageProperties {
  [key: string]: {
    type?: string;
    title?: NotionRichText[];
    rich_text?: NotionRichText[];
    select?: { name: string; color?: string } | null;
    multi_select?: { name: string; color?: string }[];
    number?: number | null;
  };
}

function titleOfDatabase(database: unknown): string {
  const title = (database as { title?: NotionRichText[] }).title ?? [];
  return title.map(t => t.plain_text).join('');
}

function pageProps(page: unknown): NotionPageProperties {
  return (page as { properties?: NotionPageProperties }).properties ?? {};
}

function text(props: NotionPageProperties, key: string): string {
  const prop = props[key];
  return prop?.rich_text?.map(t => t.plain_text).join('') ??
    prop?.title?.map(t => t.plain_text).join('') ??
    '';
}

function select(props: NotionPageProperties, key: string): string {
  return props[key]?.select?.name ?? '';
}

function multiSelect(props: NotionPageProperties, key: string): string[] {
  return props[key]?.multi_select?.map(item => item.name).filter(Boolean) ?? [];
}

function numberProp(props: NotionPageProperties, key: string): number | undefined {
  const value = props[key]?.number;
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function isDefined<T>(value: T | undefined): value is T {
  return value !== undefined;
}

function normalizeStatus(value: string): 'active' | 'archived' {
  return value.toLowerCase() === 'archived' ? 'archived' : 'active';
}

function normalizeRole(value: string): CollabMemberRole {
  const normalized = value.toLowerCase();
  if (normalized === 'owner' || normalized === 'observer') return normalized;
  return 'member';
}

// ── 어댑터 ────────────────────────────────────────────────────────────────────

export class TeamNotionAdapter {
  private readonly notion: Client;
  private readonly databaseId: string;
  discoveredDatabaseId: string | undefined;

  constructor(apiKey: string, databaseId: string) {
    this.notion = new Client({ auth: apiKey });
    this.databaseId = databaseId;
  }

  private async findDatabaseByTitle(title: string): Promise<string | undefined> {
    try {
      const response = await this.notion.search({
        filter: { value: 'database', property: 'object' },
        query: title,
        page_size: 10,
      });
      const database = response.results.find(result =>
        result.object === 'database' && titleOfDatabase(result) === title,
      );
      return database?.id;
    } catch {
      return undefined;
    }
  }

  private async queryAllPages(databaseId: string): Promise<unknown[]> {
    const pages: unknown[] = [];
    let cursor: string | undefined;

    do {
      const response = await this.notion.databases.query({
        database_id: databaseId,
        start_cursor: cursor,
        page_size: 100,
      });
      pages.push(...response.results.filter(page => page.object === 'page'));
      cursor = response.has_more ? (response.next_cursor ?? undefined) : undefined;
    } while (cursor);

    return pages;
  }

  private async tryNormalizedDatabases(): Promise<TeamStoreRecord[]> {
    const [teamsDbId, usersDbId, membershipsDbId, projectsDbId, workAreasDbId] =
      await Promise.all([
        this.databaseId ? Promise.resolve(this.databaseId) : this.findDatabaseByTitle('Collab Teams'),
        this.findDatabaseByTitle('Collab Users'),
        this.findDatabaseByTitle('Collab Memberships'),
        this.findDatabaseByTitle('Collab Projects'),
        this.findDatabaseByTitle('Collab Work Areas'),
      ]);

    if (!teamsDbId || !usersDbId || !membershipsDbId || !projectsDbId) return [];

    const [teamPages, userPages, membershipPages, projectPages, workAreaPages] =
      await Promise.all([
        this.queryAllPages(teamsDbId),
        this.queryAllPages(usersDbId),
        this.queryAllPages(membershipsDbId),
        this.queryAllPages(projectsDbId),
        workAreasDbId ? this.queryAllPages(workAreasDbId) : Promise.resolve([]),
      ]);

    this.discoveredDatabaseId = teamsDbId;

    const teams: CollabTeam[] = teamPages
      .map(page => {
        const props = pageProps(page);
        const teamId = text(props, 'TeamId');
        if (!teamId) return undefined;
        return {
          teamId,
          name: text(props, 'Name') || teamId,
          short: text(props, 'Short') || teamId.slice(0, 3).toUpperCase(),
          accent: text(props, 'Accent') || '#6B7280',
          language: text(props, 'Language') || 'Korean',
          status: normalizeStatus(select(props, 'Status') || text(props, 'Status')),
        } satisfies CollabTeam;
      })
      .filter(isDefined);

    const users: CollabUser[] = userPages
      .map(page => {
        const props = pageProps(page);
        const userId = text(props, 'UserId');
        if (!userId) return undefined;
        return {
          userId,
          displayName: text(props, 'DisplayName') || text(props, 'Name') || userId,
        } satisfies CollabUser;
      })
      .filter(isDefined);

    const memberships: CollabTeamMembership[] = membershipPages
      .map(page => {
        const props = pageProps(page);
        const teamId = text(props, 'TeamId');
        const userId = text(props, 'UserId');
        if (!teamId || !userId) return undefined;
        return {
          teamId,
          userId,
          role: normalizeRole(select(props, 'Role') || text(props, 'Role')),
        } satisfies CollabTeamMembership;
      })
      .filter(isDefined);

    const projects: CollabProject[] = projectPages
      .map((page): CollabProject | undefined => {
        const props = pageProps(page);
        const projectId = text(props, 'ProjectId');
        const teamId = text(props, 'TeamId');
        if (!projectId || !teamId) return undefined;
        const activeWorkAreaIds = multiSelect(props, 'ActiveWorkAreaIds');
        const description = text(props, 'Description');
        const color = text(props, 'Color');
        return {
          projectId,
          teamId,
          name: text(props, 'Name') || projectId,
          status: normalizeStatus(select(props, 'Status') || text(props, 'Status')),
          activeWorkAreaIds,
          ...(description ? { description } : {}),
          ...(color ? { color } : {}),
        } satisfies CollabProject;
      })
      .filter(isDefined);

    const explicitWorkAreas: CollabWorkArea[] = workAreaPages
      .map((page): CollabWorkArea | undefined => {
        const props = pageProps(page);
        const workAreaId = text(props, 'WorkAreaId');
        if (!workAreaId) return undefined;
        const description = text(props, 'Description');
        const color = text(props, 'Color') || NOTION_COLOR_HEX[select(props, 'Color')] || '';
        const order = numberProp(props, 'Order');
        return {
          workAreaId,
          label: text(props, 'Label') || text(props, 'Name') || workAreaId,
          ...(description ? { description } : {}),
          ...(color ? { color } : {}),
          ...(order !== undefined ? { order } : {}),
        } satisfies CollabWorkArea;
      })
      .filter(isDefined);

    const fallbackWorkAreas: CollabWorkArea[] = explicitWorkAreas.length > 0
      ? explicitWorkAreas
      : [...new Set(projects.flatMap(project => project.activeWorkAreaIds))]
          .map((workAreaId, order) => ({ workAreaId, label: workAreaId, order }));

    return teams.map(team =>
      this.composeNormalizedTeam(team, users, memberships, projects, fallbackWorkAreas),
    );
  }

  private composeNormalizedTeam(
    team: CollabTeam,
    users: CollabUser[],
    memberships: CollabTeamMembership[],
    projects: CollabProject[],
    workAreas: CollabWorkArea[],
  ): TeamStoreRecord {
    const teamMemberships = memberships.filter(membership => membership.teamId === team.teamId);
    const members: TeamStoreMember[] = teamMemberships.map(membership => {
      const user = users.find(candidate => candidate.userId === membership.userId);
      const displayName = user?.displayName ?? membership.userId;
      return {
        userId: membership.userId,
        displayName,
        role: membership.role,
        initials: computeInitials(displayName),
        color: computeAvatarColor(membership.userId),
        presence: 'offline',
        activeMissionCount: 0,
        completedMissionCount: 0,
      };
    });

    const teamProjects = projects.filter(project => project.teamId === team.teamId);
    const activeWorkAreaSet = new Set(teamProjects.flatMap(project => project.activeWorkAreaIds));
    const teamWorkAreas: WorkAreaDto[] = workAreas
      .filter(workArea => activeWorkAreaSet.size === 0 || activeWorkAreaSet.has(workArea.workAreaId))
      .map((workArea, index) => ({
        workAreaId: workArea.workAreaId,
        label: workArea.label,
        color: workArea.color,
        description: workArea.description,
        order: workArea.order ?? index,
      }));

    return {
      id: team.teamId,
      name: team.name,
      short: team.short,
      accent: team.accent,
      language: team.language,
      role: 'Member',
      members,
      projects: teamProjects.map(project => ({
        id: project.projectId,
        name: project.name,
        description: project.description,
        color: project.color,
        status: project.status,
        repositoryCount: 0,
        activeAgentCount: 0,
        activeWorkAreaCount: project.activeWorkAreaIds.length,
      })),
      workAreas: teamWorkAreas,
      rawProjects: teamProjects,
      rawMemberships: teamMemberships,
    };
  }

  async loadTeams(): Promise<TeamStoreRecord[]> {
    return this.tryNormalizedDatabases();
  }
}
