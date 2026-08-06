import type { VerifiedSocketSubject } from '../../../security/socket-request-authority-context.js';

export const CHAT_SOCKET_SESSION_AUTHORITY = Symbol('CHAT_SOCKET_SESSION_AUTHORITY');

export type SocketSessionAuthorityResolution =
  | { readonly outcome: 'authenticated'; readonly subject: VerifiedSocketSubject }
  | { readonly outcome: 'unauthenticated' };

export interface SocketSessionAuthorityResolver {
  resolve(opaqueSession: string): Promise<SocketSessionAuthorityResolution>;
}

type FetchLike = (
  input: string | URL | globalThis.Request,
  init?: RequestInit,
) => Promise<Response>;

const SESSION_TIMEOUT_MS = 8_000;
const MAX_SESSION_RESPONSE_BYTES = 64 * 1024;
const MAX_MEMBERSHIPS = 256;
const MAX_PROJECTS_PER_MEMBERSHIP = 512;

export class AdminSessionAuthorityResolver implements SocketSessionAuthorityResolver {
  constructor(
    private readonly adminServiceUrl: string,
    private readonly fetcher: FetchLike = fetch,
    private readonly now: () => number = Date.now,
  ) {}

  async resolve(opaqueSession: string): Promise<SocketSessionAuthorityResolution> {
    if (!boundedCredential(opaqueSession)) return { outcome: 'unauthenticated' };

    try {
      const response = await this.fetcher(`${this.adminServiceUrl}/auth/session`, {
        cache: 'no-store',
        headers: {
          cookie: `collab_session=${encodeURIComponent(opaqueSession)}`,
        },
        signal: AbortSignal.timeout(SESSION_TIMEOUT_MS),
      });
      if (!response.ok) return { outcome: 'unauthenticated' };
      const contentLength = response.headers.get('content-length');
      if (contentLength !== null && Number(contentLength) > MAX_SESSION_RESPONSE_BYTES) {
        return { outcome: 'unauthenticated' };
      }
      const responseText = await response.text();
      if (Buffer.byteLength(responseText, 'utf8') > MAX_SESSION_RESPONSE_BYTES) {
        return { outcome: 'unauthenticated' };
      }
      const body = JSON.parse(responseText) as unknown;
      const subject = verifiedSubject(body, this.now());
      return subject ? { outcome: 'authenticated', subject } : { outcome: 'unauthenticated' };
    } catch {
      return { outcome: 'unauthenticated' };
    }
  }
}

export function readCollabSessionCookie(cookieHeader: string | undefined): string | undefined {
  if (typeof cookieHeader !== 'string') return undefined;
  let found: string | undefined;
  for (const segment of cookieHeader.split(';')) {
    const separator = segment.indexOf('=');
    if (separator < 0 || segment.slice(0, separator).trim() !== 'collab_session') continue;
    if (found !== undefined) return undefined;
    const encoded = segment.slice(separator + 1).trim();
    if (!encoded || encoded.length > 2048) return undefined;
    try {
      found = decodeURIComponent(encoded);
    } catch {
      return undefined;
    }
  }
  return found && boundedCredential(found) ? found : undefined;
}

function verifiedSubject(value: unknown, now: number): VerifiedSocketSubject | undefined {
  if (!isRecord(value) || value['authenticated'] !== true) return undefined;
  const user = value['user'];
  const memberships = value['memberships'];
  const expiresAt = value['expiresAt'];
  if (
    !isRecord(user) ||
    !safeIdentifier(user['userId']) ||
    !Array.isArray(memberships) ||
    memberships.length > MAX_MEMBERSHIPS ||
    typeof expiresAt !== 'string' ||
    !Number.isFinite(Date.parse(expiresAt)) ||
    Date.parse(expiresAt) <= now
  ) {
    return undefined;
  }

  const verifiedMemberships: VerifiedSocketSubject['memberships'][number][] = [];
  const teamIds = new Set<string>();
  for (const membership of memberships) {
    if (!isRecord(membership)) return undefined;
    const teamId = membership['teamId'];
    const role = membership['role'];
    const projectIds = membership['projectIds'];
    if (
      !safeIdentifier(teamId) ||
      teamIds.has(teamId) ||
      (role !== 'owner' && role !== 'member' && role !== 'observer') ||
      !Array.isArray(projectIds) ||
      projectIds.length > MAX_PROJECTS_PER_MEMBERSHIP ||
      projectIds.some(projectId => !safeIdentifier(projectId)) ||
      new Set(projectIds).size !== projectIds.length
    ) {
      return undefined;
    }
    teamIds.add(teamId);
    verifiedMemberships.push({ teamId, role, projectIds: [...projectIds] });
  }

  return {
    principalId: user['userId'],
    memberships: verifiedMemberships,
    expiresAt,
  };
}

function boundedCredential(value: string): boolean {
  return value.length >= 32 && value.length <= 512;
}

function safeIdentifier(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length >= 1 &&
    value.length <= 200 &&
    ![...value].some(character => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
