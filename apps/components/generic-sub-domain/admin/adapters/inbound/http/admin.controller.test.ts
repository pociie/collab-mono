import { HttpException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { RequestAuthority } from '../../../application/security-control/request-authority.js';
import { AdminController } from './admin.controller.js';
import type { RequestAuthorityHttpResolver } from './security/request-authority-http-resolver.js';
import { SecurityHttpPolicy } from './security/security-http-policy.js';

describe('AdminController authorization', () => {
  it('keeps owner and storage-administrator authority independent', async () => {
    const owner = createController(browser([]));
    const denied = await rejection(owner.controller.getStorage(request()));
    expect(denied.getStatus()).toBe(403);
    expect(denied.getResponse()).toMatchObject({ code: 'auth.forbidden' });

    const storageAdmin = createController(browser(['storage:manage']));
    storageAdmin.queryBus.execute.mockResolvedValue({ configured: {}, available: [] });
    await expect(storageAdmin.controller.getStorage(request())).resolves.toBeDefined();
  });

  it('allows only the exact service diagnostics capability on storage reads', async () => {
    const service: RequestAuthority = {
      kind: 'service',
      serviceId: 'observer-runtime',
      audience: 'admin',
      capabilities: ['storage:diagnostics'],
    };
    const harness = createController(service);
    harness.queryBus.execute.mockResolvedValue({ configured: {}, available: [] });
    await expect(harness.controller.getStorage(request())).resolves.toBeDefined();

    const denied = await rejection(harness.controller.reloadStorage(request()));
    expect(denied.getStatus()).toBe(403);
    expect(harness.commandBus.execute).not.toHaveBeenCalled();
  });

  it('requires exact browser Origin before storage mutation', async () => {
    const harness = createController(browser(['storage:manage']));
    const denied = await rejection(harness.controller.reloadStorage(request()));
    expect(denied.getStatus()).toBe(403);
    expect(denied.getResponse()).toMatchObject({ code: 'auth.forbidden' });
  });

  it('maps invalid internal identity without browser fallback', async () => {
    const harness = createController({ kind: 'public' }, 'invalid-service');
    const denied = await rejection(
      harness.controller.getStorage(
        request({ cookie: 'collab_session=valid', 'x-collab-service-id': 'unknown' }),
      ),
    );
    expect(denied.getStatus()).toBe(401);
    expect(denied.getResponse()).toMatchObject({ code: 'internal-service.unauthorized' });
  });

  it('allows only trusted-origin storage setup in direct-dashboard mode', async () => {
    const harness = createController({ kind: 'public' }, 'available', true);
    harness.queryBus.execute.mockResolvedValue({ configured: {}, available: [] });
    harness.commandBus.execute.mockResolvedValue({ configured: {}, available: [] });

    await expect(harness.controller.getStorage(request())).resolves.toBeDefined();
    await expect(
      harness.controller.reloadStorage(request({ origin: 'http://localhost:5173' })),
    ).resolves.toBeDefined();

    const denied = await rejection(
      harness.controller.reloadStorage(request({ origin: 'http://localhost:5173.evil' })),
    );
    expect(denied.getStatus()).toBe(403);
  });

  it('retains direct-dashboard storage access after a storage user session is established', async () => {
    const harness = createController(browser([]), 'available', true);
    harness.commandBus.execute.mockResolvedValue({ configured: {}, available: [] });

    await expect(
      harness.controller.reloadStorage(request({ origin: 'http://localhost:5173' })),
    ).resolves.toBeDefined();
  });
});

function createController(
  authority: RequestAuthority,
  outcome: 'available' | 'invalid-service' = 'available',
  directDashboardStorageAccess = false,
) {
  const commandBus = { execute: vi.fn() };
  const queryBus = { execute: vi.fn() };
  const authorities = {
    async resolve() {
      return outcome === 'available'
        ? ({ outcome, authority } as const)
        : ({ outcome: 'invalid-service' } as const);
    },
  } as unknown as RequestAuthorityHttpResolver;
  return {
    commandBus,
    queryBus,
    controller: new AdminController(
      commandBus as never,
      queryBus as never,
      authorities,
      new SecurityHttpPolicy({
        authMode: 'session',
        trustedOrigins: ['http://localhost:5173'],
        secureCookies: false,
        directDashboardStorageAccess,
      }),
    ),
  };
}

function browser(systemPermissions: readonly 'storage:manage'[]): RequestAuthority {
  return {
    kind: 'browser',
    sessionId: 'session-1',
    principalId: 'owner-1',
    memberships: [{ teamId: 'team-1', role: 'owner', projectIds: ['project-1'] }],
    systemPermissions,
  };
}

function request(headers: Record<string, string> = {}) {
  return { headers };
}

async function rejection(promise: Promise<unknown>): Promise<HttpException> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof HttpException) return error;
    throw error;
  }
  throw new Error('expected rejection');
}
