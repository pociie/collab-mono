import type { AuthSessionDto, RequestAuthority } from '@collab/app-admin/inbound';
import type { BrowserSessionAuthorityReader } from '../../../application/ports/outbound/browser-session-authority-reader.js';

export class AdminSessionAuthorityReader implements BrowserSessionAuthorityReader {
  private readonly baseUrl: string;
  private readonly request: typeof globalThis.fetch;

  constructor(options: { readonly baseUrl: string; readonly fetch?: typeof globalThis.fetch }) {
    this.baseUrl = options.baseUrl.replace(/\/$/, '');
    this.request = options.fetch ?? globalThis.fetch;
  }

  async read(
    sessionId: string,
  ): Promise<Extract<RequestAuthority, { readonly kind: 'browser' }> | undefined> {
    try {
      const response = await this.request(`${this.baseUrl}/auth/session`, {
        cache: 'no-store',
        headers: { cookie: `collab_session=${encodeURIComponent(sessionId)}` },
      });
      if (!response.ok) return undefined;
      const projection = parseSession(await response.json());
      if (!projection?.authenticated) return undefined;
      return {
        kind: 'browser',
        sessionId,
        principalId: projection.user.userId,
        memberships: projection.memberships,
        systemPermissions: projection.capabilities.system.filter(
          (permission): permission is 'storage:manage' => permission === 'storage:manage',
        ),
      };
    } catch {
      return undefined;
    }
  }
}

function parseSession(value: unknown): AuthSessionDto | undefined {
  if (!isRecord(value) || typeof value.authenticated !== 'boolean') return undefined;
  if (!value.authenticated) return { authenticated: false };
  if (!isRecord(value.user) || typeof value.user.userId !== 'string') return undefined;
  if (!Array.isArray(value.memberships) || !isRecord(value.capabilities)) return undefined;
  const memberships = value.memberships.flatMap(item => {
    if (
      !isRecord(item) ||
      typeof item.teamId !== 'string' ||
      (item.role !== 'owner' && item.role !== 'member' && item.role !== 'observer') ||
      !Array.isArray(item.projectIds) ||
      !item.projectIds.every(projectId => typeof projectId === 'string')
    ) {
      return [];
    }
    return [
      {
        teamId: item.teamId,
        role: item.role as 'owner' | 'member' | 'observer',
        projectIds: item.projectIds as string[],
      },
    ];
  });
  if (memberships.length !== value.memberships.length) return undefined;
  const system = Array.isArray(value.capabilities.system)
    ? value.capabilities.system.filter(
        (item): item is 'storage:manage' => item === 'storage:manage',
      )
    : [];
  return {
    authenticated: true,
    user: {
      userId: value.user.userId,
      displayName: typeof value.user.displayName === 'string' ? value.user.displayName : '',
      activeTeamIds: Array.isArray(value.user.activeTeamIds)
        ? value.user.activeTeamIds.filter((item): item is string => typeof item === 'string')
        : [],
    },
    memberships,
    capabilities: { system, teams: [] },
    expiresAt: typeof value.expiresAt === 'string' ? value.expiresAt : '',
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
