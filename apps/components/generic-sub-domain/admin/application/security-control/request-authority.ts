export type AuthorizedTeamRole = 'owner' | 'member' | 'observer';

export interface AuthorizedMembership {
  readonly teamId: string;
  readonly role: AuthorizedTeamRole;
  readonly projectIds: readonly string[];
}

export interface VerifiedSubjectContext {
  readonly principalId: string;
  readonly memberships: readonly AuthorizedMembership[];
}

export type ServiceCapability =
  | 'bootstrap:workspace-provision'
  | 'team:read'
  | 'team:write'
  | 'workspace:read'
  | 'workspace:write'
  | 'storage:diagnostics';

export type RequestAuthority =
  | { readonly kind: 'public' }
  | { readonly kind: 'setup'; readonly setupSessionId: string }
  | {
      readonly kind: 'browser';
      readonly sessionId: string;
      readonly principalId: string;
      readonly memberships: readonly AuthorizedMembership[];
      readonly systemPermissions: readonly 'storage:manage'[];
    }
  | {
      readonly kind: 'service';
      readonly serviceId: string;
      readonly audience: 'admin' | 'board';
      readonly capabilities: readonly ServiceCapability[];
      readonly onBehalfOf?: VerifiedSubjectContext;
    };

export type TeamAuthorizationAction = 'read' | 'write' | 'owner';

export type ResourceAuthorizationDecision =
  | {
      readonly allowed: true;
      readonly principalId: string;
      readonly membership: AuthorizedMembership;
    }
  | {
      readonly allowed: false;
      readonly reason: 'unauthenticated' | 'forbidden' | 'not-found';
    };

/**
 * Pure common decision contract. Resource existence is deliberately not an
 * input: an authenticated actor outside the requested team receives the same
 * not-found decision whether the team exists or not.
 */
export function authorizeTeamScope(
  authority: RequestAuthority,
  teamId: string,
  action: TeamAuthorizationAction,
  serviceCapability: Extract<ServiceCapability, 'team:read' | 'team:write'>,
): ResourceAuthorizationDecision {
  if (!safeIdentifier(teamId)) return { allowed: false, reason: 'not-found' };
  if (authority.kind === 'public' || authority.kind === 'setup') {
    return { allowed: false, reason: 'unauthenticated' };
  }

  if (authority.kind === 'service') {
    if (!authority.capabilities.includes(serviceCapability) || !authority.onBehalfOf) {
      return { allowed: false, reason: 'forbidden' };
    }
    return decideMembership(
      authority.onBehalfOf.principalId,
      authority.onBehalfOf.memberships,
      teamId,
      action,
    );
  }
  return decideMembership(authority.principalId, authority.memberships, teamId, action);
}

export function canManageStorage(authority: RequestAuthority): boolean {
  return authority.kind === 'browser' && authority.systemPermissions.includes('storage:manage');
}

function decideMembership(
  principalId: string,
  memberships: readonly AuthorizedMembership[],
  teamId: string,
  action: TeamAuthorizationAction,
): ResourceAuthorizationDecision {
  const membership = memberships.find(candidate => candidate.teamId === teamId);
  if (!membership) return { allowed: false, reason: 'not-found' };
  if (
    (action === 'write' && membership.role === 'observer') ||
    (action === 'owner' && membership.role !== 'owner')
  ) {
    return { allowed: false, reason: 'forbidden' };
  }
  return { allowed: true, principalId, membership };
}

function safeIdentifier(value: string): boolean {
  return value.length >= 1 && value.length <= 200 && !hasControlCharacter(value);
}

function hasControlCharacter(value: string): boolean {
  return [...value].some(character => {
    const code = character.charCodeAt(0);
    return code < 32 || code === 127;
  });
}
