import type { SecurityHttpRequest } from './http-types.js';

export class TrustedOriginConfigurationError extends Error {
  constructor() {
    super('Admin trusted-origin configuration is invalid');
    this.name = 'TrustedOriginConfigurationError';
  }
}

export function normalizeTrustedOrigins(origins: readonly string[]): readonly string[] {
  const normalized = new Set<string>();
  for (const candidate of origins) {
    let parsed: URL;
    try {
      parsed = new URL(candidate);
    } catch {
      throw new TrustedOriginConfigurationError();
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
      throw new TrustedOriginConfigurationError();
    }
    normalized.add(parsed.origin);
  }
  return [...normalized];
}

export function hasExactTrustedOrigin(
  request: SecurityHttpRequest,
  trustedOrigins: readonly string[],
): boolean {
  const header = request.headers.origin;
  if (!header || Array.isArray(header)) return false;

  let origin: string;
  try {
    origin = new URL(header).origin;
  } catch {
    return false;
  }
  if (origin !== header.replace(/\/$/, '')) return false;
  return trustedOrigins.includes(origin);
}
