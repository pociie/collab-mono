import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { defaultModelProviders } from '@collab/service-team';
import type { OnModuleInit } from '@nestjs/common';
import type {
  TeamDashboardSummaryDto,
  TeamNavigationDto,
  WorkAreaCatalogDto,
  WorkspaceContextDto,
} from '@collab/service-team';
import type { TeamStoreRecord } from './team-record.js';
import { TeamObsidianAdapter } from './team-obsidian.adapter.js';
import { TeamNotionAdapter } from './team-notion.adapter.js';
import {
  StorageConfigService,
  type StorageAdapterType,
  type StorageStatus,
} from './storage-config.service.js';
import {
  parseDevBootstrapEnv,
  validateDevBootstrap,
  type DevBootstrapResult,
} from './dev-bootstrap.js';
import type { TeamAgentSettingsDto } from '../contracts/agent-settings.js';
import { AgentRuntimeProfileArtifactAdapter } from './agent-runtime-profile-artifact.adapter.js';

@Injectable()
export class TeamReadRepository implements OnModuleInit {
  private teams: TeamStoreRecord[] = [];
  private loadedAt = 0;
  private revision = 'unloaded';
  private lastSyncedAt?: string;
  private lastError?: string;
  private reloadPromise?: Promise<void>;
  private _bootstrap: DevBootstrapResult | undefined;

  constructor(private readonly config: StorageConfigService) {}

  async onModuleInit(): Promise<void> {
    await this.reloadFromAdapter(this.config.adapter);
  }

  async ensureFresh(): Promise<void> {
    if (Date.now() - this.loadedAt < this.config.refreshMs) return;
    await this.reloadFromAdapter(this.config.adapter);
  }

  async setAdapter(adapter: StorageAdapterType): Promise<void> {
    await this.reloadFromAdapter(adapter, true);
    await this.config.setAdapter(adapter);
  }

  async reload(): Promise<void> {
    await this.reloadFromAdapter(this.config.adapter);
  }

  allTeams(): TeamStoreRecord[] {
    return this.teams;
  }

  get bootstrap(): DevBootstrapResult | undefined {
    return this._bootstrap;
  }

  get status(): StorageStatus {
    return {
      ...this.config.status,
      revision:    this.revision,
      lastSyncedAt: this.lastSyncedAt,
      teamCount:   this.teams.length,
      refreshMs:   this.config.refreshMs,
      error:       this.lastError,
    };
  }

  async testAdapter(
    adapter: StorageAdapterType,
    overrides: { notionToken?: string; notionTeamsDbId?: string; notionDocumentsDbId?: string; obsidianApiUrl?: string; obsidianApiKey?: string } = {},
  ): Promise<{ ok: boolean; teamCount?: number; teamsDbId?: string; error?: string }> {
    try {
      let loaded: TeamStoreRecord[];
      if (adapter === 'obsidian') {
        const apiUrl = overrides.obsidianApiUrl ?? this.config.obsidianApiUrl;
        const apiKey = overrides.obsidianApiKey ?? this.config.obsidianApiKey;
        loaded = await new TeamObsidianAdapter(apiUrl, apiKey).loadTeams();
        return { ok: true, teamCount: loaded.length };
      } else {
        const token      = overrides.notionToken          ?? this.config.notionToken;
        const dbId       = overrides.notionTeamsDbId      ?? this.config.notionTeamsDbId;
        const docsDbId   = overrides.notionDocumentsDbId  ?? this.config.notionDocumentsDbId;
        const adapter = new TeamNotionAdapter(token, dbId, docsDbId);
        loaded = await adapter.loadTeams();
        return { ok: true, teamCount: loaded.length, teamsDbId: adapter.discoveredDatabaseId || dbId || undefined };
      }
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : String(error) };
    }
  }

  findNavigation(requestedTeamId?: string): TeamNavigationDto {
    const activeTeam =
      this.teams.find(team => team.id === requestedTeamId) ?? this.teams[0];

    if (!activeTeam) {
      return { activeTeamId: '', teams: [], members: [] };
    }

    return {
      activeTeamId: activeTeam.id,
      teams: this.teams.map(team => ({
        id:       team.id,
        name:     team.name,
        short:    team.short,
        accent:   team.accent,
        language: team.language,
        role:     team.role,
      })),
      members: activeTeam.members.map(member => ({
        userId:      member.userId,
        displayName: member.displayName,
        initials:    member.initials,
        color:       member.color,
        presence:    member.presence,
      })),
    };
  }

  findWorkAreaCatalog(teamId: string): WorkAreaCatalogDto | undefined {
    const team = this.teams.find(candidate => candidate.id === teamId);
    if (!team) return undefined;
    return { teamId, workAreas: team.workAreas };
  }

  findDashboard(teamId: string): TeamDashboardSummaryDto | undefined {
    const team = this.teams.find(candidate => candidate.id === teamId);
    if (!team) return undefined;

    return {
      teamId: team.id,
      members: team.members.map(({
        presence: _presence,
        ...member
      }) => ({
        ...member,
        assignedDays:  member.assignedDays ?? member.activeMissionCount * 1.25,
        capacityDays:  member.capacityDays ?? 5,
      })),
      projects: team.projects.map(project => ({ ...project })),
    };
  }

  async findAgentSettings(teamId: string): Promise<TeamAgentSettingsDto> {
    if (this.config.adapter !== 'obsidian') {
      return { teamId, defaultModel: 'codex-mini-latest', modelProviders: defaultModelProviders(), entries: [], declarations: [] };
    }
    const adapter = new TeamObsidianAdapter(this.config.obsidianApiUrl, this.config.obsidianApiKey);
    const raw = await adapter.loadAgentSettings();
    return {
      teamId,
      ...raw,
      modelProviders: raw.modelProviders.length > 0 ? raw.modelProviders : defaultModelProviders(),
    };
  }

  async updateAgentSettings(dto: TeamAgentSettingsDto): Promise<void> {
    if (this.config.adapter !== 'obsidian') return;
    const adapter = new TeamObsidianAdapter(this.config.obsidianApiUrl, this.config.obsidianApiKey);
    await adapter.writeAgentSettings(dto.teamId, dto);
    await new AgentRuntimeProfileArtifactAdapter(this.config).writeTeamProfile(dto);
  }

  findWorkspaceContext(teamId: string, userId: string): WorkspaceContextDto | undefined {
    const team = this.teams.find(t => t.id === teamId);
    if (!team) return undefined;

    const users = team.members.map(m => ({
      userId: m.userId,
      displayName: m.displayName,
    }));

    const teams = [{
      teamId: team.id,
      name: team.name,
      short: team.short,
      accent: team.accent,
      language: team.language,
      status: 'active' as const,
    }];

    const memberships = (team.rawMemberships ?? []).map(m => ({
      teamId: m.teamId,
      userId: m.userId,
      role: (m.role ?? 'member') as 'owner' | 'member' | 'observer',
    }));

    const projects = (team.rawProjects ?? []).map(p => ({
      projectId: p.projectId,
      teamId: p.teamId,
      name: p.name,
      description: p.description,
      color: p.color,
      status: p.status,
      activeWorkAreaIds: p.activeWorkAreaIds,
    }));

    const workAreas = team.workAreas.map(wa => ({
      workAreaId: wa.workAreaId,
      label: wa.label,
      color: wa.color,
      description: wa.description,
      order: wa.order,
    }));

    const firstProject = (team.rawProjects ?? [])[0];
    const membership = (team.rawMemberships ?? []).find(m => m.userId === userId);

    return {
      users,
      teams,
      memberships,
      projects,
      workAreas,
      personalContext: {
        userId,
        activeTeamId: teamId,
        activeProjectId: firstProject?.projectId ?? '',
        assignedWorkAreaIds: [],
        role: membership?.role,
        slotPluginMap: {},
      },
    };
  }

  private async reloadFromAdapter(
    adapter: StorageAdapterType,
    propagateError = false,
  ): Promise<void> {
    if (this.reloadPromise) return this.reloadPromise;

    const reload = (async () => {
      try {
        let loaded: TeamStoreRecord[];
        if (adapter === 'obsidian') {
          loaded = await new TeamObsidianAdapter(
            this.config.obsidianApiUrl,
            this.config.obsidianApiKey,
          ).loadTeams();
        } else {
          loaded = await new TeamNotionAdapter(
            this.config.notionToken,
            this.config.notionTeamsDbId,
            this.config.notionDocumentsDbId,
          ).loadTeams();
        }

        this.teams       = loaded;
        this.revision    = createHash('sha1')
          .update(adapter)
          .update(JSON.stringify(loaded))
          .digest('hex')
          .slice(0, 12);
        this.lastSyncedAt = new Date().toISOString();
        this.lastError    = loaded.length === 0
          ? `${adapter} 저장소에 팀 데이터가 없습니다. Vault에 팀 정보를 추가하세요.`
          : undefined;
        this._bootstrap  = validateDevBootstrap(parseDevBootstrapEnv(), loaded);
      } catch (error) {
        this.lastError = error instanceof Error ? error.message : String(error);
        if (propagateError) throw error;
      } finally {
        this.loadedAt = Date.now();
      }
    })();

    this.reloadPromise = reload;
    try {
      await reload;
    } finally {
      if (this.reloadPromise === reload) this.reloadPromise = undefined;
    }
  }
}
