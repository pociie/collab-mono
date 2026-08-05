import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SqliteControlStore } from '../../adapters/outbound/control-store/sqlite-control-store.js';
import { NodeSecurityTokenService } from '../../adapters/outbound/secret-store/node-security-token-service.js';
import { BootstrapCoordinationService } from './bootstrap-coordination.service.js';
import { BootstrapProviderOrchestrationService } from './bootstrap-provider-orchestration.service.js';
import type { BootstrapProviderOperations } from './ports/bootstrap-provider-operations.js';
import { SecurityControlService } from './security-control.service.js';

const directories: string[] = [];

afterEach(() => {
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

describe('BootstrapProviderOrchestrationService', () => {
  it('executes the three provider steps serially and replays without provider writes', async () => {
    const harness = createHarness();
    const execute = vi.fn<BootstrapProviderOperations['execute']>(async step => ({
      ok: true,
      receiptId: `receipt-${step}`,
    }));
    const service = new BootstrapProviderOrchestrationService(
      harness.security,
      harness.coordination,
      { execute, testStorage: async () => ({ ok: true, receiptId: 'test-receipt' }) },
    );
    const request = bootstrapRequest(harness.setupToken);

    const first = await service.run(request);
    const replay = await service.run(request);

    expect(first).toMatchObject({
      outcome: 'prepared',
      operation: {
        teamStorage: { state: 'succeeded', receiptId: 'receipt-team-storage' },
        workspaceStorage: { state: 'succeeded', receiptId: 'receipt-workspace-storage' },
        firstDirectory: { state: 'succeeded', receiptId: 'receipt-first-directory' },
      },
    });
    expect(replay).toEqual(first);
    expect(execute.mock.calls.map(([step]) => step)).toEqual([
      'team-storage',
      'workspace-storage',
      'first-directory',
    ]);
    const serializedCalls = JSON.stringify(execute.mock.calls);
    expect(serializedCalls).not.toContain(harness.setupToken);
    expect(serializedCalls).not.toContain('0123456789abcdef012345');
  });

  it('records a bounded failure and never starts later provider steps', async () => {
    const harness = createHarness();
    const execute = vi.fn<BootstrapProviderOperations['execute']>(async step =>
      step === 'workspace-storage'
        ? {
            ok: false,
            failureCode: 'invalid-schema',
            retryable: false,
            reconciliationRequired: true,
          }
        : { ok: true, receiptId: `receipt-${step}` },
    );
    const service = new BootstrapProviderOrchestrationService(
      harness.security,
      harness.coordination,
      { execute, testStorage: async () => ({ ok: true, receiptId: 'test-receipt' }) },
    );

    const result = await service.run(bootstrapRequest(harness.setupToken));

    expect(result).toMatchObject({
      outcome: 'failed',
      operation: {
        state: 'failed',
        failureStep: 'workspace-storage',
        failureCode: 'invalid-schema',
        retryable: false,
        reconciliationRequired: true,
        firstDirectory: { state: 'pending' },
      },
    });
    expect(execute.mock.calls.map(([step]) => step)).toEqual(['team-storage', 'workspace-storage']);
  });

  it('resumes a retryable failed step from durable intent without repeating succeeded steps', async () => {
    const harness = createHarness();
    let workspaceAttempts = 0;
    const execute = vi.fn<BootstrapProviderOperations['execute']>(async step => {
      if (step === 'workspace-storage' && workspaceAttempts++ === 0) {
        return {
          ok: false,
          failureCode: 'unavailable',
          retryable: true,
          reconciliationRequired: true,
        };
      }
      return { ok: true, receiptId: `receipt-${step}` };
    });
    const service = new BootstrapProviderOrchestrationService(
      harness.security,
      harness.coordination,
      { execute, testStorage: async () => ({ ok: true, receiptId: 'test-receipt' }) },
    );
    const failed = await service.run(bootstrapRequest(harness.setupToken));
    if (!('operation' in failed)) throw new Error('Expected failed operation');

    const resumed = await service.resume(
      harness.setupToken,
      failed.operation.operationId,
      failed.operation.revision,
    );

    expect(resumed).toMatchObject({
      outcome: 'prepared',
      operation: {
        teamStorage: { state: 'succeeded', receiptId: 'receipt-team-storage' },
        workspaceStorage: { state: 'succeeded', receiptId: 'receipt-workspace-storage' },
        firstDirectory: { state: 'succeeded', receiptId: 'receipt-first-directory' },
      },
    });
    expect(execute.mock.calls.map(([step]) => step)).toEqual([
      'team-storage',
      'workspace-storage',
      'workspace-storage',
      'first-directory',
    ]);
  });

  it('fails closed for expired setup authority and provider exceptions', async () => {
    const harness = createHarness();
    const execute = vi.fn<BootstrapProviderOperations['execute']>(async () => {
      throw new Error('provider body includes secret-token');
    });
    const service = new BootstrapProviderOrchestrationService(
      harness.security,
      harness.coordination,
      { execute, testStorage: async () => ({ ok: true, receiptId: 'test-receipt' }) },
    );

    await expect(service.run(bootstrapRequest('expired-token'))).resolves.toEqual({
      outcome: 'setup-expired',
    });
    const result = await service.run(bootstrapRequest(harness.setupToken));
    expect(result).toMatchObject({
      outcome: 'failed',
      operation: {
        failureStep: 'team-storage',
        failureCode: 'internal',
        reconciliationRequired: true,
      },
    });
    expect(JSON.stringify(result)).not.toMatch(/secret-token|provider body/);
  });
});

function createHarness() {
  const directory = mkdtempSync(join(tmpdir(), 'collab-admin-provider-orchestration-'));
  directories.push(directory);
  const store = new SqliteControlStore({ databasePath: join(directory, 'control.db') });
  const tokens = new NodeSecurityTokenService();
  const security = new SecurityControlService(store, tokens);
  security.initializeBootstrapToken('bootstrap-secret');
  const claimed = security.claimBootstrap('bootstrap-secret', 60_000);
  if (!claimed.claimed) throw new Error('Expected setup session');
  return {
    security,
    coordination: new BootstrapCoordinationService(store, tokens),
    setupToken: claimed.setup.token,
  };
}

function bootstrapRequest(setupSessionToken: string) {
  return {
    setupSessionToken,
    idempotencyKey: '0123456789abcdef012345',
    provider: 'notion' as const,
    principalId: 'principal-first',
    principalDisplayName: 'First Administrator',
    teamId: 'team-first',
    teamName: 'First Team',
    teamHandle: 'first-team',
    projectId: 'project-first',
    projectName: 'First Project',
    workAreaIds: ['planning'],
    storageConfigurationRevision: 1,
    storageSecretId: 'secret-storage-first',
  };
}
