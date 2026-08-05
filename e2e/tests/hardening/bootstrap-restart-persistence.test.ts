import { randomBytes } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type {
  ProvisionTeamDirectory,
  ProvisionTeamDirectoryInput,
  TeamDirectoryProvisioningEntityReceipt,
  TeamDirectoryProvisioningResource,
} from '../../../apps/components/core-domain/team-collaboration/application/ports/inbound/team-directory-provisioning.js';
import { ServerBootstrapProviderOperations } from '../../../apps/components/generic-sub-domain/admin/adapters/outbound/bootstrap-provider/server-bootstrap-provider-operations.js';
import type { BootstrapProviderOperations } from '../../../apps/components/generic-sub-domain/admin/application/security-control/ports/bootstrap-provider-operations.js';
import type { ControlStore } from '../../../apps/components/generic-sub-domain/admin/application/security-control/ports/control-store.js';
import type { TeamSecurityDirectory } from '../../../apps/components/generic-sub-domain/admin/application/security-control/ports/team-security-directory.js';
import {
  createAdminSecurityControlComposition,
  type AdminSecurityControlComposition,
} from '../../../apps/components/generic-sub-domain/admin/composition/security-control/security-control.composition.js';

const NOW = new Date('2026-08-05T12:00:00.000Z');
const PARENT_ID = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
const PROVIDER_CREDENTIAL = 'non-live-provider-credential';
const INTERNAL_SERVICE_TOKEN = 'local-integration-service-token-'.padEnd(48, 'x');
const resources = ['teams', 'users', 'memberships', 'projects', 'work-areas'] as const;
const directories: string[] = [];
const closeables: AdminSecurityControlComposition[] = [];

afterEach(() => {
  while (closeables.length > 0) closeables.pop()?.close();
  while (directories.length > 0) rmSync(directories.pop()!, { recursive: true, force: true });
});

describe('bootstrap provider restart persistence', () => {
  it('[P0] reconstructs provider and service compositions without losing the first directory or authority', async () => {
    const fixture = createFixture();
    const first = createRestartableComposition(fixture);

    const claimed = first.admin.application.claimBootstrap('bootstrap-token');
    if (claimed.outcome !== 'claimed') throw new Error('expected bootstrap claim');

    const storage = await first.admin.application.testAndSaveBootstrapStorage(claimed.setupToken, {
      provider: 'notion',
      credential: PROVIDER_CREDENTIAL,
      resourceKind: 'notion-parent',
      resourceId: PARENT_ID,
    });
    expect(storage).toMatchObject({
      outcome: 'saved',
      storage: { state: 'healthy', provider: 'notion', configured: true },
    });

    const provisioned = await first.admin.application.provisionBootstrapDirectory(
      claimed.setupToken,
      {
        idempotencyKey: 'bootstrap-restart-integration-v1',
        principalId: 'principal-first',
        principalDisplayName: 'First Administrator',
        teamId: 'team-first',
        teamName: 'First Team',
        teamHandle: 'first-team',
        projectId: 'project-first',
        projectName: 'First Project',
        workAreaIds: ['planning'],
      },
    );
    expect(provisioned).toMatchObject({
      outcome: 'available',
      progress: {
        state: 'prepared',
        steps: {
          teamStorage: 'succeeded',
          workspaceStorage: 'succeeded',
          firstDirectory: 'succeeded',
        },
      },
    });
    if (provisioned.outcome !== 'available') throw new Error('expected provisioned directory');

    const committed = await first.admin.application.completeBootstrap(
      claimed.setupToken,
      provisioned.progress.operationId,
      provisioned.progress.revision,
    );
    if (committed.outcome !== 'committed') throw new Error('expected bootstrap commit');

    const persistedBeforeRestart = first.provider.snapshot();
    expect(persistedBeforeRestart).toEqual(expectedProviderState());
    expect(readFileSync(fixture.providerPath, 'utf8')).not.toContain(PROVIDER_CREDENTIAL);
    const sessionBeforeRestart = first.admin.securityControl.lookupNormalSession(
      committed.session.token,
    );
    expect(sessionBeforeRestart).toMatchObject({ principalId: 'principal-first' });
    expect(first.admin.securityControl.canManageStorage('principal-first')).toBe(true);

    first.admin.close();
    closeables.splice(closeables.indexOf(first.admin), 1);

    const restarted = createRestartableComposition(fixture);
    const persistedAfterRestart = restarted.provider.snapshot();
    const sessionAfterRestart = restarted.admin.securityControl.lookupNormalSession(
      committed.session.token,
    );

    expect(restarted.provider.instanceId).not.toBe(first.provider.instanceId);
    expect(persistedAfterRestart).toEqual(persistedBeforeRestart);
    expect(sessionAfterRestart).toEqual(sessionBeforeRestart);
    expect(restarted.admin.application.readBootstrapStatus()).toEqual({
      state: 'ready',
      accessMode: 'invitation',
    });
    expect(restarted.admin.securityControl.canManageStorage('principal-first')).toBe(true);
    await expect(restarted.admin.application.readSession(committed.session.token)).resolves.toEqual(
      committed.session.projection,
    );
    await expect(
      restarted.admin.application.resolveBrowserAuthority(committed.session.token),
    ).resolves.toMatchObject({
      principalId: 'principal-first',
      memberships: [
        {
          teamId: 'team-first',
          role: 'owner',
          projectIds: ['project-first'],
        },
      ],
      systemPermissions: ['storage:manage'],
    });
  });
});

interface RestartFixture {
  readonly databasePath: string;
  readonly providerPath: string;
  readonly encryptionKey: string;
}

function createFixture(): RestartFixture {
  const directory = mkdtempSync(join(tmpdir(), 'collab-bootstrap-restart-'));
  directories.push(directory);
  return {
    databasePath: join(directory, 'control.db'),
    providerPath: join(directory, 'provider.json'),
    encryptionKey: randomBytes(32).toString('base64'),
  };
}

function createRestartableComposition(fixture: RestartFixture): {
  readonly admin: AdminSecurityControlComposition;
  readonly provider: FileBackedProvider;
} {
  const provider = new FileBackedProvider(fixture.providerPath);
  let providerOperations: ServerBootstrapProviderOperations | undefined;
  const forwardingProvider: BootstrapProviderOperations = {
    testStorage(input) {
      if (!providerOperations) throw new Error('provider composition is not ready');
      return providerOperations.testStorage(input);
    },
    execute(step, input) {
      if (!providerOperations) throw new Error('provider composition is not ready');
      return providerOperations.execute(step, input);
    },
  };
  const admin = createAdminSecurityControlComposition(
    {
      databasePath: fixture.databasePath,
      authMode: 'session',
      trustedOrigins: ['https://admin.example'],
      secureCookies: true,
      setupSessionTtlMs: 60_000,
      normalSessionTtlMs: 120_000,
      bootstrapToken: 'bootstrap-token',
      internalServiceToken: INTERNAL_SERVICE_TOKEN,
      workspaceServiceUrl: 'http://localhost:3002',
      secretStore: {
        activeKeyVersion: 1,
        readableKeyVersions: [1],
        environment: { COLLAB_CONTROL_SECRET_KEY_V1: fixture.encryptionKey },
      },
      now: () => NOW,
    },
    provider.teamSecurityDirectory(),
    forwardingProvider,
  );
  provider.attachControlStore(admin.controlStore);
  providerOperations = new ServerBootstrapProviderOperations({
    controlStore: admin.controlStore,
    resolveCredential: secretId => admin.storageSecurityControl?.resolveCredential(secretId),
    issueIdentifier: prefix => admin.tokenService.issueIdentifier(prefix),
    workspaceServiceUrl: 'http://localhost:3002',
    internalServiceToken: INTERNAL_SERVICE_TOKEN,
    fetcher: provider.fetch,
    teamProvisioning: provider,
    now: () => NOW,
  });
  closeables.push(admin);
  return { admin, provider };
}

interface PersistedProviderState {
  readonly resources: readonly {
    readonly resource: TeamDirectoryProvisioningResource;
    readonly containerId: string;
    readonly collectionId: string;
  }[];
  readonly users: readonly { readonly userId: string; readonly displayName: string }[];
  readonly teams: readonly {
    readonly teamId: string;
    readonly name: string;
    readonly handle: string;
    readonly color?: string;
    readonly language?: string;
    readonly status: 'active' | 'archived';
  }[];
  readonly memberships: readonly {
    readonly teamId: string;
    readonly userId: string;
    readonly role: 'owner' | 'member' | 'observer';
    readonly enrolledAt: string;
  }[];
  readonly projects: readonly {
    readonly projectId: string;
    readonly teamId: string;
    readonly name: string;
    readonly description?: string;
    readonly color?: string;
    readonly status: 'active' | 'archived';
    readonly activeWorkAreaIds: readonly string[];
  }[];
  readonly workAreas: readonly {
    readonly workAreaId: string;
    readonly label: string;
    readonly description?: string;
    readonly color?: string;
    readonly order?: number;
  }[];
  readonly workspace: readonly {
    readonly teamId: string;
    readonly projectId: string;
    readonly workAreaIds: readonly string[];
  }[];
}

class FileBackedProvider implements ProvisionTeamDirectory {
  readonly instanceId = Symbol('file-backed-provider');
  private controlStore: ControlStore | undefined;

  constructor(private readonly providerPath: string) {
    if (!existsSync(providerPath)) this.write(emptyProviderState());
  }

  readonly fetch = async (
    input: string | URL,
    init?: RequestInit,
  ): Promise<{ readonly ok: boolean; readonly status: number; json(): Promise<unknown> }> => {
    const url = String(input);
    if (init?.method === 'GET' && url.endsWith(`/v1/pages/${PARENT_ID}`)) {
      return response({ object: 'page', id: PARENT_ID });
    }
    if (init?.method === 'POST' && url.endsWith('/internal/workspace-storage/provision')) {
      const body = JSON.parse(String(init.body)) as {
        readonly teamId: string;
        readonly projectId: string;
        readonly workAreaIds: readonly string[];
      };
      const workspace = {
        teamId: body.teamId,
        projectId: body.projectId,
        workAreaIds: [...body.workAreaIds],
      };
      const state = this.snapshot();
      this.write({
        ...state,
        workspace: upsert(state.workspace, workspace, item => `${item.teamId}:${item.projectId}`),
      });
      return response({
        ok: true,
        receipt: { receiptId: `workspace-local-v1-${body.teamId}-${body.projectId}` },
        diagnostics: [],
      });
    }
    return response({ ok: false }, 404);
  };

  attachControlStore(controlStore: ControlStore): void {
    this.controlStore = controlStore;
  }

  async conduct(input: ProvisionTeamDirectoryInput) {
    return input.scope === 'storage'
      ? this.provisionStorage(input)
      : this.provisionDirectory(input);
  }

  snapshot(): PersistedProviderState {
    return JSON.parse(readFileSync(this.providerPath, 'utf8')) as PersistedProviderState;
  }

  teamSecurityDirectory(): TeamSecurityDirectory {
    return {
      listTeams: async () => {
        const state = this.snapshot();
        return state.teams.map(team => ({
          teamId: team.teamId,
          projectIds: state.projects
            .filter(project => project.teamId === team.teamId)
            .map(project => project.projectId),
          memberships: state.memberships
            .filter(membership => membership.teamId === team.teamId)
            .map(membership => ({
              principalId: membership.userId,
              displayName:
                state.users.find(user => user.userId === membership.userId)?.displayName ?? '',
              role: membership.role,
            })),
        }));
      },
    };
  }

  private provisionStorage(input: ProvisionTeamDirectoryInput) {
    const controlStore = this.controlStore;
    if (!controlStore) throw new Error('control store is not attached');
    const before = this.snapshot();
    const bindings = resources.map(resource => ({
      resource,
      containerId: `local-database-${resource}`,
      collectionId: `local-collection-${resource}`,
    }));
    const created = before.resources.length === 0;
    this.write({ ...before, resources: bindings });
    for (const binding of bindings) {
      controlStore.transaction(transaction =>
        transaction.persistBootstrapStorageBinding({
          binding: {
            operationId: input.operationId,
            configurationRevision: input.configurationRevision,
            provider: 'notion',
            parentId: input.selection.parentId,
            ...binding,
            schemaContractVersion: 'team-notion-schema-v1',
            createdAt: NOW.toISOString(),
          },
          audit: {
            eventId: `audit-${input.operationId}-${binding.resource}`,
            type: 'storage-binding-saved',
            actorId: input.operationId,
            subjectId: binding.resource,
            occurredAt: NOW.toISOString(),
          },
        }),
      );
    }
    return successResult(input, {
      disposition: created ? 'created' : 'matched',
      resources: bindings.map(binding => ({
        resource: binding.resource,
        outcome: created ? 'created' : 'matched',
        addedProperties: [],
      })),
      entities: [],
    });
  }

  private provisionDirectory(input: ProvisionTeamDirectoryInput) {
    const before = this.snapshot();
    const expectedBindings = resources.map(resource => `local-collection-${resource}`);
    if (
      input.selection.mode !== 'use-existing' ||
      input.selection.bindings?.map(binding => binding.collectionId).join('|') !==
        expectedBindings.join('|')
    ) {
      throw new Error('persisted provider bindings were not reused');
    }
    const entities: TeamDirectoryProvisioningEntityReceipt[] = [
      entityReceipt(
        'user',
        before.users.some(user => user.userId === input.user.userId),
      ),
      entityReceipt(
        'team',
        before.teams.some(team => team.teamId === input.team.teamId),
      ),
      entityReceipt(
        'membership',
        before.memberships.some(
          membership =>
            membership.teamId === input.membership.teamId &&
            membership.userId === input.membership.userId,
        ),
      ),
      entityReceipt(
        'project',
        before.projects.some(project => project.projectId === input.project.projectId),
      ),
      ...input.workAreas.map(workArea =>
        entityReceipt(
          'work-area',
          before.workAreas.some(existing => existing.workAreaId === workArea.workAreaId),
        ),
      ),
    ];
    this.write({
      ...before,
      users: upsert(before.users, input.user, user => user.userId),
      teams: upsert(before.teams, input.team, team => team.teamId),
      memberships: upsert(
        before.memberships,
        {
          teamId: input.membership.teamId,
          userId: input.membership.userId,
          role: input.membership.role,
          enrolledAt: input.membership.enrolledAt.toISOString(),
        },
        membership => `${membership.teamId}:${membership.userId}`,
      ),
      projects: upsert(before.projects, input.project, project => project.projectId),
      workAreas: input.workAreas.reduce(
        (current, workArea) => upsert(current, workArea, item => item.workAreaId),
        before.workAreas,
      ),
    });
    return successResult(input, {
      disposition: entities.every(entity => entity.outcome === 'matched') ? 'matched' : 'created',
      resources: resources.map(resource => ({
        resource,
        outcome: 'matched' as const,
        addedProperties: [],
      })),
      entities,
    });
  }

  private write(state: PersistedProviderState): void {
    writeFileSync(this.providerPath, `${JSON.stringify(state, null, 2)}\n`, 'utf8');
  }
}

function successResult(
  input: ProvisionTeamDirectoryInput,
  evidence: {
    readonly disposition: 'created' | 'matched';
    readonly resources: readonly {
      readonly resource: TeamDirectoryProvisioningResource;
      readonly outcome: 'created' | 'matched';
      readonly addedProperties: readonly string[];
    }[];
    readonly entities: readonly TeamDirectoryProvisioningEntityReceipt[];
  },
) {
  return {
    ok: true as const,
    receipt: {
      version: 1 as const,
      receiptId: `local-team-${input.scope}-v1-${input.operationId}`,
      operationId: input.operationId,
      configurationRevision: input.configurationRevision,
      provider: input.provider,
      scope: input.scope,
      contractVersion:
        input.scope === 'storage' ? ('team-storage-v1' as const) : ('team-directory-v1' as const),
      resourceRevision: 'local-provider-resources-v1',
      schemaRevision: 'team-notion-schema-v1',
      projectionRevision: `local-provider-projection-${input.operationId}`,
      disposition: evidence.disposition,
      resources: evidence.resources,
      entities: evidence.entities,
    },
    diagnostics: [],
  };
}

function entityReceipt(
  kind: TeamDirectoryProvisioningEntityReceipt['kind'],
  matched: boolean,
): TeamDirectoryProvisioningEntityReceipt {
  return { kind, outcome: matched ? 'matched' : 'created' };
}

function upsert<T>(values: readonly T[], value: T, key: (item: T) => string): readonly T[] {
  const target = key(value);
  return [...values.filter(item => key(item) !== target), value];
}

function response(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async json() {
      return body;
    },
  };
}

function emptyProviderState(): PersistedProviderState {
  return {
    resources: [],
    users: [],
    teams: [],
    memberships: [],
    projects: [],
    workAreas: [],
    workspace: [],
  };
}

function expectedProviderState(): PersistedProviderState {
  return {
    resources: resources.map(resource => ({
      resource,
      containerId: `local-database-${resource}`,
      collectionId: `local-collection-${resource}`,
    })),
    users: [{ userId: 'principal-first', displayName: 'First Administrator' }],
    teams: [
      {
        teamId: 'team-first',
        name: 'First Team',
        handle: 'first-team',
        color: '#6366F1',
        language: 'ko',
        status: 'active',
      },
    ],
    memberships: [
      {
        teamId: 'team-first',
        userId: 'principal-first',
        role: 'owner',
        enrolledAt: NOW.toISOString(),
      },
    ],
    projects: [
      {
        projectId: 'project-first',
        teamId: 'team-first',
        name: 'First Project',
        color: '#6366F1',
        status: 'active',
        activeWorkAreaIds: ['planning'],
      },
    ],
    workAreas: [{ workAreaId: 'planning', label: 'planning', color: '#6366F1', order: 0 }],
    workspace: [{ teamId: 'team-first', projectId: 'project-first', workAreaIds: ['planning'] }],
  };
}
