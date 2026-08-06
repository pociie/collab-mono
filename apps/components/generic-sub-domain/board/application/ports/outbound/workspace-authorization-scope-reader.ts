export interface WorkspaceAuthorizationScope {
  readonly teamId: string;
  readonly projectId: string;
}

export type WorkspaceAuthorizationLocator =
  | { readonly kind: 'document'; readonly documentId: string }
  | { readonly kind: 'mission'; readonly missionId: string }
  | { readonly kind: 'goal'; readonly goalId: string };

export class WorkspaceAuthorizationScopeUnavailableError extends Error {
  constructor() {
    super('Workspace authorization scope is unavailable');
    this.name = 'WorkspaceAuthorizationScopeUnavailableError';
  }
}

export interface WorkspaceAuthorizationScopeReader {
  resolve(locator: WorkspaceAuthorizationLocator): Promise<WorkspaceAuthorizationScope | undefined>;
  resolveGraph(graph: unknown): WorkspaceAuthorizationScope | undefined;
  resolveCurrentGraph(): WorkspaceAuthorizationScope | undefined;
  missionIdsFor(teamId: string, projectIds: readonly string[]): Promise<ReadonlySet<string>>;
  workAreaBelongsToProject(teamId: string, projectId: string, workAreaId: string): Promise<boolean>;
  goalBelongsToMission(goalId: string, missionId: string): Promise<boolean>;
  missionBelongsToDocument(missionId: string, documentId: string): Promise<boolean>;
}

export const WORKSPACE_AUTHORIZATION_SCOPE_READER = Symbol('WORKSPACE_AUTHORIZATION_SCOPE_READER');
