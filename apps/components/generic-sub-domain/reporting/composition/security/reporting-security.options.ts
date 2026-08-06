export type ReportingServiceCapability = 'report:read' | 'report:write';

export interface ReportingServiceIdentity {
  readonly serviceId: string;
  readonly token: string;
  readonly capabilities: readonly ReportingServiceCapability[];
}

export interface ReportingSecurityOptions {
  readonly trustedOrigins: readonly string[];
  readonly adminOrigin: string;
  readonly serviceIdentities: readonly ReportingServiceIdentity[];
}

export class ReportingSecurityConfigurationError extends Error {
  constructor() {
    super('Reporting security configuration is invalid');
    this.name = 'ReportingSecurityConfigurationError';
  }
}

export function resolveReportingSecurityOptions(
  environment: Readonly<Record<string, string | undefined>> = process.env,
): ReportingSecurityOptions {
  const trustedOrigins = parseOrigins(environment['COLLAB_TRUSTED_ORIGINS']);
  const adminOrigin = environment['TEAM_SERVICE_URL'];
  if (!adminOrigin || !safeOrigin(adminOrigin)) throw new ReportingSecurityConfigurationError();
  return {
    trustedOrigins,
    adminOrigin: normalizeOrigin(adminOrigin),
    serviceIdentities: parseServiceIdentities(
      environment['COLLAB_REPORTING_SERVICE_IDENTITIES_JSON'],
    ),
  };
}

function parseOrigins(value: string | undefined): readonly string[] {
  if (!value) throw new ReportingSecurityConfigurationError();
  const candidates = value.split(',').map(candidate => candidate.trim()).filter(Boolean);
  if (
    candidates.length === 0 ||
    candidates.length > 32 ||
    candidates.some(origin => !safeOrigin(origin))
  ) {
    throw new ReportingSecurityConfigurationError();
  }
  const origins = candidates.map(normalizeOrigin);
  if (new Set(origins).size !== origins.length) throw new ReportingSecurityConfigurationError();
  return origins;
}

function parseServiceIdentities(value: string | undefined): readonly ReportingServiceIdentity[] {
  if (!value || value.length > 64_000) throw new ReportingSecurityConfigurationError();
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw new ReportingSecurityConfigurationError();
  }
  if (!Array.isArray(parsed) || parsed.length === 0 || parsed.length > 32) {
    throw new ReportingSecurityConfigurationError();
  }
  const identities: ReportingServiceIdentity[] = [];
  const ids = new Set<string>();
  const tokens = new Set<string>();
  for (const candidate of parsed) {
    if (!isRecord(candidate)) throw new ReportingSecurityConfigurationError();
    const serviceId = candidate['serviceId'];
    const token = candidate['token'];
    const capabilities = candidate['capabilities'];
    if (
      !safeIdentifier(serviceId) ||
      ids.has(serviceId) ||
      !boundedSecret(token) ||
      tokens.has(token) ||
      !Array.isArray(capabilities) ||
      capabilities.length === 0 ||
      capabilities.length > 2 ||
      capabilities.some(capability => capability !== 'report:read' && capability !== 'report:write')
    ) {
      throw new ReportingSecurityConfigurationError();
    }
    const uniqueCapabilities = [...new Set(capabilities)] as ReportingServiceCapability[];
    if (uniqueCapabilities.length !== capabilities.length) {
      throw new ReportingSecurityConfigurationError();
    }
    ids.add(serviceId);
    tokens.add(token);
    identities.push({ serviceId, token, capabilities: uniqueCapabilities });
  }
  return identities;
}

function safeOrigin(value: string): boolean {
  try {
    const parsed = new URL(value);
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      !parsed.username &&
      !parsed.password &&
      !/[\x2a\x3f\x5b\x5d\x7b\x7d]/.test(parsed.hostname) &&
      parsed.pathname === '/' &&
      !parsed.search &&
      !parsed.hash &&
      parsed.origin === value.replace(/\/$/, '')
    );
  } catch {
    return false;
  }
}

function normalizeOrigin(value: string): string {
  return new URL(value).origin;
}

function safeIdentifier(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value.length <= 200 &&
    /^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(value)
  );
}

function boundedSecret(value: unknown): value is string {
  return typeof value === 'string' && value.length >= 32 && value.length <= 512 && !/[\s,]/.test(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
