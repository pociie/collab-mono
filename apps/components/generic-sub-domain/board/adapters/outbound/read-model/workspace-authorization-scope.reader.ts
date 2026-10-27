import { Inject, Injectable, Optional } from '@nestjs/common';
import type {
  WorkspaceAuthorizationLocator,
  WorkspaceAuthorizationScope,
  WorkspaceAuthorizationScopeReader,
} from '../../../application/ports/outbound/workspace-authorization-scope-reader.js';
import { WorkspaceAuthorizationScopeUnavailableError } from '../../../application/ports/outbound/workspace-authorization-scope-reader.js';
import type { WorkspaceStoreSnapshot } from '@collab/feature-workspace-model/read-model';
import {
  WORKSPACE_PREPARED_GRAPH,
  WORKSPACE_MISSION_OVERLAY,
  type WorkspaceMissionOverlay,
  type WorkspacePreparedGraph,
} from '../../../composition/runtime/workspace-runtime.tokens.js';
import { WorkspaceStorageSession } from '../storage/workspace-storage-session.js';

@Injectable()
export class WorkspaceAuthorizationScopeProjection implements WorkspaceAuthorizationScopeReader {
  constructor(
    @Inject(WorkspaceStorageSession) private readonly session: WorkspaceStorageSession,
    @Inject(WORKSPACE_PREPARED_GRAPH) private readonly graph: WorkspacePreparedGraph,
    @Optional()
    @Inject(WORKSPACE_MISSION_OVERLAY)
    private readonly missionOverlay?: WorkspaceMissionOverlay,
  ) {}

  async resolve(
    locator: WorkspaceAuthorizationLocator,
  ): Promise<WorkspaceAuthorizationScope | undefined> {
    const snapshot = await this.authoritativeSnapshot();
    for (const document of snapshot.documents) {
      const scope = documentScope(document.doc);
      if (locator.kind === 'document' && document.doc.id === locator.documentId) return scope;
      for (const mission of document.missions) {
        if (locator.kind === 'mission' && mission.id === locator.missionId) return scope;
        if (locator.kind === 'goal' && mission.goals.some(goal => goal.id === locator.goalId)) {
          return scope;
        }
      }
    }
    for (const mission of this.missionOverlay?.getExtractedMissions() ?? []) {
      const scope = { teamId: mission.teamId, projectId: mission.projectId };
      if (locator.kind === 'mission' && mission.id === locator.missionId) return scope;
      if (locator.kind === 'goal' && mission.goals.some(goal => goal.id === locator.goalId)) {
        return scope;
      }
    }
    return undefined;
  }

  resolveGraph(graph: unknown): WorkspaceAuthorizationScope | undefined {
    if (!isRecord(graph) || !isRecord(graph.doc)) return undefined;
    const teamId =
      typeof graph.doc.team === 'string'
        ? graph.doc.team
        : typeof graph.doc.teamId === 'string'
          ? graph.doc.teamId
          : undefined;
    const projectId = typeof graph.doc.projectId === 'string' ? graph.doc.projectId : undefined;
    return teamId && projectId ? { teamId, projectId } : undefined;
  }

  resolveCurrentGraph(): WorkspaceAuthorizationScope | undefined {
    return this.graph.isReady() ? this.resolveGraph(this.graph.get()) : undefined;
  }

  async missionIdsFor(teamId: string, projectIds: readonly string[]): Promise<ReadonlySet<string>> {
    const snapshot = await this.authoritativeSnapshot();
    const allowed = new Set(projectIds);
    const missionIds = new Set(
      snapshot.documents.flatMap(document => {
        const scope = documentScope(document.doc);
        return scope.teamId === teamId && allowed.has(scope.projectId)
          ? document.missions.map(mission => mission.id)
          : [];
      }),
    );
    for (const mission of this.missionOverlay?.getExtractedMissions() ?? []) {
      if (mission.teamId === teamId && allowed.has(mission.projectId)) missionIds.add(mission.id);
    }
    return missionIds;
  }

  async workAreaBelongsToProject(
    teamId: string,
    projectId: string,
    workAreaId: string,
  ): Promise<boolean> {
    const snapshot = await this.authoritativeSnapshot();
    return snapshot.documents.some(
      document =>
        documentScope(document.doc).teamId === teamId &&
        document.doc.projectId === projectId &&
        document.doc.workAreaId === workAreaId,
    );
  }

  async goalBelongsToMission(goalId: string, missionId: string): Promise<boolean> {
    const snapshot = await this.authoritativeSnapshot();
    return (
      snapshot.documents.some(document =>
        document.missions.some(
          mission => mission.id === missionId && mission.goals.some(goal => goal.id === goalId),
        ),
      ) ||
      (this.missionOverlay?.getExtractedMissions() ?? []).some(
        mission => mission.id === missionId && mission.goals.some(goal => goal.id === goalId),
      )
    );
  }

  async missionBelongsToDocument(missionId: string, documentId: string): Promise<boolean> {
    const snapshot = await this.authoritativeSnapshot();
    return (
      snapshot.documents.some(
        document =>
          document.doc.id === documentId &&
          document.missions.some(mission => mission.id === missionId),
      ) ||
      (this.missionOverlay?.getExtractedMissions() ?? []).some(
        mission => mission.id === missionId && mission.fromDocId === documentId,
      )
    );
  }

  private async authoritativeSnapshot(): Promise<WorkspaceStoreSnapshot> {
    await this.session.ensureFresh();
    if (this.session.status.error) throw new WorkspaceAuthorizationScopeUnavailableError();
    return this.session.snapshot;
  }
}

function documentScope(document: {
  readonly teamId?: string;
  readonly projectId: string;
}): WorkspaceAuthorizationScope {
  return { teamId: document.teamId ?? 'default', projectId: document.projectId };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
