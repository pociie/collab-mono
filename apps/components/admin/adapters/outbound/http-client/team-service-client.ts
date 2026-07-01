import {
  parseTeamDashboardSummary,
  type TeamDashboardSummaryDto,
} from '../../../domain/team-read-model/team-dashboard-summary.js';
import {
  parseTeamNavigation,
  type TeamNavigationDto,
} from '../../../domain/team-read-model/team-navigation.js';
import {
  parsePersonalSettings,
  type PersonalSettingsDto,
  type UpdatePersonalSettingsDto,
} from '../../../domain/personal-settings/personal-settings.js';
import {
  parseWorkAreaCatalog,
  type WorkAreaCatalogDto,
} from '../../../domain/work-area-catalog/work-area.js';
import type { WorkspaceContextDto } from '../../../domain/team-read-model/workspace-context.js';
import {
  parsePluginSettings,
  type PluginSettingsDto,
} from '../../../domain/plugin-settings/plugin-settings.js';
import type { StorageAdapterKind, StorageEndpointStatusDto } from '../../../domain/storage-endpoint/storage.js';

export type { StorageAdapterKind, StorageEndpointStatusDto } from '../../../domain/storage-endpoint/storage.js';

export class TeamServiceClientError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'TeamServiceClientError';
  }
}

export interface SynchronizationScope {
  teamId?: string;
  projectId?: string;
  workAreaIds?: string[];
}

export interface TeamServiceClient {
  getDashboardSummary(teamId: string): Promise<TeamDashboardSummaryDto>;
  getNavigation(activeTeamId?: string): Promise<TeamNavigationDto>;
  getStorageStatus(): Promise<StorageEndpointStatusDto>;
  getPersonalSettings(userId: string): Promise<PersonalSettingsDto>;
  updatePersonalSettings(dto: UpdatePersonalSettingsDto): Promise<PersonalSettingsDto>;
  getWorkAreaCatalog(teamId: string): Promise<WorkAreaCatalogDto>;
  /** Phase 7 item 13: Fetch team context for RSC workspace snapshot composition. */
  getWorkspaceContext(teamId: string, userId: string): Promise<WorkspaceContextDto>;
  /**
   * Returns the slotPluginMap filtered to only the slots owned by the given
   * serviceId (e.g. 'workspace.rsc', 'report.rsc'). Use this during RSC
   * rendering instead of getWorkspaceContext to avoid fetching heavy team data.
   */
  getPluginSettings(userId: string, serviceId: string): Promise<PluginSettingsDto>;
  sync(scope?: SynchronizationScope): Promise<void>;
}

export function createTeamServiceClient(options: {
  baseUrl: string;
  fetch?: typeof globalThis.fetch;
}): TeamServiceClient {
  const request = options.fetch ?? globalThis.fetch;
  const baseUrl = options.baseUrl.replace(/\/$/, '');

  return {
    async getNavigation(activeTeamId) {
      const query = activeTeamId
        ? `?activeTeamId=${encodeURIComponent(activeTeamId)}`
        : '';
      try {
        const response = await request(
          `${baseUrl}/team/navigation${query}`,
          { cache: 'no-store' },
        );

        if (!response.ok) {
          throw new TeamServiceClientError(
            `Team service responded with ${response.status}.`,
            response.status,
          );
        }

        return parseTeamNavigation(await response.json());
      } catch (error) {
        if (error instanceof TeamServiceClientError) throw error;
        throw new TeamServiceClientError(
          error instanceof Error ? error.message : 'Team service request failed.',
        );
      }
    },

    async getDashboardSummary(teamId) {
      try {
        const response = await request(
          `${baseUrl}/team/dashboard-summary?teamId=${encodeURIComponent(teamId)}`,
          { cache: 'no-store' },
        );

        if (!response.ok) {
          throw new TeamServiceClientError(
            `Team service responded with ${response.status}.`,
            response.status,
          );
        }

        return parseTeamDashboardSummary(await response.json());
      } catch (error) {
        if (error instanceof TeamServiceClientError) throw error;
        throw new TeamServiceClientError(
          error instanceof Error ? error.message : 'Team service request failed.',
        );
      }
    },

    async getStorageStatus() {
      try {
        const response = await request(
          `${baseUrl}/admin/storage`,
          { cache: 'no-store' },
        );

        if (!response.ok) {
          throw new TeamServiceClientError(
            `Team service responded with ${response.status}.`,
            response.status,
          );
        }

        return response.json() as Promise<StorageEndpointStatusDto>;
      } catch (error) {
        if (error instanceof TeamServiceClientError) throw error;
        throw new TeamServiceClientError(
          error instanceof Error ? error.message : 'Team service request failed.',
        );
      }
    },

    async getPersonalSettings(userId) {
      try {
        const response = await request(
          `${baseUrl}/team/personal-settings?userId=${encodeURIComponent(userId)}`,
          { cache: 'no-store' },
        );
        if (!response.ok) {
          throw new TeamServiceClientError(
            `Team service responded with ${response.status}.`,
            response.status,
          );
        }
        return parsePersonalSettings(await response.json());
      } catch (error) {
        if (error instanceof TeamServiceClientError) throw error;
        throw new TeamServiceClientError(
          error instanceof Error ? error.message : 'Team service request failed.',
        );
      }
    },

    async updatePersonalSettings(dto) {
      try {
        const response = await request(`${baseUrl}/team/personal-settings`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(dto),
          cache: 'no-store',
        });
        if (!response.ok) {
          throw new TeamServiceClientError(
            `Team service responded with ${response.status}.`,
            response.status,
          );
        }
        return parsePersonalSettings(await response.json());
      } catch (error) {
        if (error instanceof TeamServiceClientError) throw error;
        throw new TeamServiceClientError(
          error instanceof Error ? error.message : 'Team service request failed.',
        );
      }
    },

    async getWorkAreaCatalog(teamId) {
      try {
        const response = await request(
          `${baseUrl}/team/work-areas?teamId=${encodeURIComponent(teamId)}`,
          { cache: 'no-store' },
        );
        if (!response.ok) {
          throw new TeamServiceClientError(
            `Team service responded with ${response.status}.`,
            response.status,
          );
        }
        return parseWorkAreaCatalog(await response.json());
      } catch (error) {
        if (error instanceof TeamServiceClientError) throw error;
        throw new TeamServiceClientError(
          error instanceof Error ? error.message : 'Team service request failed.',
        );
      }
    },

    async getWorkspaceContext(teamId, userId) {
      try {
        const params = new URLSearchParams({ teamId, userId });
        const response = await request(
          `${baseUrl}/team/workspace-context?${params.toString()}`,
          { cache: 'no-store' },
        );
        if (!response.ok) {
          throw new TeamServiceClientError(
            `Team service responded with ${response.status}.`,
            response.status,
          );
        }
        return response.json() as Promise<WorkspaceContextDto>;
      } catch (error) {
        if (error instanceof TeamServiceClientError) throw error;
        throw new TeamServiceClientError(
          error instanceof Error ? error.message : 'Team service request failed.',
        );
      }
    },

    async getPluginSettings(userId, serviceId) {
      try {
        const params = new URLSearchParams({ userId, serviceId });
        const response = await request(
          `${baseUrl}/team/plugin-settings?${params.toString()}`,
          { cache: 'no-store' },
        );
        if (!response.ok) {
          throw new TeamServiceClientError(
            `Team service responded with ${response.status}.`,
            response.status,
          );
        }
        return parsePluginSettings(await response.json());
      } catch (error) {
        if (error instanceof TeamServiceClientError) throw error;
        throw new TeamServiceClientError(
          error instanceof Error ? error.message : 'Team service request failed.',
        );
      }
    },

    async sync(_scope) {
      try {
        const response = await request(`${baseUrl}/admin/storage/reload`, {
          method: 'POST',
          cache: 'no-store',
        });
        if (!response.ok) {
          throw new TeamServiceClientError(
            `Team service sync responded with ${response.status}.`,
            response.status,
          );
        }
      } catch (error) {
        if (error instanceof TeamServiceClientError) throw error;
        throw new TeamServiceClientError(
          error instanceof Error ? error.message : 'Team service sync failed.',
        );
      }
    },
  };
}
