import type { AuthSessionDto } from '@collab/app-admin/inbound';

export const DIRECT_DASHBOARD_ENABLED =
  import.meta.env.DEV && import.meta.env.VITE_DIRECT_DASHBOARD !== 'false';

export interface DirectDashboardWorkspaceScope {
  readonly userId: string;
  readonly teamId: string;
  readonly projectId: string;
}

export interface DirectDashboardStorageStatus {
  readonly configured: {
    readonly obsidian: boolean;
    readonly notion: boolean;
  };
}

export function shouldPromptForDirectStorageSetup(
  status: DirectDashboardStorageStatus | undefined,
  failed = false,
): boolean {
  if (failed) return true;
  return Boolean(status && !status.configured.obsidian && !status.configured.notion);
}

/**
 * Resolves a real storage-backed scope. No fallback IDs are synthesized: the
 * dashboard remains empty until the active adapter exposes a user, team, and
 * project through the normal session projection.
 */
export function firstAvailableWorkspaceScope(
  session: AuthSessionDto | undefined,
): DirectDashboardWorkspaceScope | undefined {
  if (!session?.authenticated) return undefined;
  const membership = session.memberships.find(candidate => candidate.projectIds.length > 0);
  const projectId = membership?.projectIds[0];
  if (!membership || !projectId) return undefined;
  return {
    userId: session.user.userId,
    teamId: membership.teamId,
    projectId,
  };
}
