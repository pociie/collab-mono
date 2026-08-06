import { HttpException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { RequestAuthority } from '../../../application/security-control/request-authority.js';
import type { RequestAuthorityHttpResolver } from './security/request-authority-http-resolver.js';
import { SecurityHttpPolicy } from './security/security-http-policy.js';
import { TeamController } from './team.controller.js';

describe('TeamController authorization', () => {
  it('rejects public reads with the bounded unauthenticated error', async () => {
    const controller = createController({ kind: 'public' }).controller;
    const error = await rejection(controller.getDashboardSummary(request(), 'team-1'));
    expect(error.getStatus()).toBe(401);
    expect(error.getResponse()).toMatchObject({ code: 'auth.unauthenticated', retryable: false });
  });

  it('normalizes unauthorized navigation scope and filters other teams', async () => {
    const harness = createController(browser('member'));
    harness.queryBus.execute.mockResolvedValue({
      activeTeamId: 'team-1',
      teams: [team('team-1'), team('team-2')],
      members: [],
    });

    await expect(harness.controller.getNavigation(request(), 'team-2')).resolves.toMatchObject({
      activeTeamId: 'team-1',
      teams: [{ id: 'team-1' }],
    });
  });

  it('filters dashboard projects to the verified membership projection', async () => {
    const harness = createController(browser('observer'));
    harness.queryBus.execute.mockResolvedValue({
      teamId: 'team-1',
      members: [],
      projects: [project('project-1'), project('project-2')],
    });

    await expect(
      harness.controller.getDashboardSummary(request(), 'team-1'),
    ).resolves.toMatchObject({ projects: [{ id: 'project-1' }] });
  });

  it('returns the same non-enumerating error for malformed and out-of-scope teams', async () => {
    const controller = createController(browser('member')).controller;
    const malformed = await rejection(controller.getDashboardSummary(request(), ''));
    const outOfScope = await rejection(controller.getDashboardSummary(request(), 'team-2'));
    expect(malformed.getStatus()).toBe(404);
    expect(outOfScope.getStatus()).toBe(404);
    expect(malformed.getResponse()).toMatchObject({ code: 'resource.not-found' });
    expect(outOfScope.getResponse()).toMatchObject({ code: 'resource.not-found' });
  });

  it('allows observer reads but rejects shared mutations before command execution', async () => {
    const harness = createController(browser('observer'));
    const error = await rejection(
      harness.controller.updateAgentSettings(
        'team-1',
        {},
        request({ origin: 'http://localhost:5173' }),
      ),
    );
    expect(error.getStatus()).toBe(403);
    expect(error.getResponse()).toMatchObject({ code: 'auth.forbidden' });
    expect(harness.commandBus.execute).not.toHaveBeenCalled();
  });

  it('derives personal targets from authority and hides mismatched compatibility IDs', async () => {
    const harness = createController(browser('member'));
    const error = await rejection(
      harness.controller.getPersonalSettings(request(), 'another-user'),
    );
    expect(error.getStatus()).toBe(404);
    expect(error.getResponse()).toMatchObject({ code: 'resource.not-found' });
    expect(harness.queryBus.execute).not.toHaveBeenCalled();
  });

  it('requires both an exact service capability and verified OBO subject', async () => {
    const service: RequestAuthority = {
      kind: 'service',
      serviceId: 'workspace-rsc',
      audience: 'admin',
      capabilities: ['team:read'],
    };
    const error = await rejection(
      createController(service).controller.getDashboardSummary(request(), 'team-1'),
    );
    expect(error.getStatus()).toBe(403);
    expect(error.getResponse()).toMatchObject({ code: 'auth.forbidden' });
  });
});

function createController(authority: RequestAuthority) {
  const commandBus = { execute: vi.fn() };
  const queryBus = { execute: vi.fn() };
  const authorities = {
    async resolve() {
      return { outcome: 'available', authority } as const;
    },
  } as unknown as RequestAuthorityHttpResolver;
  return {
    commandBus,
    queryBus,
    controller: new TeamController(
      commandBus as never,
      queryBus as never,
      authorities,
      new SecurityHttpPolicy({
        authMode: 'session',
        trustedOrigins: ['http://localhost:5173'],
        secureCookies: false,
      }),
    ),
  };
}

function browser(role: 'owner' | 'member' | 'observer'): RequestAuthority {
  return {
    kind: 'browser',
    sessionId: 'session-1',
    principalId: 'user-1',
    memberships: [{ teamId: 'team-1', role, projectIds: ['project-1'] }],
    systemPermissions: [],
  };
}

function request(headers: Record<string, string> = {}) {
  return { headers };
}

function team(id: string) {
  return { id, name: id, short: id, accent: '', language: 'en', role: 'member' };
}

function project(id: string) {
  return {
    id,
    name: id,
    status: 'active',
    repositoryCount: 0,
    activeAgentCount: 0,
    activeWorkAreaCount: 0,
  };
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
