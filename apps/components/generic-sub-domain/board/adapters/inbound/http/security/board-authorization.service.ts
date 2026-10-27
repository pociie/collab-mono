import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import type { RequestAuthority, ResourceAuthorizationDecision } from '@collab/app-admin/inbound';
import {
  WorkspaceAuthorizationScopeUnavailableError,
  WORKSPACE_AUTHORIZATION_SCOPE_READER,
  type WorkspaceAuthorizationLocator,
  type WorkspaceAuthorizationScope,
  type WorkspaceAuthorizationScopeReader,
} from '../../../../application/ports/outbound/workspace-authorization-scope-reader.js';
import {
  authorizeBoardResource,
  canManageBoardStorage,
  canReadBoardDiagnostics,
  verifiedSubject,
  type BoardAuthorizationAction,
  type BoardResourceTarget,
} from '../../../../application/security-control/board-authorization.js';
import {
  BoardHttpAuthorityResolver,
  type BoardSecurityHttpRequest,
} from './board-http-authority.js';
import { safeBoardHttpException } from './safe-http-error.js';
import { BoardTrustedOriginPolicy, hasExactBoardTrustedOrigin } from './trusted-origin.js';

export interface AuthorizedBoardAccess {
  readonly authority: RequestAuthority;
  readonly principalId: string;
  readonly membership: {
    readonly teamId: string;
    readonly role: 'owner' | 'member' | 'observer';
    readonly projectIds: readonly string[];
  };
}

@Injectable()
export class BoardAuthorizationService {
  constructor(
    @Inject(BoardHttpAuthorityResolver)
    private readonly authorityResolver: BoardHttpAuthorityResolver,
    @Inject(WORKSPACE_AUTHORIZATION_SCOPE_READER)
    private readonly scopes: WorkspaceAuthorizationScopeReader,
    @Inject(BoardTrustedOriginPolicy) private readonly originPolicy: BoardTrustedOriginPolicy,
  ) {}

  resolve(request: BoardSecurityHttpRequest): Promise<RequestAuthority> {
    return this.authorityResolver.resolve(request);
  }

  async resolveMutation(request: BoardSecurityHttpRequest): Promise<RequestAuthority> {
    const authority = await this.resolve(request);
    this.requireMatchingActor(authority);
    if (authority.kind === 'browser') this.requireTrustedOrigin(request);
    return authority;
  }

  requireTrustedOrigin(request: BoardSecurityHttpRequest): void {
    if (!hasExactBoardTrustedOrigin(request, this.originPolicy.trustedOrigins)) {
      throw safeBoardHttpException(HttpStatus.FORBIDDEN, 'auth.forbidden');
    }
  }

  requireScope(
    authority: RequestAuthority,
    target: BoardResourceTarget,
    action: BoardAuthorizationAction,
  ): AuthorizedBoardAccess {
    return this.allowed(authority, authorizeBoardResource(authority, target, action));
  }

  async requireResolvedScope(
    authority: RequestAuthority,
    locator: WorkspaceAuthorizationLocator,
    action: BoardAuthorizationAction,
  ): Promise<AuthorizedBoardAccess & { readonly scope: WorkspaceAuthorizationScope }> {
    const scope = await this.authoritative(() => this.scopes.resolve(locator));
    if (!scope) throw safeBoardHttpException(HttpStatus.NOT_FOUND, 'resource.not-found');
    return { ...this.requireScope(authority, scope, action), scope };
  }

  requireGraphScope(
    authority: RequestAuthority,
    graph: unknown,
    action: BoardAuthorizationAction,
  ): AuthorizedBoardAccess & { readonly scope: WorkspaceAuthorizationScope } {
    const scope = this.scopes.resolveGraph(graph);
    if (!scope) throw safeBoardHttpException(HttpStatus.NOT_FOUND, 'resource.not-found');
    return { ...this.requireScope(authority, scope, action), scope };
  }

  requireCurrentGraphScope(
    authority: RequestAuthority,
    action: BoardAuthorizationAction,
  ): AuthorizedBoardAccess & { readonly scope: WorkspaceAuthorizationScope } {
    const scope = this.scopes.resolveCurrentGraph();
    if (!scope) throw safeBoardHttpException(HttpStatus.NOT_FOUND, 'resource.not-found');
    return { ...this.requireScope(authority, scope, action), scope };
  }

  requireStorageManager(
    authority: RequestAuthority,
    options?: { readonly mutationRequest?: BoardSecurityHttpRequest },
  ): void {
    if (
      this.originPolicy.directDashboardStorageAccess &&
      (authority.kind === 'public' || authority.kind === 'browser')
    ) {
      if (options?.mutationRequest) this.requireTrustedOrigin(options.mutationRequest);
      return;
    }
    if (!canManageBoardStorage(authority)) {
      this.throwCoarseDenial(authority);
    }
  }

  requireDiagnosticsReader(authority: RequestAuthority): void {
    if (!canReadBoardDiagnostics(authority)) {
      this.throwCoarseDenial(authority);
    }
  }

  requireMatchingActor(authority: RequestAuthority, requestedUserId?: string): string {
    const subject = verifiedSubject(authority);
    if (!subject) this.throwCoarseDenial(authority);
    if (requestedUserId && requestedUserId !== subject.principalId) {
      throw safeBoardHttpException(HttpStatus.NOT_FOUND, 'resource.not-found');
    }
    return subject.principalId;
  }

  missionIdsFor(access: AuthorizedBoardAccess): Promise<ReadonlySet<string>> {
    return this.authoritative(() =>
      this.scopes.missionIdsFor(access.membership.teamId, access.membership.projectIds),
    );
  }

  async requireWorkArea(
    access: AuthorizedBoardAccess,
    projectId: string,
    workAreaId: string,
  ): Promise<void> {
    if (
      !(await this.authoritative(() =>
        this.scopes.workAreaBelongsToProject(access.membership.teamId, projectId, workAreaId),
      ))
    ) {
      throw safeBoardHttpException(HttpStatus.NOT_FOUND, 'resource.not-found');
    }
  }

  async requireGoalMission(goalId: string, missionId: string): Promise<void> {
    if (!(await this.authoritative(() => this.scopes.goalBelongsToMission(goalId, missionId)))) {
      throw safeBoardHttpException(HttpStatus.NOT_FOUND, 'resource.not-found');
    }
  }

  async requireMissionDocument(missionId: string, documentId: string): Promise<void> {
    if (
      !(await this.authoritative(() => this.scopes.missionBelongsToDocument(missionId, documentId)))
    ) {
      throw safeBoardHttpException(HttpStatus.NOT_FOUND, 'resource.not-found');
    }
  }

  private allowed(
    authority: RequestAuthority,
    decision: ResourceAuthorizationDecision,
  ): AuthorizedBoardAccess {
    if (!decision.allowed) {
      const status =
        decision.reason === 'unauthenticated'
          ? HttpStatus.UNAUTHORIZED
          : decision.reason === 'forbidden'
            ? HttpStatus.FORBIDDEN
            : HttpStatus.NOT_FOUND;
      const code =
        decision.reason === 'unauthenticated'
          ? 'auth.unauthenticated'
          : decision.reason === 'forbidden'
            ? 'auth.forbidden'
            : 'resource.not-found';
      throw safeBoardHttpException(status, code);
    }
    return {
      authority,
      principalId: decision.principalId,
      membership: decision.membership,
    };
  }

  private async authoritative<T>(operation: () => Promise<T>): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      if (error instanceof WorkspaceAuthorizationScopeUnavailableError) {
        throw safeBoardHttpException(HttpStatus.SERVICE_UNAVAILABLE, 'storage.unavailable', true);
      }
      throw error;
    }
  }

  private throwCoarseDenial(authority: RequestAuthority): never {
    const unauthenticated = authority.kind === 'public' || authority.kind === 'setup';
    throw safeBoardHttpException(
      unauthenticated ? HttpStatus.UNAUTHORIZED : HttpStatus.FORBIDDEN,
      unauthenticated ? 'auth.unauthenticated' : 'auth.forbidden',
    );
  }
}
