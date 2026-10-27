import { HttpStatus } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { RequestAuthority } from '@collab/app-admin/inbound';
import type { WorkspaceAuthorizationScopeReader } from '../../../application/ports/outbound/workspace-authorization-scope-reader.js';
import { AdminController } from './admin.controller.js';
import { WorkspaceController } from './workspace.controller.js';
import { BoardAuthorizationService } from './security/board-authorization.service.js';
import {
  BoardHttpAuthorityResolver,
  BoardServiceIdentityVerifier,
} from './security/board-http-authority.js';
import { BoardTrustedOriginPolicy } from './security/trusted-origin.js';

describe('Board HTTP route authorization', () => {
  it('rejects anonymous Workspace reads before executing a query', async () => {
    const queryBus = { execute: vi.fn() };
    const controller = new WorkspaceController(
      { execute: vi.fn() } as never,
      queryBus as never,
      security(undefined),
    );

    await expect(controller.getWorkspaceData('team-1', undefined, request())).rejects.toMatchObject(
      { status: HttpStatus.UNAUTHORIZED },
    );
    expect(queryBus.execute).not.toHaveBeenCalled();
  });

  it('filters Workspace data to the current membership project list', async () => {
    const queryBus = {
      execute: vi.fn(async () => ({
        revision: 'global-revision',
        source: 'obsidian',
        syncedAt: '2026-08-05T00:00:00.000Z',
        documents: [document('project-1'), document('project-2')],
        missions: [mission('project-1'), mission('project-2')],
      })),
    };
    const controller = new WorkspaceController(
      { execute: vi.fn() } as never,
      queryBus as never,
      security(browser('member')),
    );

    const result = await controller.getWorkspaceData(
      'team-1',
      undefined,
      request({ cookie: 'collab_session=session-1' }),
    );
    expect(result.documents.map(item => item.projectId)).toEqual(['project-1']);
    expect(result.missions.map(item => item.projectId)).toEqual(['project-1']);
    expect(queryBus.execute).toHaveBeenCalledTimes(1);
  });

  it('rejects observer document mutations before invoking the command bus', async () => {
    const commandBus = { execute: vi.fn() };
    const controller = new WorkspaceController(
      commandBus as never,
      { execute: vi.fn() } as never,
      security(browser('observer')),
    );

    await expect(
      controller.createDocument(
        {
          teamId: 'team-1',
          projectId: 'project-1',
          workAreaId: 'work-area-1',
          title: 'Document',
          dueDate: '2026-08-05',
          markdown: '# Document',
        },
        request({ cookie: 'collab_session=session-1', origin: 'https://collab.test' }),
      ),
    ).rejects.toMatchObject({ status: HttpStatus.FORBIDDEN });
    expect(commandBus.execute).not.toHaveBeenCalled();
  });

  it('keeps Board storage management separate from Team owner role', async () => {
    const queryBus = { execute: vi.fn() };
    const controller = new AdminController(
      { execute: vi.fn() } as never,
      queryBus as never,
      security(browser('owner')),
    );

    await expect(
      controller.getStorage(request({ cookie: 'collab_session=session-1' })),
    ).rejects.toMatchObject({ status: HttpStatus.FORBIDDEN });
    expect(queryBus.execute).not.toHaveBeenCalled();
  });

  it('limits anonymous direct-dashboard access to trusted-origin storage mutations', async () => {
    const commandBus = { execute: vi.fn(async () => ({ configured: {}, available: [] })) };
    const queryBus = { execute: vi.fn(async () => ({ configured: {}, available: [] })) };
    const controller = new AdminController(
      commandBus as never,
      queryBus as never,
      security(undefined, true),
    );

    await expect(controller.getStorage(request())).resolves.toBeDefined();
    await expect(
      controller.reloadStorage(request({ origin: 'https://collab.test' })),
    ).resolves.toBeDefined();
    await expect(
      controller.reloadStorage(request({ origin: 'https://collab.test.evil' })),
    ).rejects.toMatchObject({ status: HttpStatus.FORBIDDEN });
  });

  it('retains direct-dashboard storage access for a storage-backed browser session', async () => {
    const commandBus = { execute: vi.fn(async () => ({ configured: {}, available: [] })) };
    const controller = new AdminController(
      commandBus as never,
      { execute: vi.fn() } as never,
      security(browser('member'), true),
    );

    await expect(
      controller.reloadStorage(
        request({ cookie: 'collab_session=session-1', origin: 'https://collab.test' }),
      ),
    ).resolves.toBeDefined();
  });

  it('allows an in-scope member graph mutation and rejects an observer on the same scope', async () => {
    const graph = { doc: { team: 'team-1', projectId: 'project-1' } };
    const commandBus = { execute: vi.fn(async () => ({ ok: true })) };
    const memberController = new AdminController(
      commandBus as never,
      { execute: vi.fn() } as never,
      security(browser('member')),
    );
    await expect(
      memberController.setGraph(
        graph,
        request({ cookie: 'collab_session=session-1', origin: 'https://collab.test' }),
      ),
    ).resolves.toEqual({ ok: true });

    const observerController = new AdminController(
      commandBus as never,
      { execute: vi.fn() } as never,
      security(browser('observer')),
    );
    await expect(
      observerController.setGraph(
        graph,
        request({ cookie: 'collab_session=session-1', origin: 'https://collab.test' }),
      ),
    ).rejects.toMatchObject({ status: HttpStatus.FORBIDDEN });
  });
});

function security(
  authority: RequestAuthority | undefined,
  directDashboardStorageAccess = false,
): BoardAuthorizationService {
  const resolver = new BoardHttpAuthorityResolver(
    { read: vi.fn(async () => authority as never) },
    new BoardServiceIdentityVerifier([]),
  );
  return new BoardAuthorizationService(
    resolver,
    scopes(),
    new BoardTrustedOriginPolicy(['https://collab.test'], directDashboardStorageAccess),
  );
}

function scopes(): WorkspaceAuthorizationScopeReader {
  return {
    resolve: vi.fn(async locator => {
      if (locator.kind === 'document' && locator.documentId === 'document-1') {
        return { teamId: 'team-1', projectId: 'project-1' };
      }
      if (locator.kind === 'mission' && locator.missionId === 'mission-1') {
        return { teamId: 'team-1', projectId: 'project-1' };
      }
      if (locator.kind === 'goal' && locator.goalId === 'goal-1') {
        return { teamId: 'team-1', projectId: 'project-1' };
      }
      return undefined;
    }),
    resolveGraph: vi.fn(() => ({ teamId: 'team-1', projectId: 'project-1' })),
    resolveCurrentGraph: vi.fn(() => ({ teamId: 'team-1', projectId: 'project-1' })),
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

function request(headers: Record<string, string> = {}) {
  return { headers };
}

function document(projectId: string) {
  return {
    id: `document-${projectId}`,
    title: 'Document',
    teamId: 'team-1',
    projectId,
    workAreaId: 'work-area-1',
    dueDate: '2026-08-05',
    source: 'obsidian' as const,
    candidateCount: 0,
    candidateAnchorIds: [],
    active: false,
  };
}

function mission(projectId: string) {
  return {
    id: `mission-${projectId}`,
    title: 'Mission',
    teamId: 'team-1',
    projectId,
    status: 'pending' as const,
    source: 'doc' as const,
    goals: [],
  };
}
