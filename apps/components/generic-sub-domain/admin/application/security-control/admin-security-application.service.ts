import type {
  BootstrapControlState,
  BootstrapOperation,
  NormalSession,
} from '../../domain/security-control/index.js';
import type { BootstrapCoordinationService } from './bootstrap-coordination.service.js';
import type { BootstrapProviderOrchestrationService } from './bootstrap-provider-orchestration.service.js';
import type { ControlStore } from './ports/control-store.js';
import type { TeamSecurityDirectory } from './ports/team-security-directory.js';
import type {
  AuthSessionDto,
  AuthUserDto,
  BootstrapStatusDto,
  BootstrapDirectoryRequestDto,
  BootstrapOperationProgressDto,
  BootstrapStorageTestRequestDto,
  ReadyAccessModeDto,
  SetupProgressDto,
  StorageAdministrationDto,
  TeamCapabilityDto,
} from './security-http.contracts.js';
import type { BootstrapClaimResult, IssuedNormalSession } from './security-control.service.js';
import type { SecurityControlService } from './security-control.service.js';
import type { StorageSecurityControlService } from './storage-security-control.service.js';
import type { RequestAuthority } from './request-authority.js';

export type SetupLookupResult =
  | { readonly outcome: 'available'; readonly progress: SetupProgressDto }
  | { readonly outcome: 'expired' | 'phase-conflict' };

export type BootstrapUnlockResult =
  | {
      readonly outcome: 'claimed';
      readonly setupToken: string;
      readonly setupExpiresAt: string;
      readonly progress: SetupProgressDto;
    }
  | { readonly outcome: 'token-rejected' }
  | { readonly outcome: 'phase-conflict' };

export interface AuthenticatedSessionResult {
  readonly token: string;
  readonly expiresAt: string;
  readonly projection: Extract<AuthSessionDto, { readonly authenticated: true }>;
}

export type CompleteBootstrapResult =
  | {
      readonly outcome: 'committed';
      readonly session: AuthenticatedSessionResult;
      readonly recoveryCode: string;
    }
  | { readonly outcome: 'expired' }
  | { readonly outcome: 'conflict' };

export class AdminSecurityApplicationService {
  constructor(
    private readonly security: SecurityControlService,
    private readonly bootstrap: BootstrapCoordinationService,
    private readonly store: ControlStore,
    private readonly teams: TeamSecurityDirectory,
    private readonly setupSessionTtlMs: number,
    private readonly normalSessionTtlMs: number,
    private readonly readyAccessMode: ReadyAccessModeDto,
    private readonly providerOrchestration?: BootstrapProviderOrchestrationService,
    private readonly storageSecurity?: StorageSecurityControlService,
  ) {}

  readBootstrapStatus(): BootstrapStatusDto {
    return projectBootstrapStatus(this.security.readBootstrap(), this.readyAccessMode);
  }

  claimBootstrap(token: string): BootstrapUnlockResult {
    const before = this.security.readBootstrap();
    if (before.state !== 'uninitialized') return { outcome: 'phase-conflict' };

    let result: BootstrapClaimResult;
    try {
      result = this.security.claimBootstrap(token, this.setupSessionTtlMs);
    } catch {
      return { outcome: 'token-rejected' };
    }
    if (!result.claimed) return { outcome: 'token-rejected' };

    return {
      outcome: 'claimed',
      setupToken: result.setup.token,
      setupExpiresAt: result.setup.session.expiresAt,
      progress: this.setupProgress(result.setup.session.setupSessionId),
    };
  }

  lookupSetup(token: string | undefined): SetupLookupResult {
    if (!token) return { outcome: 'expired' };
    let setupSession;
    try {
      setupSession = this.security.lookupSetupSession(token);
      if (!setupSession) return { outcome: 'expired' };
    } catch {
      return { outcome: 'expired' };
    }

    if (this.security.readBootstrap().state !== 'configuring') {
      return { outcome: 'phase-conflict' };
    }
    return {
      outcome: 'available',
      progress: this.setupProgress(setupSession.setupSessionId),
    };
  }

  async readSession(token: string | undefined): Promise<AuthSessionDto> {
    if (!token) return { authenticated: false };

    let session: NormalSession | undefined;
    try {
      session = this.security.lookupNormalSession(token);
    } catch {
      return { authenticated: false };
    }
    if (!session) return { authenticated: false };

    const projection = await this.projectPrincipal(session);
    if (projection.authenticated) return projection;
    this.security.revokeNormalSession(token, session.principalId);
    return projection;
  }

  async resolveBrowserAuthority(
    token: string | undefined,
  ): Promise<Extract<RequestAuthority, { readonly kind: 'browser' }> | undefined> {
    if (!token) return undefined;

    let session: NormalSession | undefined;
    try {
      session = this.security.lookupNormalSession(token);
    } catch {
      return undefined;
    }
    if (!session) return undefined;

    const projection = await this.projectPrincipal(session);
    if (!projection.authenticated) {
      this.security.revokeNormalSession(token, session.principalId);
      return undefined;
    }
    return {
      kind: 'browser',
      sessionId: session.sessionId,
      principalId: projection.user.userId,
      memberships: projection.memberships,
      systemPermissions: projection.capabilities.system,
    };
  }

  async listDevPickerUsers(): Promise<readonly AuthUserDto[]> {
    const principals = await this.principals();
    return [...principals.values()]
      .map(principal => principal.user)
      .sort((left, right) => left.displayName.localeCompare(right.displayName));
  }

  async issueDevPickerSession(
    principalId: string,
  ): Promise<AuthenticatedSessionResult | undefined> {
    return this.issueSessionForKnownPrincipal(principalId);
  }

  /**
   * Protected collaboration for an accepted invitation redemption. Callers
   * must make membership durably present and complete the one-time invitation
   * before invoking this method.
   */
  async issueInvitationSession(
    principalId: string,
  ): Promise<AuthenticatedSessionResult | undefined> {
    return this.issueSessionForKnownPrincipal(principalId);
  }

  private async issueSessionForKnownPrincipal(
    principalId: string,
  ): Promise<AuthenticatedSessionResult | undefined> {
    const normalized = principalId.trim();
    if (!normalized) return undefined;
    const principals = await this.principals();
    const principal = principals.get(normalized);
    if (!principal) return undefined;

    const issued = this.security.issueNormalSession(normalized, this.normalSessionTtlMs);
    return {
      token: issued.token,
      expiresAt: issued.session.expiresAt,
      projection: this.projectIssuedSession(issued, principal),
    };
  }

  revokeSession(token: string | undefined): void {
    if (!token) return;
    try {
      this.security.revokeNormalSession(token);
    } catch {
      // Logout is deliberately idempotent for malformed or stale cookies.
    }
  }

  async completeBootstrap(
    setupToken: string | undefined,
    operationId: string,
    expectedRevision: number,
  ): Promise<CompleteBootstrapResult> {
    if (!setupToken) return { outcome: 'expired' };

    let operation: BootstrapOperation | undefined;
    try {
      operation = this.bootstrap.read(operationId);
    } catch {
      return { outcome: 'conflict' };
    }
    if (!operation) {
      return { outcome: 'conflict' };
    }

    const principal = (await this.principals()).get(operation.principalId);
    if (!principal) return { outcome: 'conflict' };

    let committed: ReturnType<BootstrapCoordinationService['commit']>;
    if (operation.state === 'committed' && operation.revision === expectedRevision + 1) {
      committed = this.bootstrap.recoverCommittedHandoff(
        operation.operationId,
        expectedRevision,
        setupToken,
      );
    } else {
      if (operation.state !== 'prepared' || operation.revision !== expectedRevision) {
        return { outcome: 'conflict' };
      }
      try {
        if (!this.security.lookupSetupSession(setupToken)) return { outcome: 'expired' };
      } catch {
        return { outcome: 'expired' };
      }
      try {
        committed = this.bootstrap.commit(
          operation.operationId,
          expectedRevision,
          setupToken,
          this.normalSessionTtlMs,
        );
      } catch {
        return { outcome: 'conflict' };
      }
    }
    if (!committed) return { outcome: 'conflict' };

    return {
      outcome: 'committed',
      session: {
        token: committed.normalSession.token,
        expiresAt: committed.normalSession.session.expiresAt,
        projection: this.authenticatedProjection(committed.normalSession.session, principal),
      },
      recoveryCode: committed.recoveryCode,
    };
  }

  async provisionBootstrapDirectory(
    setupToken: string | undefined,
    request: BootstrapDirectoryRequestDto,
  ): Promise<
    | { readonly outcome: 'available'; readonly progress: BootstrapOperationProgressDto }
    | { readonly outcome: 'expired' | 'conflict' | 'unavailable' }
  > {
    if (!setupToken) return { outcome: 'expired' };
    if (!this.providerOrchestration) return { outcome: 'unavailable' };
    const configuration = this.store.transaction(transaction =>
      transaction.readStorageConfiguration(),
    );
    if (!configuration) return { outcome: 'conflict' };

    const fields = normalizedDirectoryRequest(request);
    if (!fields) return { outcome: 'conflict' };
    const result = await this.providerOrchestration.run({
      setupSessionToken: setupToken,
      ...fields,
      provider: configuration.provider,
      storageConfigurationRevision: configuration.revision,
      storageSecretId: configuration.secretReference.secretId,
    });
    if (result.outcome === 'setup-expired') return { outcome: 'expired' };
    if (result.outcome === 'conflict') return { outcome: 'conflict' };
    if (!('operation' in result)) return { outcome: 'conflict' };
    return { outcome: 'available', progress: projectOperation(result.operation) };
  }

  async resumeBootstrapDirectory(
    setupToken: string | undefined,
    operationId: string,
    expectedRevision: number,
  ): Promise<
    | { readonly outcome: 'available'; readonly progress: BootstrapOperationProgressDto }
    | { readonly outcome: 'expired' | 'conflict' | 'unavailable' }
  > {
    if (!setupToken) return { outcome: 'expired' };
    if (!this.providerOrchestration) return { outcome: 'unavailable' };
    const normalizedOperationId = operationId.trim();
    if (!normalizedOperationId || !Number.isSafeInteger(expectedRevision) || expectedRevision < 1) {
      return { outcome: 'conflict' };
    }
    const result = await this.providerOrchestration.resume(
      setupToken,
      normalizedOperationId,
      expectedRevision,
    );
    if (result.outcome === 'setup-expired') return { outcome: 'expired' };
    if (result.outcome === 'conflict') return { outcome: 'conflict' };
    if (!('operation' in result)) return { outcome: 'conflict' };
    return { outcome: 'available', progress: projectOperation(result.operation) };
  }

  async testAndSaveBootstrapStorage(
    setupToken: string | undefined,
    request: BootstrapStorageTestRequestDto,
  ): Promise<
    | { readonly outcome: 'saved'; readonly storage: StorageAdministrationDto }
    | { readonly outcome: 'expired' | 'invalid' | 'failed' | 'unavailable' }
  > {
    if (!setupToken) return { outcome: 'expired' };
    if (!this.providerOrchestration || !this.storageSecurity) {
      return { outcome: 'unavailable' };
    }
    const input = normalizedStorageRequest(request);
    if (!input) return { outcome: 'invalid' };
    const tested = await this.providerOrchestration.testStorage(setupToken, input);
    if ('setupExpired' in tested) return { outcome: 'expired' };
    if (!tested.ok) return { outcome: 'failed' };

    try {
      const current = this.storageSecurity.readConfiguration();
      if (current) return { outcome: 'invalid' };
      const saved = this.storageSecurity.initializeConfiguration({
        expectedRevision: 0,
        provider: input.provider,
        credential: input.credential,
        ...(input.endpointOrigin ? { endpointOrigin: input.endpointOrigin } : {}),
        ...(input.resourceKind ? { resourceKind: input.resourceKind } : {}),
        ...(input.resourceId ? { resourceId: input.resourceId } : {}),
        actorId: 'bootstrap-setup',
      });
      if (!saved) return { outcome: 'failed' };
      return {
        outcome: 'saved',
        storage: {
          state: 'healthy',
          provider: saved.configuration.provider,
          configured: true,
          configurationRevision: saved.configuration.revision,
          ...(saved.configuration.resourceKind && saved.configuration.resourceId
            ? {
                resource: {
                  kind: saved.configuration.resourceKind,
                  resourceId: saved.configuration.resourceId,
                },
              }
            : {}),
          credentialStored: true,
        },
      };
    } catch {
      return { outcome: 'failed' };
    }
  }

  private setupProgress(setupSessionId?: string): SetupProgressDto {
    const configuration = this.store.transaction(transaction =>
      transaction.readStorageConfiguration(),
    );
    const operation = this.store.transaction(transaction =>
      transaction.readCurrentBootstrapOperation(),
    );
    const visibleOperation =
      operation && setupSessionId && operation.setupSessionId === setupSessionId
        ? projectOperation(operation)
        : undefined;
    return {
      state: 'configuring',
      route: visibleOperation ? 'review' : configuration ? 'team' : 'storage',
      storage: {
        ...(configuration ? { provider: configuration.provider } : {}),
        configured: configuration !== undefined,
        test: configuration ? 'succeeded' : 'not-started',
        provision:
          visibleOperation?.state === 'prepared'
            ? 'succeeded'
            : visibleOperation?.state === 'failed'
              ? 'failed'
              : 'not-started',
      },
      ...(visibleOperation ? { operation: visibleOperation } : {}),
    };
  }

  private async projectPrincipal(session: NormalSession): Promise<AuthSessionDto> {
    const principal = (await this.principals()).get(session.principalId);
    if (!principal) return { authenticated: false };
    return this.authenticatedProjection(session, principal);
  }

  private projectIssuedSession(
    issued: IssuedNormalSession,
    principal: PrincipalProjection,
  ): Extract<AuthSessionDto, { readonly authenticated: true }> {
    return this.authenticatedProjection(issued.session, principal);
  }

  private authenticatedProjection(
    session: NormalSession,
    principal: PrincipalProjection,
  ): Extract<AuthSessionDto, { readonly authenticated: true }> {
    return {
      authenticated: true,
      user: principal.user,
      memberships: principal.memberships,
      capabilities: {
        system: this.security.canManageStorage(session.principalId) ? ['storage:manage'] : [],
        teams: principal.memberships
          .filter(membership => membership.role === 'owner')
          .map(membership => ({
            teamId: membership.teamId,
            values: [
              'team:members:manage',
              'team:invitations:manage',
            ] satisfies readonly TeamCapabilityDto[],
          })),
      },
      expiresAt: session.expiresAt,
    };
  }

  private async principals(): Promise<Map<string, PrincipalProjection>> {
    const principals = new Map<string, MutablePrincipalProjection>();
    const teams = await this.teams.listTeams();

    for (const team of [...teams].sort((left, right) => left.teamId.localeCompare(right.teamId))) {
      const projectIds = [...new Set(team.projectIds)].sort();
      for (const membership of team.memberships) {
        const current = principals.get(membership.principalId);
        const projectedMembership = {
          teamId: team.teamId,
          role: membership.role,
          projectIds,
        };
        if (current) {
          current.activeTeamIds.push(team.teamId);
          current.memberships.push(projectedMembership);
          continue;
        }
        principals.set(membership.principalId, {
          userId: membership.principalId,
          displayName: membership.displayName,
          activeTeamIds: [team.teamId],
          memberships: [projectedMembership],
        });
      }
    }

    return new Map(
      [...principals].map(([principalId, principal]) => [
        principalId,
        {
          user: {
            userId: principal.userId,
            displayName: principal.displayName,
            activeTeamIds: principal.activeTeamIds,
          },
          memberships: principal.memberships,
        },
      ]),
    );
  }
}

interface MutablePrincipalProjection {
  readonly userId: string;
  readonly displayName: string;
  readonly activeTeamIds: string[];
  readonly memberships: Array<{
    readonly teamId: string;
    readonly role: 'owner' | 'member' | 'observer';
    readonly projectIds: readonly string[];
  }>;
}

interface PrincipalProjection {
  readonly user: AuthUserDto;
  readonly memberships: Extract<AuthSessionDto, { readonly authenticated: true }>['memberships'];
}

export function projectBootstrapStatus(
  state: BootstrapControlState,
  readyAccessMode: ReadyAccessModeDto = 'invitation',
): BootstrapStatusDto {
  switch (state.state) {
    case 'uninitialized':
      return { state: 'uninitialized' };
    case 'configuring':
      return { state: 'configuring', resumable: state.resumable === true };
    case 'ready':
      return { state: 'ready', accessMode: readyAccessMode };
    case 'storage-error':
      return { state: 'storage-error', retryable: state.retryable === true };
  }
}

function normalizedDirectoryRequest(request: BootstrapDirectoryRequestDto):
  | {
      readonly idempotencyKey: string;
      readonly principalId: string;
      readonly principalDisplayName: string;
      readonly teamId: string;
      readonly teamName: string;
      readonly teamHandle: string;
      readonly projectId: string;
      readonly projectName: string;
      readonly workAreaIds: readonly string[];
    }
  | undefined {
  const idempotencyKey = request.idempotencyKey?.trim();
  const principalId = request.principalId?.trim();
  const principalDisplayName = request.principalDisplayName?.trim();
  const teamId = request.teamId?.trim();
  const teamName = request.teamName?.trim();
  const teamHandle = request.teamHandle?.trim();
  const projectId = request.projectId?.trim();
  const projectName = request.projectName?.trim();
  const workAreaIds = request.workAreaIds?.map(value => value.trim());
  if (
    !idempotencyKey ||
    !principalId ||
    !principalDisplayName ||
    !teamId ||
    !teamName ||
    !teamHandle ||
    !projectId ||
    !projectName ||
    !workAreaIds ||
    workAreaIds.length === 0
  ) {
    return undefined;
  }
  return {
    idempotencyKey,
    principalId,
    principalDisplayName,
    teamId,
    teamName,
    teamHandle,
    projectId,
    projectName,
    workAreaIds,
  };
}

function normalizedStorageRequest(request: BootstrapStorageTestRequestDto):
  | {
      readonly provider: 'notion' | 'obsidian';
      readonly credential: string;
      readonly endpointOrigin?: string;
      readonly resourceKind?: 'notion-parent' | 'notion-database' | 'obsidian-vault';
      readonly resourceId?: string;
    }
  | undefined {
  if (
    (request.provider !== 'notion' && request.provider !== 'obsidian') ||
    typeof request.credential !== 'string' ||
    request.credential.length === 0 ||
    request.credential.length > 8192
  ) {
    return undefined;
  }
  const endpointOrigin = request.endpointOrigin?.trim();
  const resourceId = request.resourceId?.trim();
  if ((request.resourceKind === undefined) !== (resourceId === undefined || resourceId === '')) {
    return undefined;
  }
  return {
    provider: request.provider,
    credential: request.credential,
    ...(endpointOrigin ? { endpointOrigin } : {}),
    ...(request.resourceKind ? { resourceKind: request.resourceKind } : {}),
    ...(resourceId ? { resourceId } : {}),
  };
}

function projectOperation(operation: BootstrapOperation): BootstrapOperationProgressDto {
  const failureStep =
    operation.failureStep === 'team-storage' ||
    operation.failureStep === 'workspace-storage' ||
    operation.failureStep === 'first-directory'
      ? operation.failureStep
      : undefined;
  return {
    operationId: operation.operationId,
    revision: operation.revision,
    state: operation.state === 'failed' ? 'failed' : 'prepared',
    steps: {
      teamStorage: operation.teamStorage.state,
      workspaceStorage: operation.workspaceStorage.state,
      firstDirectory: operation.firstDirectory.state,
    },
    summary: {
      principalDisplayName: operation.principalDisplayName,
      teamName: operation.teamName,
      projectName: operation.projectName,
    },
    ...(failureStep && operation.failureCode
      ? {
          failure: {
            step: failureStep,
            code: operation.failureCode,
            retryable: operation.retryable === true,
            reconciliationRequired: operation.reconciliationRequired,
            correlationId: operation.operationId,
          },
        }
      : {}),
  };
}
