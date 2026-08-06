import type { ReportSessionAuthorityReader } from '../../../application/ports/outbound/report-session-authority-reader.js';
import type {
  ReportMembership,
  ReportSubject,
} from '../../../domain/report/report-authorization.js';

export class AdminSessionAuthorityReader implements ReportSessionAuthorityReader {
  private readonly adminOrigin: string;
  private readonly request: typeof globalThis.fetch;

  constructor(options: {
    readonly adminOrigin: string;
    readonly fetch?: typeof globalThis.fetch;
  }) {
    this.adminOrigin = options.adminOrigin;
    this.request = options.fetch ?? globalThis.fetch;
  }

  async read(opaqueSession: string): Promise<ReportSubject | undefined> {
    if (!boundedSecret(opaqueSession)) return undefined;
    try {
      const response = await this.request(`${this.adminOrigin}/auth/session`, {
        cache: 'no-store',
        headers: { cookie: `collab_session=${encodeURIComponent(opaqueSession)}` },
      });
      if (!response.ok) return undefined;
      return parseAuthenticatedSession(await response.json());
    } catch {
      return undefined;
    }
  }
}

function parseAuthenticatedSession(value: unknown): ReportSubject | undefined {
  if (!isRecord(value) || value['authenticated'] !== true) return undefined;
  const user = value['user'];
  const memberships = value['memberships'];
  if (!isRecord(user) || !safeIdentifier(user['userId']) || !Array.isArray(memberships)) {
    return undefined;
  }
  const parsedMemberships: ReportMembership[] = [];
  const teamIds = new Set<string>();
  for (const candidate of memberships) {
    if (
      !isRecord(candidate) ||
      !safeIdentifier(candidate['teamId']) ||
      (candidate['role'] !== 'owner' &&
        candidate['role'] !== 'member' &&
        candidate['role'] !== 'observer') ||
      teamIds.has(candidate['teamId'])
    ) {
      return undefined;
    }
    teamIds.add(candidate['teamId']);
    parsedMemberships.push({ teamId: candidate['teamId'], role: candidate['role'] });
  }
  return { principalId: user['userId'], memberships: parsedMemberships };
}

function boundedSecret(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length >= 32 &&
    value.length <= 512 &&
    !/[\s,]/.test(value)
  );
}

function safeIdentifier(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value.length <= 200 &&
    /^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(value)
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
