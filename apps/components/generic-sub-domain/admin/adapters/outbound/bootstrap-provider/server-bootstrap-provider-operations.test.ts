import { describe, expect, it, vi } from 'vitest';
import type { ProvisionTeamDirectory } from '@collab/feature-team-collaboration/inbound';
import type {
  BootstrapStorageBinding,
  RedactedStorageConfiguration,
} from '../../../domain/security-control/index.js';
import type { BootstrapProviderOperationInput } from '../../../application/security-control/ports/bootstrap-provider-operations.js';
import type {
  ControlStore,
  ControlTransaction,
} from '../../../application/security-control/ports/control-store.js';
import { ServerBootstrapProviderOperations } from './server-bootstrap-provider-operations.js';

const FIXED_NOW = new Date('2026-07-27T15:00:00.000Z');
const SECRET = 'notion-secret-must-never-be-returned';
const INTERNAL_TOKEN = 'i'.repeat(48);
const configuration: RedactedStorageConfiguration = {
  provider: 'notion',
  resourceKind: 'notion-parent',
  resourceId: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
  secretReference: { secretId: 'secret-storage-1' },
  revision: 1,
  createdAt: FIXED_NOW.toISOString(),
  updatedAt: FIXED_NOW.toISOString(),
};

describe('ServerBootstrapProviderOperations', () => {
  it('keeps Team schema, Workspace, and first-directory writes in journal order', async () => {
    const teamInputs: Parameters<ProvisionTeamDirectory['conduct']>[0][] = [];
    const teamProvisioning: ProvisionTeamDirectory = {
      async conduct(input) {
        teamInputs.push(input);
        return {
          ok: true,
          receipt: {
            version: 1,
            receiptId: `team-${input.scope}-receipt-v1-${'a'.repeat(43)}`,
            operationId: input.operationId,
            configurationRevision: input.configurationRevision,
            provider: input.provider,
            scope: input.scope,
            contractVersion: input.scope === 'storage' ? 'team-storage-v1' : 'team-directory-v1',
            resourceRevision: `team-notion-resource-v1-${'b'.repeat(43)}`,
            schemaRevision: `team-notion-schema-v1-${'c'.repeat(43)}`,
            projectionRevision: `team-notion-projection-v1-${'d'.repeat(43)}`,
            disposition: 'matched',
            resources: [],
            entities: [],
          },
          diagnostics: [],
        };
      },
    };
    const fetcher = vi.fn(async (_url: string | URL, init?: RequestInit) => ({
      ok: true,
      status: 200,
      async json() {
        return {
          ok: true,
          receipt: { receiptId: `workspace-storage-receipt-v1-${'w'.repeat(43)}` },
          diagnostics: [],
        };
      },
      capturedBody: init?.body,
    }));
    const provider = harness({ teamProvisioning, fetcher, bindings: teamBindings() });

    await expect(provider.execute('team-storage', operationInput())).resolves.toEqual({
      ok: true,
      receiptId: `team-storage-receipt-v1-${'a'.repeat(43)}`,
    });
    expect(teamInputs).toHaveLength(1);
    expect(teamInputs[0]).toMatchObject({
      scope: 'storage',
      selection: { mode: 'provision-new', parentId: configuration.resourceId },
    });
    expect(teamInputs[0]?.selection.bindings).toBeUndefined();

    const workspace = await provider.execute('workspace-storage', operationInput());
    expect(workspace).toEqual({
      ok: true,
      receiptId: `workspace-storage-receipt-v1-${'w'.repeat(43)}`,
    });
    const workspaceRequest = JSON.parse(String(fetcher.mock.calls[0]?.[1]?.body)) as Record<
      string,
      unknown
    >;
    expect(workspaceRequest).toMatchObject({
      configuredResourceId: configuration.resourceId,
      credentialHandleId: configuration.secretReference.secretId,
      storageCredential: SECRET,
    });

    await expect(provider.execute('first-directory', operationInput())).resolves.toEqual({
      ok: true,
      receiptId: `team-directory-receipt-v1-${'a'.repeat(43)}`,
    });
    expect(teamInputs[1]).toMatchObject({
      scope: 'directory',
      selection: {
        mode: 'use-existing',
        parentId: configuration.resourceId,
        bindings: teamBindings().map(binding => ({
          resource: binding.resource,
          containerId: binding.containerId,
          collectionId: binding.collectionId,
        })),
      },
    });

    expect(
      JSON.stringify([workspace, teamInputs.map(input => input.credentialHandleId)]),
    ).not.toContain(SECRET);
  });

  it('tests only an exact configured Notion page and returns deterministic bounded evidence', async () => {
    const fetcher = vi.fn(async () => ({
      ok: true,
      status: 200,
      async json() {
        return {
          object: 'page',
          id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
          token: SECRET,
        };
      },
    }));
    const provider = harness({ fetcher });

    const result = await provider.testStorage({
      provider: 'notion',
      credential: SECRET,
      resourceKind: 'notion-parent',
      resourceId: configuration.resourceId,
    });

    expect(result).toMatchObject({
      ok: true,
      receiptId: expect.stringMatching(/^notion-storage-test-v1-[A-Za-z0-9_-]{43}$/),
    });
    expect(fetcher).toHaveBeenCalledWith(
      `https://api.notion.com/v1/pages/${configuration.resourceId}`,
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({
          authorization: `Bearer ${SECRET}`,
          'notion-version': '2025-09-03',
        }),
      }),
    );
    expect(JSON.stringify(result)).not.toContain(SECRET);
  });

  it('rejects remote Obsidian endpoints and malformed internal responses without disclosure', async () => {
    const fetcher = vi.fn(async () => ({
      ok: true,
      status: 200,
      async json() {
        return { ok: true, receipt: { receiptId: SECRET } };
      },
    }));
    const provider = harness({ fetcher });

    await expect(
      provider.testStorage({
        provider: 'obsidian',
        credential: SECRET,
        endpointOrigin: 'https://attacker.example',
        resourceKind: 'obsidian-vault',
        resourceId: 'vault-1',
      }),
    ).resolves.toEqual({
      ok: false,
      failureCode: 'conflict',
      retryable: false,
      reconciliationRequired: false,
    });
    expect(fetcher).not.toHaveBeenCalled();

    const result = await provider.execute('workspace-storage', operationInput());
    expect(result).toEqual({
      ok: false,
      failureCode: 'internal',
      retryable: false,
      reconciliationRequired: true,
    });
    expect(JSON.stringify(result)).not.toContain(SECRET);
  });

  it('fails closed before transport when service identity or persisted bindings are absent', async () => {
    const fetcher = vi.fn();
    const noIdentity = harness({ fetcher, internalServiceToken: undefined });
    await expect(noIdentity.execute('workspace-storage', operationInput())).resolves.toEqual({
      ok: false,
      failureCode: 'unavailable',
      retryable: true,
      reconciliationRequired: false,
    });
    expect(fetcher).not.toHaveBeenCalled();

    const noBindings = harness({ fetcher, bindings: [] });
    await expect(noBindings.execute('first-directory', operationInput())).resolves.toEqual({
      ok: false,
      failureCode: 'conflict',
      retryable: false,
      reconciliationRequired: true,
    });
    expect(fetcher).not.toHaveBeenCalled();
  });
});

function harness(
  options: {
    readonly fetcher?: (
      input: string | URL,
      init?: RequestInit,
    ) => Promise<{ readonly ok: boolean; readonly status: number; json(): Promise<unknown> }>;
    readonly teamProvisioning?: ProvisionTeamDirectory;
    readonly bindings?: readonly BootstrapStorageBinding[];
    readonly internalServiceToken?: string;
  } = {},
) {
  const internalServiceToken =
    'internalServiceToken' in options ? options.internalServiceToken : INTERNAL_TOKEN;
  return new ServerBootstrapProviderOperations({
    controlStore: fakeStore(options.bindings ?? teamBindings()),
    resolveCredential: secretId =>
      secretId === configuration.secretReference.secretId ? SECRET : undefined,
    issueIdentifier: prefix => `${prefix}-1`,
    workspaceServiceUrl: 'http://localhost:3002',
    ...(internalServiceToken ? { internalServiceToken } : {}),
    ...(options.fetcher ? { fetcher: options.fetcher } : {}),
    ...(options.teamProvisioning ? { teamProvisioning: options.teamProvisioning } : {}),
    now: () => FIXED_NOW,
  });
}

function fakeStore(bindings: readonly BootstrapStorageBinding[]): ControlStore {
  const transaction = {
    readStorageConfiguration: () => configuration,
    listBootstrapStorageBindings: () => [...bindings],
  } as unknown as ControlTransaction;
  return {
    transaction: operation => operation(transaction),
    close() {},
  };
}

function operationInput(): BootstrapProviderOperationInput {
  return {
    operationId: 'bootstrap-operation-1',
    configurationRevision: 1,
    credentialHandleId: configuration.secretReference.secretId,
    provider: 'notion',
    principal: {
      principalId: 'user-owner-1',
      displayName: 'Owner User',
    },
    team: {
      teamId: 'team-1',
      name: 'First Team',
      handle: 'first-team',
    },
    project: {
      projectId: 'project-1',
      name: 'First Project',
    },
    workAreaIds: ['planning'],
  };
}

function teamBindings(): BootstrapStorageBinding[] {
  return (['teams', 'users', 'memberships', 'projects', 'work-areas'] as const).map(resource => ({
    operationId: 'bootstrap-operation-1',
    configurationRevision: 1,
    provider: 'notion',
    parentId: configuration.resourceId!,
    resource,
    containerId: `database-${resource}`,
    collectionId: `data-source-${resource}`,
    schemaContractVersion: 'team-notion-schema-v1',
    createdAt: FIXED_NOW.toISOString(),
  }));
}
