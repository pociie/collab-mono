import { describe, expect, it, vi } from 'vitest';
import { ProvisionWorkspaceStorageCommand } from '../../../adapters/inbound/cqrs/workspace-storage/commands.js';
import { ProvisionWorkspaceStorageHandler } from '../../../adapters/inbound/cqrs/workspace-storage/command-handlers.js';
import type { WorkspaceStorageOperationsPort } from '../../ports/outbound/workspace-storage-operations.js';
import { ProvisionWorkspaceStorageUseCase } from './provision-workspace-storage.use-case.js';

describe('Board Workspace storage provision mapping', () => {
  it('preserves every bounded input and success field through application and CQRS', async () => {
    const providerResult = successResult();
    const conduct = vi.fn(async () => providerResult);
    const useCase = new ProvisionWorkspaceStorageUseCase(storageOperations(conduct));
    const handler = new ProvisionWorkspaceStorageHandler(useCase);

    const result = await handler.execute(new ProvisionWorkspaceStorageCommand(input()));

    expect(conduct).toHaveBeenCalledWith(input());
    expect(result).toEqual(successResult());
    expect(result).not.toBe(providerResult);
    expect(JSON.stringify(result)).not.toContain('credential-handle-sensitive-marker');
  });

  it('preserves retryable failure fields and returns the same result on replay without a journal', async () => {
    const failure = {
      ok: false,
      phase: 'reconcile',
      failureCode: 'conflict',
      retryable: true,
      reconciliationRequired: true,
      receiptId: 'workspace-receipt-v1-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
      diagnostics: ['resource-conflict'],
    } as const;
    const conduct = vi.fn(async () => failure);
    const useCase = new ProvisionWorkspaceStorageUseCase(storageOperations(conduct));

    const first = await useCase.conduct(input());
    const replay = await useCase.conduct(input());

    expect(first).toEqual(failure);
    expect(replay).toEqual(first);
    expect(conduct).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(replay)).not.toContain('credential-handle-sensitive-marker');
  });
});

function input() {
  return {
    operationId: 'operation-1',
    configurationRevision: 7,
    provider: 'notion' as const,
    teamId: 'team-1',
    projectId: 'project-1',
    workAreaIds: ['work-area-1', 'work-area-2'],
    expectedResourceRevision: 'resource-revision-1',
    credentialHandleId: 'credential-handle-sensitive-marker',
  };
}

function successResult() {
  return {
    ok: true as const,
    receipt: {
      version: 1 as const,
      receiptId: 'workspace-receipt-v1-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
      operationId: 'operation-1',
      configurationRevision: 7,
      provider: 'notion' as const,
      resourceKind: 'notion-database' as const,
      resourceFingerprint: 'resource-fingerprint-1',
      schemaRevision: 'schema-revision-1',
      projectionRevision: 'projection-revision-1',
      disposition: 'matched' as const,
    },
    diagnostics: [],
  };
}

function storageOperations(
  conduct: WorkspaceStorageOperationsPort['provisionStorage']['conduct'],
): WorkspaceStorageOperationsPort {
  return {
    provisionStorage: { conduct },
    configureStorage: {
      async conduct() {
        throw new Error('Legacy configure must not be called');
      },
    },
    readStorageStatus: {
      conduct() {
        throw new Error('Legacy status must not be called');
      },
    },
    reloadStorage: {
      async conduct() {
        throw new Error('Legacy reload must not be called');
      },
    },
    switchStorage: {
      async conduct() {
        throw new Error('Legacy switch must not be called');
      },
    },
    testStorage: {
      async conduct() {
        throw new Error('Legacy test must not be called');
      },
    },
  };
}
