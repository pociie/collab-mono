import { HttpStatus } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import {
  authorizeTeamScope,
  canManageStorage,
  type RequestAuthority,
} from '../../../apps/components/generic-sub-domain/admin/application/security-control/request-authority.js';
import { safeHttpException } from '../../../apps/components/generic-sub-domain/admin/adapters/inbound/http/security/safe-http-error.js';
import {
  authorizeBoardResource,
  canManageBoardStorage,
  canReadBoardDiagnostics,
} from '../../../apps/components/generic-sub-domain/board/application/security-control/board-authorization.js';
import { safeBoardError } from '../../../apps/components/generic-sub-domain/board/adapters/inbound/http/security/safe-http-error.js';
import { authorizeReportResource } from '../../../apps/components/generic-sub-domain/reporting/domain/report/report-authorization.js';
import { safeReportHttpError } from '../../../apps/components/generic-sub-domain/reporting/adapters/inbound/http/report-http-security.js';

describe('Phase 7 cross-module authorization matrix', () => {
  it('[P0] keeps anonymous and cross-Team reads non-enumerating', () => {
    expect(authorizeTeamScope({ kind: 'public' }, 'team-1', 'read', 'team:read')).toEqual({
      allowed: false,
      reason: 'unauthenticated',
    });

    const outside = browser('member', { teamId: 'other-team' });
    expect(authorizeTeamScope(outside, 'team-1', 'read', 'team:read')).toEqual({
      allowed: false,
      reason: 'not-found',
    });
    expect(authorizeTeamScope(outside, '', 'read', 'team:read')).toEqual({
      allowed: false,
      reason: 'not-found',
    });
  });

  it('[P0] allows observer reads but denies observer mutations in Admin and Board', () => {
    const observer = browser('observer');

    expect(authorizeTeamScope(observer, 'team-1', 'read', 'team:read')).toMatchObject({
      allowed: true,
      principalId: 'principal-1',
    });
    expect(authorizeTeamScope(observer, 'team-1', 'write', 'team:write')).toEqual({
      allowed: false,
      reason: 'forbidden',
    });
    expect(authorizeBoardResource(observer, target(), 'read')).toMatchObject({ allowed: true });
    expect(authorizeBoardResource(observer, target(), 'write')).toEqual({
      allowed: false,
      reason: 'forbidden',
    });
  });

  it('[P0] separates Team ownership from storage administration', () => {
    const owner = browser('owner');
    const storageAdministrator = browser('member', { systemPermissions: ['storage:manage'] });

    expect(authorizeTeamScope(owner, 'team-1', 'owner', 'team:write')).toMatchObject({
      allowed: true,
    });
    expect(canManageStorage(owner)).toBe(false);
    expect(canManageBoardStorage(owner)).toBe(false);
    expect(canManageStorage(storageAdministrator)).toBe(true);
    expect(canManageBoardStorage(storageAdministrator)).toBe(true);
    expect(canReadBoardDiagnostics(storageAdministrator)).toBe(true);
  });

  it('[P0] requires exact service capability, audience, and verified OBO scope', () => {
    const serviceWithoutObo = service(['workspace:read']);
    const wrongAudience = service(['workspace:read'], { audience: 'admin', onBehalfOf: subject() });
    const wrongCapability = service(['team:read'], { onBehalfOf: subject() });
    const allowed = service(['workspace:read'], { onBehalfOf: subject() });

    expect(authorizeBoardResource(serviceWithoutObo, target(), 'read')).toEqual({
      allowed: false,
      reason: 'forbidden',
    });
    expect(authorizeBoardResource(wrongAudience, target(), 'read')).toEqual({
      allowed: false,
      reason: 'forbidden',
    });
    expect(authorizeBoardResource(wrongCapability, target(), 'read')).toEqual({
      allowed: false,
      reason: 'forbidden',
    });
    expect(authorizeBoardResource(allowed, target(), 'read')).toMatchObject({
      allowed: true,
      principalId: 'principal-1',
    });
    expect(
      authorizeBoardResource(allowed, { teamId: 'team-1', projectId: 'other-project' }, 'read'),
    ).toEqual({
      allowed: false,
      reason: 'not-found',
    });
  });

  it('[P0] applies the same team and observer boundary to Reporting resources', () => {
    const subject = {
      principalId: 'principal-1',
      memberships: [{ teamId: 'team-1', role: 'observer' as const }],
    };

    expect(authorizeReportResource(subject, 'team-1', 'read')).toMatchObject({
      allowed: true,
      principalId: 'principal-1',
    });
    expect(authorizeReportResource(subject, 'team-1', 'write')).toEqual({
      allowed: false,
      reason: 'forbidden',
    });
    expect(authorizeReportResource(subject, 'other-team', 'read')).toEqual({
      allowed: false,
      reason: 'not-found',
    });
  });

  it('[P1] preserves the same bounded safe-error shape across Admin and Board', () => {
    const admin = safeHttpException(HttpStatus.FORBIDDEN, 'auth.forbidden').getResponse();
    const board = safeBoardError('auth.forbidden');
    const reporting = safeReportHttpError('auth.forbidden');

    for (const error of [admin, board, reporting]) {
      expect(Object.keys(error as Record<string, unknown>).sort()).toEqual([
        'code',
        'correlationId',
        'retryable',
      ]);
      expect(error).toMatchObject({ code: 'auth.forbidden', retryable: false });
      expect((error as { correlationId: string }).correlationId).toMatch(
        /^(admin|board|reporting)_/,
      );
    }
  });
});

function target() {
  return { teamId: 'team-1', projectId: 'project-1' };
}

function subject() {
  return {
    principalId: 'principal-1',
    memberships: [{ teamId: 'team-1', role: 'member' as const, projectIds: ['project-1'] }],
  };
}

function browser(
  role: 'owner' | 'member' | 'observer',
  overrides: {
    teamId?: string;
    systemPermissions?: readonly 'storage:manage'[];
  } = {},
): Extract<RequestAuthority, { readonly kind: 'browser' }> {
  return {
    kind: 'browser',
    sessionId: 'session-1',
    principalId: 'principal-1',
    memberships: [
      {
        teamId: overrides.teamId ?? 'team-1',
        role,
        projectIds: ['project-1'],
      },
    ],
    systemPermissions: overrides.systemPermissions ?? [],
  };
}

function service(
  capabilities: Extract<RequestAuthority, { readonly kind: 'service' }>['capabilities'],
  overrides: Partial<Extract<RequestAuthority, { readonly kind: 'service' }>> = {},
): Extract<RequestAuthority, { readonly kind: 'service' }> {
  return {
    kind: 'service',
    serviceId: 'workspace-rsc',
    audience: 'board',
    capabilities,
    ...overrides,
  };
}
