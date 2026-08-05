import { HttpException, HttpStatus } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { ProvisionInternalWorkspaceStorage } from '../../../application/ports/inbound/internal-workspace-provisioning.js';
import { InternalWorkspaceProvisioningService } from '../../../composition/workspace-storage/internal-workspace-provisioning.service.js';
import { InternalWorkspaceProvisioningController } from './internal-workspace-provisioning.controller.js';
import { InternalServiceIdentityVerifier } from './security/internal-service-identity.js';

const SERVICE_TOKEN = 'board-internal-service-token-with-at-least-32-characters';

describe('InternalWorkspaceProvisioningController', () => {
  it('fails closed when service identity configuration is missing', () => {
    const provision = vi.fn();
    const controller = controllerWith(undefined, provision);

    expectUnauthorized(() => controller.provision(SERVICE_TOKEN, request()));
    expect(provision).not.toHaveBeenCalled();
  });

  it('rejects a missing, wrong, non-exact, or multi-valued service identity', () => {
    const provision = vi.fn();
    const controller = controllerWith(SERVICE_TOKEN, provision);

    for (const token of [
      undefined,
      'wrong-internal-service-token-with-at-least-32-characters',
      `${SERVICE_TOKEN} `,
      [SERVICE_TOKEN],
    ]) {
      expectUnauthorized(() => controller.provision(token, request()));
    }
    expect(provision).not.toHaveBeenCalled();
  });

  it('accepts only the exact configured identity and returns the bounded result', async () => {
    const result = {
      ok: true as const,
      receipt: {
        version: 1 as const,
        receiptId: 'workspace-receipt-v1-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
        operationId: 'operation-1',
        configurationRevision: 3,
        provider: 'notion' as const,
        resourceKind: 'notion-database' as const,
        resourceFingerprint: 'notion-resource-fingerprint-1',
        schemaRevision: 'notion-schema-revision-1',
        projectionRevision: 'notion-projection-revision-1',
        disposition: 'matched' as const,
      },
      diagnostics: [],
    };
    const provision = vi.fn(async () => result);
    const controller = controllerWith(SERVICE_TOKEN, provision);

    await expect(controller.provision(SERVICE_TOKEN, request())).resolves.toEqual(result);
    expect(provision).toHaveBeenCalledWith(request());
  });

  it('authenticates before returning the service invalid-request outcome', async () => {
    const service = new InternalWorkspaceProvisioningService({
      createNotionProvisioner: vi.fn(),
    });
    const controller = new InternalWorkspaceProvisioningController(
      new InternalServiceIdentityVerifier(SERVICE_TOKEN),
      service,
    );

    await expect(controller.provision(SERVICE_TOKEN, { provider: 'notion' })).resolves.toEqual({
      ok: false,
      phase: 'inspect',
      failureCode: 'invalid-input',
      retryable: false,
      reconciliationRequired: false,
      diagnostics: ['input-invalid'],
    });
  });

  it('returns only the bounded failure when the provider throws raw credential detail', async () => {
    const credential = 'controller-provider-credential-marker';
    const service = new InternalWorkspaceProvisioningService({
      createNotionProvisioner: () => ({
        async provision() {
          throw new Error(`provider exception leaked ${credential}`);
        },
      }),
    });
    const controller = new InternalWorkspaceProvisioningController(
      new InternalServiceIdentityVerifier(SERVICE_TOKEN),
      service,
    );

    const result = await controller.provision(
      SERVICE_TOKEN,
      request({ storageCredential: credential }),
    );

    expect(result).toEqual({
      ok: false,
      phase: 'inspect',
      failureCode: 'internal',
      retryable: false,
      reconciliationRequired: true,
      diagnostics: ['internal-error'],
    });
    expect(JSON.stringify(result)).not.toMatch(/controller-provider|provider exception/);
  });
});

function controllerWith(
  configuredToken: string | undefined,
  provision: (request: unknown) => Promise<unknown>,
): InternalWorkspaceProvisioningController {
  return new InternalWorkspaceProvisioningController(
    new InternalServiceIdentityVerifier(configuredToken),
    { provision } as unknown as ProvisionInternalWorkspaceStorage,
  );
}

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

function expectUnauthorized(operation: () => unknown): void {
  try {
    operation();
  } catch (error) {
    expect(error).toBeInstanceOf(HttpException);
    expect((error as HttpException).getStatus()).toBe(HttpStatus.UNAUTHORIZED);
    expect((error as HttpException).getResponse()).toMatchObject({
      code: 'internal-service.unauthorized',
      retryable: false,
    });
    expect((error as HttpException).getResponse()).toHaveProperty('correlationId');
    return;
  }
  throw new Error('Expected unauthorized HttpException');
}
