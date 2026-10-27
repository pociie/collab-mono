import type { AuthSessionDto } from '@collab/app-admin/inbound';

export type AuthenticatedSession = Extract<AuthSessionDto, { readonly authenticated: true }>;

export interface TeamSessionAuthority {
  readonly authenticated: boolean;
  readonly teamId?: string;
  readonly role?: 'owner' | 'member' | 'observer';
  readonly canRead: boolean;
  readonly canWrite: boolean;
  readonly canManageMembers: boolean;
  readonly canManageInvitations: boolean;
  readonly canManageStorage: boolean;
  readonly denial: 'unauthenticated' | 'not-found' | 'forbidden' | null;
}

export function projectTeamSessionAuthority(
  session: AuthSessionDto | undefined,
  teamId: string | undefined,
): TeamSessionAuthority {
  const authenticated = session?.authenticated === true;
  const canManageStorage = Boolean(
    authenticated && session.capabilities.system.includes('storage:manage'),
  );

  if (!authenticated) {
    return {
      authenticated: false,
      teamId,
      canRead: false,
      canWrite: false,
      canManageMembers: false,
      canManageInvitations: false,
      canManageStorage: false,
      denial: 'unauthenticated',
    };
  }

  if (!teamId) {
    return {
      authenticated: true,
      canRead: false,
      canWrite: false,
      canManageMembers: false,
      canManageInvitations: false,
      canManageStorage,
      denial: 'not-found',
    };
  }

  const membership = session.memberships.find(candidate => candidate.teamId === teamId);
  if (!membership) {
    return {
      authenticated: true,
      teamId,
      canRead: false,
      canWrite: false,
      canManageMembers: false,
      canManageInvitations: false,
      canManageStorage,
      denial: 'not-found',
    };
  }

  const teamCapabilities = session.capabilities.teams.find(
    candidate => candidate.teamId === teamId,
  );
  const canWrite = membership.role !== 'observer';
  const canManageMembers =
    membership.role === 'owner' &&
    Boolean(teamCapabilities?.values.includes('team:members:manage'));
  const canManageInvitations =
    membership.role === 'owner' &&
    Boolean(teamCapabilities?.values.includes('team:invitations:manage'));

  return {
    authenticated: true,
    teamId,
    role: membership.role,
    canRead: true,
    canWrite,
    canManageMembers,
    canManageInvitations,
    canManageStorage,
    denial: null,
  };
}

export function hasStorageManagementCapability(session: AuthSessionDto | undefined): boolean {
  return Boolean(session?.authenticated && session.capabilities.system.includes('storage:manage'));
}

export function hasRuntimeStorageManagementAccess(
  session: AuthSessionDto | undefined,
  directDashboardEnabled: boolean,
): boolean {
  return directDashboardEnabled || hasStorageManagementCapability(session);
}
