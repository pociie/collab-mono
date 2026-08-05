import { HttpException, HttpStatus } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { RequestAuthority } from '@collab/app-admin/inbound';
import {
  WorkspaceAuthorizationScopeUnavailableError,
  type WorkspaceAuthorizationScopeReader,
} from '../../../../application/ports/outbound/workspace-authorization-scope-reader.js';
import { BoardAuthorizationService } from './board-authorization.service.js';
import { BoardTrustedOriginPolicy } from './trusted-origin.js';

describe('BoardAuthorizationService', () => {
  it('maps public, observer, and cross-project denials to the locked safe status/code pairs', () => {
    const service = authorizationService({ kind: 'public' });
    expectDenied(
      () => service.requireScope({ kind: 'public' }, { teamId: 'team-1' }, 'read'),
      HttpStatus.UNAUTHORIZED,
      'auth.unauthenticated',
    );
    expectDenied(
      () => service.requireScope(browser('observer'), { teamId: 'team-1' }, 'write'),
      HttpStatus.FORBIDDEN,
      'auth.forbidden',
    );
    expectDenied(
      () =>
        service.requireScope(
          browser('member'),
          { teamId: 'team-1', projectId: 'other-project' },
          'read',
        ),
      HttpStatus.NOT_FOUND,
      'resource.not-found',
    );
  });

  it('checks exact origin before mutations and keeps owner separate from storage admin', () => {
    const owner = browser('owner');
    const service = authorizationService(owner);
    expectDenied(
      () => service.requireTrustedOrigin({ headers: { origin: 'https://collab.test.evil' } }),
      HttpStatus.FORBIDDEN,
      'auth.forbidden',
    );
    expect(() =>
      service.requireTrustedOrigin({ headers: { origin: 'https://collab.test' } }),
    ).not.toThrow();
    expectDenied(
      () => service.requireStorageManager(owner),
      HttpStatus.FORBIDDEN,
      'auth.forbidden',
    );
    expect(() =>
      service.requireStorageManager({ ...owner, systemPermissions: ['storage:manage'] }),
    ).not.toThrow();
  });

  it('resolves mission scope before applying membership and observer decisions', async () => {
    const scopes = scopeReader({ teamId: 'team-1', projectId: 'project-1' });
    const service = authorizationService(browser('member'), scopes);
    await expect(
      service.requireResolvedScope(
        browser('member'),
        { kind: 'mission', missionId: 'mission-1' },
        'write',
      ),
    ).resolves.toMatchObject({ principalId: 'principal-1' });
    expect(scopes.resolve).toHaveBeenCalledWith({ kind: 'mission', missionId: 'mission-1' });
  });

  it('maps an unavailable authoritative storage scope to one bounded retryable response', async () => {
    const scopes = scopeReader(undefined);
    scopes.resolve.mockRejectedValueOnce(new WorkspaceAuthorizationScopeUnavailableError());
    const authority = browser('member');
    const service = authorizationService(authority, scopes);

    await expect(
      service.resolve({ headers: { cookie: 'collab_session=session-1' } }),
    ).resolves.toBe(authority);

    await expect(
      service.requireResolvedScope(
        authority,
        { kind: 'document', documentId: 'document-1' },
        'write',
      ),
    ).rejects.toMatchObject({
      status: HttpStatus.SERVICE_UNAVAILABLE,
      response: { code: 'storage.unavailable', retryable: true },
    });
    await expect(
      service.resolve({ headers: { cookie: 'collab_session=session-1' } }),
    ).resolves.toBe(authority);
  });
});

function authorizationService(
  authority: RequestAuthority,
  scopes: WorkspaceAuthorizationScopeReader = scopeReader(undefined),
): BoardAuthorizationService {
  return new BoardAuthorizationService(
    { resolve: vi.fn(async () => authority) } as never,
    scopes,
    new BoardTrustedOriginPolicy(['https://collab.test']),
  );
}

function scopeReader(
  scope: { teamId: string; projectId: string } | undefined,
): WorkspaceAuthorizationScopeReader & { resolve: ReturnType<typeof vi.fn> } {
  return {
    resolve: vi.fn(async () => scope),
    resolveGraph: vi.fn(() => scope),
    resolveCurrentGraph: vi.fn(() => scope),
    missionIdsFor: vi.fn(async () => new Set(['mission-1'])),
    workAreaBelongsToProject: vi.fn(async () => true),
    goalBelongsToMission: vi.fn(async () => true),
    missionBelongsToDocument: vi.fn(async () => true),
  };
}

function browser(
  role: 'owner' | 'member' | 'observer',
): Extract<RequestAuthority, { readonly kind: 'browser' }> {
  return {
    kind: 'browser',
    sessionId: 'session-1',
    principalId: 'principal-1',
    memberships: [{ teamId: 'team-1', role, projectIds: ['project-1'] }],
    systemPermissions: [],
  };
}

function expectDenied(operation: () => unknown, status: HttpStatus, code: string): void {
  try {
    operation();
  } catch (error) {
    expect(error).toBeInstanceOf(HttpException);
    expect((error as HttpException).getStatus()).toBe(status);
    expect((error as HttpException).getResponse()).toMatchObject({ code, retryable: false });
    expect((error as HttpException).getResponse()).toHaveProperty('correlationId');
    return;
  }
  throw new Error('Expected authorization denial');
}
