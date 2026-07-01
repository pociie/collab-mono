import { parse, stringify } from 'yaml';
import { defaultModelProviders } from '@collab/team-contracts';
import { ObsidianApiClient } from './obsidian-api-client.js';
import type { TeamStoreRecord, TeamStoreMember } from '../storage/team-record.js';
import type { ColabTeamRoster } from '../storage/team-collab.js';
import type {
  CollabTeamsFile,
  CollabUsersFile,
  CollabMembershipsFile,
  CollabProjectsFile,
  CollabWorkAreasFile,
  CollabWorkArea,
  CollabUser,
  CollabTeam,
  CollabTeamMembership,
  CollabProject,
  CollabAgentsFile,
} from '../storage/team-contracts.js';
import { computeInitials, computeAvatarColor } from '../storage/team-contracts.js';
import type {
  CollabAgentEntry,
  LocalWorkflowDeclaration,
  ModelProvider,
  TeamAgentSettingsDto,
} from '@collab/team-contracts';

/**
 * Reads team data from an Obsidian vault via the Local REST API plugin.
 *
 * Priority order:
 *   1. collab/settings/ — normalized minimal files (new format)
 *        teams.collab.yaml + users.collab.yaml + memberships.collab.yaml
 *        + projects.collab.yaml
 *   2. collab/teams/roster.md — legacy single-file roster (kind: team-roster)
 *   3. collab/teams/{teamId}/roster.md — per-team legacy fallback
 */
export class TeamObsidianAdapter {
  private readonly client: ObsidianApiClient;

  constructor(apiUrl: string, apiKey: string) {
    this.client = new ObsidianApiClient(apiUrl, apiKey);
  }

  async loadTeams(): Promise<TeamStoreRecord[]> {
    // 1. New normalized settings (separate files)
    const fromSettings = await this.tryNormalizedSettings();
    if (fromSettings.length > 0) return fromSettings;

    // 2. Legacy single-file roster
    const rootRoster = await this.tryRootRoster();
    if (rootRoster.length > 0) return rootRoster;

    // 3. Legacy per-team subdirectories
    const fromDirs = await this.scanTeamDirectories();
    if (fromDirs.length > 0) return fromDirs;

    // 4. Vault is accessible but has no team data — scaffold empty settings files.
    await this.initializeVaultSettings();
    return [];
  }

  async initializeVaultSettings(): Promise<void> {
    const files: [string, string][] = [
      ['collab/settings/teams.collab.yaml', 'kind: collab-teams\nversion: 1\nteams: []\n'],
      ['collab/settings/users.collab.yaml', 'kind: collab-users\nversion: 1\nusers: []\n'],
      ['collab/settings/memberships.collab.yaml', 'kind: collab-memberships\nversion: 1\nmemberships: []\n'],
      ['collab/settings/projects.collab.yaml', 'kind: collab-projects\nversion: 1\nprojects: []\n'],
      ['collab/settings/personal-settings.collab.yaml', 'kind: collab-personal-settings\nversion: 1\nsettings: []\n'],
      ['collab/settings/work-areas.collab.yaml', 'kind: collab-work-areas\nversion: 1\nworkAreas: []\n'],
    ];
    await Promise.allSettled(
      files.map(([path, content]) => this.client.writeFile(path, content)),
    );
  }

  // ── New normalized settings ─────────────────────────────────────────────────

  async loadAgentSettings(): Promise<{ entries: CollabAgentEntry[]; declarations: LocalWorkflowDeclaration[]; modelProviders: ModelProvider[]; defaultModel: string; contextEvidence?: TeamAgentSettingsDto['contextEvidence'] }> {
    const agentsRaw = await this.tryReadYaml<CollabAgentsFile>('collab/settings/agents.collab.yaml');
    const modelProviders = agentsRaw?.modelProviders ?? [];
    return {
      entries:        agentsRaw?.agents         ?? [],
      declarations:   agentsRaw?.workflows      ?? [],
      modelProviders: modelProviders.length > 0 ? modelProviders : defaultModelProviders(),
      defaultModel:   agentsRaw?.defaultModel   ?? process.env['COLLAB_DEFAULT_CODEX_MODEL'] ?? 'gpt-5.5',
      contextEvidence: agentsRaw?.contextEvidence,
    };
  }

  async writeAgentSettings(teamId: string, dto: TeamAgentSettingsDto): Promise<void> {
    const file: CollabAgentsFile = {
      kind: 'collab-agents',
      version: 1,
      defaultModel: dto.defaultModel,
      modelProviders: dto.modelProviders,
      agents: dto.entries,
      workflows: dto.declarations,
      contextEvidence: dto.contextEvidence,
    };
    await this.client.writeFile('collab/settings/agents.collab.yaml', stringify(file));
    void teamId;
  }

  private async tryNormalizedSettings(): Promise<TeamStoreRecord[]> {
    try {
      const [teamsRaw, usersRaw, membershipsRaw, projectsRaw, workAreasRaw] = await Promise.all([
        this.tryReadYaml<CollabTeamsFile>('collab/settings/teams.collab.yaml'),
        this.tryReadYaml<CollabUsersFile>('collab/settings/users.collab.yaml'),
        this.tryReadYaml<CollabMembershipsFile>('collab/settings/memberships.collab.yaml'),
        this.tryReadYaml<CollabProjectsFile>('collab/settings/projects.collab.yaml'),
        this.tryReadYaml<CollabWorkAreasFile>('collab/settings/work-areas.collab.yaml'),
      ]);

      if (!teamsRaw?.teams?.length) return [];

      const users: CollabUser[] = usersRaw?.users ?? [];
      const memberships: CollabTeamMembership[] = membershipsRaw?.memberships ?? [];
      const projects: CollabProject[] = projectsRaw?.projects ?? [];
      const workAreas: CollabWorkArea[] = workAreasRaw?.workAreas ?? [];

      return teamsRaw.teams.map(team =>
        this.composeTeamRecord(team, users, memberships, projects, workAreas),
      );
    } catch {
      return [];
    }
  }

  private composeTeamRecord(
    team: CollabTeam,
    users: CollabUser[],
    memberships: CollabTeamMembership[],
    projects: CollabProject[],
    workAreas: CollabWorkArea[],
  ): TeamStoreRecord {
    const teamMemberships = memberships.filter(m => m.teamId === team.teamId);
    const members: TeamStoreMember[] = teamMemberships.map(m => {
      const user = users.find(u => u.userId === m.userId);
      const displayName = user?.displayName ?? m.userId;
      return {
        userId: m.userId,
        displayName,
        role: m.role,
        // Computed from storage values — not stored in YAML
        initials: computeInitials(displayName),
        color: computeAvatarColor(m.userId),
        presence: 'offline' as const,
        // Projected from Workspace at runtime (Phase 6)
        activeMissionCount: 0,
        completedMissionCount: 0,
      };
    });

    const teamProjects = projects.filter(p => p.teamId === team.teamId);

    return {
      id: team.teamId,
      name: team.name,
      short: team.short,
      accent: team.accent,
      language: team.language,
      role: 'Member',
      members,
      projects: teamProjects.map(p => ({
        id: p.projectId,
        name: p.name,
        description: p.description,
        color: p.color,
        status: p.status,
        // Runtime projections — zero until Workspace integration (Phase 2/6)
        repositoryCount: 0,
        activeAgentCount: 0,
        activeWorkAreaCount: p.activeWorkAreaIds.length,
      })),
      workAreas: workAreas.map(wa => ({
        workAreaId: wa.workAreaId,
        label: wa.label,
        color: wa.color,
        description: wa.description,
        order: wa.order,
      })),
      rawProjects: teamProjects,
      rawMemberships: teamMemberships,
    };
  }

  private async tryReadYaml<T>(path: string): Promise<T | null> {
    try {
      const content = await this.client.readFile(path);
      return parse(content) as T;
    } catch {
      return null;
    }
  }

  // ── Legacy fallbacks ────────────────────────────────────────────────────────

  private async tryRootRoster(): Promise<TeamStoreRecord[]> {
    try {
      const content = await this.client.readFile('collab/teams/roster.md');
      const frontmatter = extractFrontmatter(content);
      if (!frontmatter) return [];

      const roster = parse(frontmatter) as ColabTeamRoster;
      if (
        (roster.kind === 'team-roster' || roster.kind === 'collab-teams') &&
        Array.isArray(roster.teams)
      ) {
        return (roster.teams as unknown as Partial<TeamStoreRecord>[]).map(t => ({
          id: t.id ?? '',
          name: t.name ?? '',
          short: t.short ?? '',
          accent: t.accent ?? '#6B7280',
          language: t.language ?? 'Korean',
          role: t.role ?? 'Member',
          members: t.members ?? [],
          projects: t.projects ?? [],
          workAreas: t.workAreas ?? [],
        }));
      }
    } catch {
      // file not found — proceed to directory scan
    }
    return [];
  }

  private async scanTeamDirectories(): Promise<TeamStoreRecord[]> {
    const subdirs = await this.client.listSubdirectories('collab/teams');
    const teams: TeamStoreRecord[] = [];

    for (const teamId of subdirs) {
      try {
        const content = await this.client.readFile(`collab/teams/${teamId}/roster.md`);
        const frontmatter = extractFrontmatter(content);
        if (!frontmatter) continue;

        const roster = parse(frontmatter) as ColabTeamRoster;
        if (roster.kind === 'team-roster' && Array.isArray(roster.teams)) {
          teams.push(
            ...(roster.teams as unknown as Partial<TeamStoreRecord>[]).map(t => ({
              id: t.id ?? teamId,
              name: t.name ?? teamId,
              short: t.short ?? teamId.slice(0, 3).toUpperCase(),
              accent: t.accent ?? '#6B7280',
              language: t.language ?? 'Korean',
              role: t.role ?? 'Member',
              members: t.members ?? [],
              projects: t.projects ?? [],
              workAreas: t.workAreas ?? [],
            })),
          );
          continue;
        }

        const record = parse(frontmatter) as Partial<TeamStoreRecord>;
        if (record.id || teamId) {
          teams.push({
            id: record.id ?? teamId,
            name: record.name ?? teamId,
            short: record.short ?? teamId.slice(0, 3).toUpperCase(),
            accent: record.accent ?? '#6B7280',
            language: record.language ?? 'Korean',
            role: record.role ?? 'Member',
            members: record.members ?? [],
            projects: record.projects ?? [],
            workAreas: record.workAreas ?? [],
          });
        }
      } catch {
        continue;
      }
    }

    return [...new Map(teams.map(t => [t.id, t])).values()];
  }
}

function extractFrontmatter(markdown: string): string | null {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(markdown.trimStart());
  return match ? match[1] : null;
}
