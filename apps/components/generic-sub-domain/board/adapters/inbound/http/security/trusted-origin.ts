import type { BoardSecurityHttpRequest } from './board-http-authority.js';

export class BoardTrustedOriginConfigurationError extends Error {
  constructor() {
    super('Board trusted-origin configuration is invalid');
    this.name = 'BoardTrustedOriginConfigurationError';
  }
}

export class BoardTrustedOriginPolicy {
  readonly trustedOrigins: readonly string[];
  readonly directDashboardStorageAccess: boolean;

  constructor(origins: readonly string[], directDashboardStorageAccess = false) {
    this.trustedOrigins = normalizeBoardTrustedOrigins(origins);
    this.directDashboardStorageAccess = directDashboardStorageAccess;
  }
}

export function normalizeBoardTrustedOrigins(origins: readonly string[]): readonly string[] {
  const normalized = new Set<string>();
  for (const candidate of origins) {
    let parsed: URL;
    try {
      parsed = new URL(candidate);
    } catch {
      throw new BoardTrustedOriginConfigurationError();
    }
    if (
      (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') ||
      parsed.username ||
      parsed.password ||
      parsed.pathname !== '/' ||
      parsed.search ||
      parsed.hash ||
      candidate.includes('*')
    ) {
      throw new BoardTrustedOriginConfigurationError();
    }
    normalized.add(parsed.origin);
  }
  return [...normalized];
}

export function hasExactBoardTrustedOrigin(
  request: BoardSecurityHttpRequest,
  trustedOrigins: readonly string[],
): boolean {
  const header = request.headers.origin;
  if (typeof header !== 'string') return false;
  let origin: string;
  try {
    origin = new URL(header).origin;
  } catch {
    return false;
  }
  if (origin !== header.replace(/\/$/, '')) return false;
  return trustedOrigins.includes(origin);
}
