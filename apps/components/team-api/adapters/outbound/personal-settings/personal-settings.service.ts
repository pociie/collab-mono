import { Injectable } from '@nestjs/common';
import {
  createTeamPersonalSettingsStore,
  createTeamRuntimeProfileWriter,
  type CollabPersonalSettings,
  type TeamPersonalSettingsStore,
  type TeamRuntimeProfileWriter,
} from '@collab/feature-team-collaboration/composition';
import { StorageConfigService } from '../storage/runtime-config/storage-config.service.js';
import type {
  TeamStoreRecord,
} from '@collab/feature-team-collaboration/read-model';
import type {
  PersonalAgentOverride,
  ModelAuthEntry,
  PersonalAgentSettingsDto,
} from '@collab/app-team-api';

export type { PersonalAgentSettingsDto };

export interface PersonalSettingsDto {
  userId: string;
  activeTeamId: string;
  activeProjectId: string;
  assignedWorkAreaIds: string[];
  role?: string;
  slotPluginMap: Record<string, string[]>;
}

export interface UpdatePersonalSettingsInput {
  userId: string;
  activeTeamId?: string;
  activeProjectId?: string;
  assignedWorkAreaIds?: string[];
  role?: string;
  slotPluginMap?: Record<string, string[]>;
}

export interface UpdatePersonalAgentSettingsInput {
  userId: string;
  overrides?: PersonalAgentOverride[];
  modelAuth?: ModelAuthEntry[];
}

@Injectable()
export class PersonalSettingsService {
  private readonly adapter: TeamPersonalSettingsStore;
  private readonly runtimeProfileArtifact: TeamRuntimeProfileWriter;

  constructor(config: StorageConfigService) {
    this.adapter = createTeamPersonalSettingsStore(config);
    this.runtimeProfileArtifact = createTeamRuntimeProfileWriter(config);
  }

  async findByUser(userId: string): Promise<PersonalSettingsDto | undefined> {
    const all = await this.adapter.readAll();
    const found = all.find(s => s.userId === userId);
    if (!found) return undefined;
    return this.toDto(found);
  }

  /**
   * Updates personal settings for a user, validating Team/Project relationships
   * against the loaded team records. Auto-corrects invalid projectId to the
   * first active project in the selected team (per plan section 4).
   */
  async update(
    input: UpdatePersonalSettingsInput,
    teams: TeamStoreRecord[],
  ): Promise<PersonalSettingsDto> {
    const all = await this.adapter.readAll();
    const idx = all.findIndex(s => s.userId === input.userId);
    const existing: CollabPersonalSettings = idx >= 0
      ? all[idx]!
      : { userId: input.userId, activeTeamId: '', activeProjectId: '', assignedWorkAreaIds: [], role: undefined };

    const resolvedTeamId = input.activeTeamId ?? existing.activeTeamId;
    const team = teams.find(t => t.id === resolvedTeamId);

    let resolvedProjectId = input.activeProjectId ?? existing.activeProjectId;
    let resolvedWorkAreaIds = input.assignedWorkAreaIds ?? existing.assignedWorkAreaIds;

    if (team) {
      const validProject = team.projects.find(p => p.id === resolvedProjectId);
      if (!validProject && team.projects.length > 0) {
        resolvedProjectId = team.projects[0]!.id;
      }
    }

    resolvedWorkAreaIds = [...new Set(resolvedWorkAreaIds)];

    const updated: CollabPersonalSettings = {
      userId: input.userId,
      activeTeamId: resolvedTeamId,
      activeProjectId: resolvedProjectId,
      assignedWorkAreaIds: resolvedWorkAreaIds,
      role: input.role ?? existing.role,
      slotPluginMap: input.slotPluginMap ?? existing.slotPluginMap,
    };

    if (idx >= 0) {
      all[idx] = updated;
    } else {
      all.push(updated);
    }

    await this.adapter.writeAll(all);
    await this.runtimeProfileArtifact.writeUserProfile(updated);
    return this.toDto(updated);
  }

  async findAgentSettingsByUser(userId: string): Promise<PersonalAgentSettingsDto | undefined> {
    const all = await this.adapter.readAll();
    const found = all.find(s => s.userId === userId);
    if (!found) return undefined;
    return {
      userId: found.userId,
      overrides: found.workflowOverrides ?? [],
      modelAuth: found.modelAuth ?? [],
    };
  }

  async updateAgentSettings(input: UpdatePersonalAgentSettingsInput): Promise<PersonalAgentSettingsDto> {
    const all = await this.adapter.readAll();
    const idx = all.findIndex(s => s.userId === input.userId);
    const existing: CollabPersonalSettings = idx >= 0
      ? all[idx]!
      : { userId: input.userId, activeTeamId: '', activeProjectId: '', assignedWorkAreaIds: [] };

    const updated: CollabPersonalSettings = {
      ...existing,
      workflowOverrides: input.overrides ?? existing.workflowOverrides,
      modelAuth: input.modelAuth ?? existing.modelAuth,
    };

    if (idx >= 0) {
      all[idx] = updated;
    } else {
      all.push(updated);
    }

    await this.adapter.writeAll(all);
    await this.runtimeProfileArtifact.writeUserProfile(updated);
    return {
      userId: updated.userId,
      overrides: updated.workflowOverrides ?? [],
      modelAuth: updated.modelAuth ?? [],
    };
  }

  private toDto(s: CollabPersonalSettings): PersonalSettingsDto {
    return {
      userId: s.userId,
      activeTeamId: s.activeTeamId,
      activeProjectId: s.activeProjectId,
      assignedWorkAreaIds: s.assignedWorkAreaIds,
      role: s.role,
      slotPluginMap: s.slotPluginMap ?? {},
    };
  }
}
