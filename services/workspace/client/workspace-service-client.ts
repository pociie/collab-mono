import {
  parseMissionWorkspaceSummary,
  type MissionWorkspaceSummaryDto,
} from '../contracts/mission-workspace-summary.js';
import {
  parseWorkspaceDashboardOverview,
  type WorkspaceDashboardOverviewDto,
} from '../contracts/dashboard-overview.js';
import {
  parseWorkspaceDashboardDeadlines,
  type WorkspaceDashboardDeadlinesDto,
} from '../contracts/dashboard-deadline.js';
import {
  parseProjectWorkspaceSnapshot,
  type ProjectWorkspaceSnapshotDto,
} from '../contracts/project-workspace-snapshot.js';
import type { WorkspaceDataDto } from '../contracts/workspace-data.js';

export class WorkspaceServiceClientError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'WorkspaceServiceClientError';
  }
}

export interface WorkspaceSynchronizationScope {
  teamId?: string;
  projectId?: string;
  workAreaIds?: string[];
}

export interface ProjectWorkspaceScope {
  teamId: string;
  projectId: string;
  userId: string;
}

export interface WorkspaceDataScope {
  teamId: string;
  projectId?: string;
}

export interface CreateWorkspaceDocumentInput {
  teamId: string;
  projectId: string;
  workAreaId: string;
  title: string;
  dueDate: string;
  markdown: string;
}

export interface CreateWorkspaceDocumentResult {
  documentId: string;
  path: string;
  revision: string;
  syncedAt?: string;
}

export interface WorkspaceServiceClient {
  getMissionSummary(missionId: string): Promise<MissionWorkspaceSummaryDto>;
  getDashboardOverview(teamId: string, activeDocId?: string): Promise<WorkspaceDashboardOverviewDto>;
  getDashboardDeadlines(teamId: string): Promise<WorkspaceDashboardDeadlinesDto>;
  /** Phase 6: Fetch the combined hydration snapshot for a project workspace. */
  getProjectWorkspaceSnapshot(scope: ProjectWorkspaceScope): Promise<ProjectWorkspaceSnapshotDto>;
  /** Phase 7 item 13: Fetch workspace-only data (docs + missions with overlay) for RSC composition. */
  getWorkspaceData(scope: WorkspaceDataScope): Promise<WorkspaceDataDto>;
  createDocument(input: CreateWorkspaceDocumentInput): Promise<CreateWorkspaceDocumentResult>;
  sync(scope?: WorkspaceSynchronizationScope): Promise<void>;
}

export function createWorkspaceServiceClient(options: {
  baseUrl: string;
  fetch?: typeof globalThis.fetch;
}): WorkspaceServiceClient {
  const request = options.fetch ?? globalThis.fetch;
  const baseUrl = options.baseUrl.replace(/\/$/, '');

  return {
    async getDashboardOverview(teamId, activeDocId) {
      try {
        const docParam = activeDocId ? `&activeDocId=${encodeURIComponent(activeDocId)}` : '';
        const response = await request(
          `${baseUrl}/workspace/dashboard-overview?teamId=${encodeURIComponent(teamId)}${docParam}`,
          { cache: 'no-store' },
        );

        if (!response.ok) {
          throw new WorkspaceServiceClientError(
            `Workspace service responded with ${response.status}.`,
            response.status,
          );
        }

        return parseWorkspaceDashboardOverview(await response.json());
      } catch (error) {
        if (error instanceof WorkspaceServiceClientError) throw error;
        throw new WorkspaceServiceClientError(
          error instanceof Error ? error.message : 'Workspace service request failed.',
        );
      }
    },

    async getMissionSummary(missionId) {
      try {
        const response = await request(
          `${baseUrl}/workspace/mission-summary?missionId=${encodeURIComponent(missionId)}`,
          { cache: 'no-store' },
        );

        if (!response.ok) {
          throw new WorkspaceServiceClientError(
            `Workspace service responded with ${response.status}.`,
            response.status,
          );
        }

        return parseMissionWorkspaceSummary(await response.json());
      } catch (error) {
        if (error instanceof WorkspaceServiceClientError) throw error;
        throw new WorkspaceServiceClientError(
          error instanceof Error ? error.message : 'Workspace service request failed.',
        );
      }
    },

    async getDashboardDeadlines(teamId) {
      try {
        const response = await request(
          `${baseUrl}/workspace/dashboard-deadlines?teamId=${encodeURIComponent(teamId)}`,
          { cache: 'no-store' },
        );

        if (!response.ok) {
          throw new WorkspaceServiceClientError(
            `Workspace service responded with ${response.status}.`,
            response.status,
          );
        }

        return parseWorkspaceDashboardDeadlines(await response.json());
      } catch (error) {
        if (error instanceof WorkspaceServiceClientError) throw error;
        throw new WorkspaceServiceClientError(
          error instanceof Error ? error.message : 'Workspace service request failed.',
        );
      }
    },

    async getProjectWorkspaceSnapshot({ teamId, projectId, userId }) {
      try {
        const params = new URLSearchParams({ teamId, projectId, userId });
        const response = await request(
          `${baseUrl}/workspace/project-snapshot?${params.toString()}`,
          { cache: 'no-store' },
        );
        if (!response.ok) {
          throw new WorkspaceServiceClientError(
            `Workspace service responded with ${response.status}.`,
            response.status,
          );
        }
        return parseProjectWorkspaceSnapshot(await response.json());
      } catch (error) {
        if (error instanceof WorkspaceServiceClientError) throw error;
        throw new WorkspaceServiceClientError(
          error instanceof Error ? error.message : 'Workspace service request failed.',
        );
      }
    },

    async getWorkspaceData({ teamId, projectId }) {
      try {
        const params = new URLSearchParams({ teamId });
        if (projectId) params.set('projectId', projectId);
        const response = await request(
          `${baseUrl}/workspace/workspace-data?${params.toString()}`,
          { cache: 'no-store' },
        );
        if (!response.ok) {
          throw new WorkspaceServiceClientError(
            `Workspace service responded with ${response.status}.`,
            response.status,
          );
        }
        return response.json() as Promise<WorkspaceDataDto>;
      } catch (error) {
        if (error instanceof WorkspaceServiceClientError) throw error;
        throw new WorkspaceServiceClientError(
          error instanceof Error ? error.message : 'Workspace service request failed.',
        );
      }
    },

    async createDocument(input) {
      try {
        const response = await request(`${baseUrl}/workspace/documents`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(input),
          cache: 'no-store',
        });

        if (!response.ok) {
          const message = await response.text().catch(() => '');
          throw new WorkspaceServiceClientError(
            message || `Workspace service create document responded with ${response.status}.`,
            response.status,
          );
        }

        return response.json() as Promise<CreateWorkspaceDocumentResult>;
      } catch (error) {
        if (error instanceof WorkspaceServiceClientError) throw error;
        throw new WorkspaceServiceClientError(
          error instanceof Error ? error.message : 'Workspace service create document failed.',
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
          throw new WorkspaceServiceClientError(
            `Workspace service sync responded with ${response.status}.`,
            response.status,
          );
        }
      } catch (error) {
        if (error instanceof WorkspaceServiceClientError) throw error;
        throw new WorkspaceServiceClientError(
          error instanceof Error ? error.message : 'Workspace service sync failed.',
        );
      }
    },
  };
}
