import { describe, expect, it, vi } from 'vitest';
import type {
  WorkspaceNotionStorageProvisionerDependencies,
  WorkspaceStorageProvisioner,
} from '@collab/feature-workspace-model/composition';
import { InternalWorkspaceProvisioningService } from './internal-workspace-provisioning.service.js';

describe('InternalWorkspaceProvisioningService', () => {
  it('invokes the accepted Notion provisioner with request-scoped credential and resource access', async () => {
    const credential = 'notion-credential-must-never-be-returned';
    const resourceId = 'notion-page-parent-explicit';
    const provision = vi.fn<WorkspaceStorageProvisioner['provision']>();
    const createNotionProvisioner = vi.fn(
      (
        dependencies: WorkspaceNotionStorageProvisionerDependencies,
      ): WorkspaceStorageProvisioner => ({
        async provision(input) {
          expect(await dependencies.resolveCredential(input.credentialHandleId)).toBe(credential);
          expect(await dependencies.resolveCredential('different-handle')).toBeUndefined();
          expect(await dependencies.readConfiguredResourceId(input)).toBe(resourceId);
          provision(input);
          return {
            ok: true,
            provider: 'notion',
            evidence: {
              provider: 'notion',
              resourceKind: 'notion-database',
              resourceFingerprint: 'notion-resource-fingerprint-1',
              schemaRevision: 'notion-schema-revision-1',
              projectionRevision: 'notion-projection-revision-1',
              disposition: 'created',
            },
            diagnostics: [],
          };
        },
      }),
    );
    const service = new InternalWorkspaceProvisioningService({ createNotionProvisioner });

    const result = await service.provision(
      request({ storageCredential: credential, configuredResourceId: resourceId }),
    );

    expect(result).toMatchObject({
      ok: true,
      receipt: {
        version: 1,
        operationId: 'operation-1',
        configurationRevision: 3,
        provider: 'notion',
        resourceKind: 'notion-database',
        disposition: 'created',
      },
      diagnostics: [],
    });
    expect(createNotionProvisioner).toHaveBeenCalledTimes(1);
    expect(provision).toHaveBeenCalledWith(providerNeutralInput());
    const serialized = JSON.stringify(result);
    expect(serialized).not.toContain(credential);
    expect(serialized).not.toContain('credential-handle-1');
    expect(serialized).not.toContain(resourceId);
  });

  it('rejects malformed and non-closed requests before invoking a provider', async () => {
    const createNotionProvisioner = vi.fn();
    const service = new InternalWorkspaceProvisioningService({ createNotionProvisioner });
    const invalidRequests = [
      undefined,
      request({ provider: 'dropbox' }),
      request({ workAreaIds: 'work-area-1' }),
      request({ storageCredential: '' }),
      request({ unexpectedProviderBody: 'raw' }),
      request({ operationId: 'unsafe/operation' }),
    ];

    for (const invalidRequest of invalidRequests) {
      await expect(service.provision(invalidRequest)).resolves.toEqual(invalidInputFailure());
    }
    expect(createNotionProvisioner).not.toHaveBeenCalled();
  });

  it('requires an explicit configured Notion database, data source, or page parent', async () => {
    const createNotionProvisioner = vi.fn();
    const service = new InternalWorkspaceProvisioningService({ createNotionProvisioner });

    await expect(service.provision(request({ configuredResourceId: undefined }))).resolves.toEqual(
      invalidInputFailure(),
    );
    await expect(service.provision(request({ configuredResourceId: '' }))).resolves.toEqual(
      invalidInputFailure(),
    );
    expect(createNotionProvisioner).not.toHaveBeenCalled();
  });

  it('returns bounded failure when the provider throws and never discloses raw data', async () => {
    const credential = 'credential-provider-exception-marker';
    const service = new InternalWorkspaceProvisioningService({
      createNotionProvisioner: () => ({
        async provision() {
          throw new Error(`provider response included ${credential} at https://notion.invalid`);
        },
      }),
    });

    const result = await service.provision(request({ storageCredential: credential }));

    expect(result).toEqual({
      ok: false,
      phase: 'inspect',
      failureCode: 'internal',
      retryable: false,
      reconciliationRequired: true,
      diagnostics: ['internal-error'],
    });
    expect(JSON.stringify(result)).not.toMatch(
      /credential-provider|notion\.invalid|provider response/,
    );
  });

  it('preserves a safe provider failure without provider or credential detail', async () => {
    const credential = 'credential-safe-failure-marker';
    const service = new InternalWorkspaceProvisioningService({
      createNotionProvisioner: () => ({
        async provision() {
          return {
            ok: false,
            provider: 'notion',
            phase: 'reconcile',
            failureCode: 'invalid-schema',
            retryable: false,
            reconciliationRequired: true,
            diagnostics: ['schema-invalid'],
          };
        },
      }),
    });

    const result = await service.provision(request({ storageCredential: credential }));

    expect(result).toEqual({
      ok: false,
      phase: 'reconcile',
      failureCode: 'invalid-schema',
      retryable: false,
      reconciliationRequired: true,
      diagnostics: ['schema-invalid'],
    });
    expect(JSON.stringify(result)).not.toContain(credential);
  });

  it('replays stable provider evidence to the same bounded receipt', async () => {
    const service = new InternalWorkspaceProvisioningService({
      createNotionProvisioner: () => ({
        async provision() {
          return {
            ok: true,
            provider: 'notion',
            evidence: {
              provider: 'notion',
              resourceKind: 'notion-database',
              resourceFingerprint: 'notion-resource-fingerprint-1',
              schemaRevision: 'notion-schema-revision-1',
              projectionRevision: 'notion-projection-revision-1',
              disposition: 'matched',
            },
            diagnostics: [],
          };
        },
      }),
    });

    const first = await service.provision(request());
    const replay = await service.provision(request());

    expect(replay).toEqual(first);
  });

  it('keeps Obsidian first-time creation stopped with the accepted bounded outcome', async () => {
    const createNotionProvisioner = vi.fn();
    const service = new InternalWorkspaceProvisioningService({ createNotionProvisioner });

    const result = await service.provision(
      request({
        provider: 'obsidian',
        configuredResourceId: undefined,
        expectedResourceRevision: undefined,
      }),
    );

    expect(result).toEqual({
      ok: false,
      phase: 'inspect',
      failureCode: 'conflict',
      retryable: false,
      reconciliationRequired: true,
      diagnostics: ['resource-not-found', 'obsidian-create-if-absent-unproven'],
    });
    expect(createNotionProvisioner).not.toHaveBeenCalled();
  });
});

function request(overrides: Record<string, unknown> = {}) {
  return {
    operationId: 'operation-1',
    configurationRevision: 3,
    provider: 'notion',
    teamId: 'team-1',
    projectId: 'project-1',
    workAreaIds: ['work-area-1'],
    expectedResourceRevision: 'resource-revision-1',
    credentialHandleId: 'credential-handle-1',
    configuredResourceId: 'notion-page-parent-1',
    storageCredential: 'notion-credential-1',
    ...overrides,
  };
}

function providerNeutralInput() {
  return {
    operationId: 'operation-1',
    configurationRevision: 3,
    provider: 'notion',
    teamId: 'team-1',
    projectId: 'project-1',
    workAreaIds: ['work-area-1'],
    expectedResourceRevision: 'resource-revision-1',
    credentialHandleId: 'credential-handle-1',
  };
}

function invalidInputFailure() {
  return {
    ok: false,
    phase: 'inspect',
    failureCode: 'invalid-input',
    retryable: false,
    reconciliationRequired: false,
    diagnostics: ['input-invalid'],
  };
}
