import type {
  AuthorizedMembership,
  RequestAuthority,
  ResourceAuthorizationDecision,
  ServiceCapability,
} from '@collab/app-admin/inbound';

export interface BoardResourceTarget {
  readonly teamId: string;
  readonly projectId?: string;
}

export type BoardAuthorizationAction = 'read' | 'write';

export function authorizeBoardResource(
  authority: RequestAuthority,
  target: BoardResourceTarget,
  action: BoardAuthorizationAction,
): ResourceAuthorizationDecision {
  if (
    !safeIdentifier(target.teamId) ||
    (target.projectId !== undefined && !safeIdentifier(target.projectId))
  ) {
    return denied('not-found');
  }
  if (authority.kind === 'public' || authority.kind === 'setup') {
    return denied('unauthenticated');
  }

  const requiredCapability: Extract<ServiceCapability, 'workspace:read' | 'workspace:write'> =
    action === 'read' ? 'workspace:read' : 'workspace:write';
  const subject =
    authority.kind === 'service'
      ? authority.audience === 'board' &&
        authority.capabilities.includes(requiredCapability) &&
        authority.onBehalfOf
        ? authority.onBehalfOf
        : undefined
      : authority;
  if (!subject) return denied('forbidden');

  const membership = subject.memberships.find(candidate => candidate.teamId === target.teamId);
  if (!membership) return denied('not-found');
  if (target.projectId !== undefined && !membership.projectIds.includes(target.projectId)) {
    return denied('not-found');
  }
  if (action === 'write' && membership.role === 'observer') {
    return denied('forbidden');
  }
  return {
    allowed: true,
    principalId: subject.principalId,
    membership,
  };
}

export function canReadBoardDiagnostics(authority: RequestAuthority): boolean {
  if (authority.kind === 'browser') {
    return authority.systemPermissions.includes('storage:manage');
  }
  return (
    authority.kind === 'service' &&
    authority.audience === 'board' &&
    authority.capabilities.includes('storage:diagnostics')
  );
}

export function canManageBoardStorage(authority: RequestAuthority): boolean {
  return authority.kind === 'browser' && authority.systemPermissions.includes('storage:manage');
}

export function verifiedSubject(
  authority: RequestAuthority,
):
  | { readonly principalId: string; readonly memberships: readonly AuthorizedMembership[] }
  | undefined {
  if (authority.kind === 'browser') return authority;
  if (authority.kind === 'service' && authority.audience === 'board') {
    return authority.onBehalfOf;
  }
  return undefined;
}

export function canUseBoardUserScopedRead(authority: RequestAuthority): boolean {
  if (authority.kind === 'browser') return true;
  return (
    authority.kind === 'service' &&
    authority.audience === 'board' &&
    authority.capabilities.includes('workspace:read') &&
    authority.onBehalfOf !== undefined
  );
}

function denied(
  reason: 'unauthenticated' | 'forbidden' | 'not-found',
): ResourceAuthorizationDecision {
  return { allowed: false, reason };
}

function safeIdentifier(value: string): boolean {
  if (value.length < 1 || value.length > 200) return false;
  return ![...value].some(character => {
    const code = character.charCodeAt(0);
    return code < 32 || code === 127;
  });
}
