import type { ServiceCapability } from '@collab/app-admin/inbound';
import type { BoardServiceIdentity } from '../../adapters/inbound/http/security/board-http-authority.js';
import { normalizeBoardTrustedOrigins } from '../../adapters/inbound/http/security/trusted-origin.js';

const SERVICE_CAPABILITIES = new Set<ServiceCapability>([
  'bootstrap:workspace-provision',
  'team:read',
  'team:write',
  'workspace:read',
  'workspace:write',
  'storage:diagnostics',
]);

export interface BoardSecurityRuntimeOptions {
  readonly trustedOrigins: readonly string[];
  readonly adminServiceUrl: string;
  readonly serviceIdentities: readonly BoardServiceIdentity[];
  readonly directDashboardStorageAccess: boolean;
}

export class BoardSecurityRuntimeConfigurationError extends Error {
  constructor() {
    super('Board security runtime configuration is invalid');
    this.name = 'BoardSecurityRuntimeConfigurationError';
  }
}

export function resolveBoardSecurityRuntimeOptions(
  environment: Readonly<Record<string, string | undefined>> = process.env,
): BoardSecurityRuntimeOptions {
  const production = environment['NODE_ENV'] === 'production';
  const directDashboardStorageAccess =
    environment['COLLAB_DIRECT_DASHBOARD_STORAGE_ACCESS'] === 'true';
  if (production && directDashboardStorageAccess) {
    throw new BoardSecurityRuntimeConfigurationError();
  }
  const configuredOrigins = commaSeparated(environment['COLLAB_TRUSTED_ORIGINS']);
  if (production && configuredOrigins.length === 0) {
    throw new BoardSecurityRuntimeConfigurationError();
  }
  const trustedOrigins = normalizeBoardTrustedOrigins(
    configuredOrigins.length > 0 ? configuredOrigins : ['http://localhost:5173'],
  );
  const adminServiceUrl = environment['TEAM_SERVICE_URL'] ?? 'http://localhost:3003';
  if (!safeOrigin(adminServiceUrl)) throw new BoardSecurityRuntimeConfigurationError();

  return {
    trustedOrigins,
    adminServiceUrl,
    serviceIdentities: parseServiceIdentities(environment['COLLAB_BOARD_SERVICE_IDENTITIES_JSON']),
    directDashboardStorageAccess,
  };
}

function parseServiceIdentities(value: string | undefined): readonly BoardServiceIdentity[] {
  if (value === undefined || value === '') return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw new BoardSecurityRuntimeConfigurationError();
  }
  if (!Array.isArray(parsed)) throw new BoardSecurityRuntimeConfigurationError();
  const identities: BoardServiceIdentity[] = [];
  const serviceIds = new Set<string>();
  const tokens = new Set<string>();
  for (const candidate of parsed) {
    if (!isRecord(candidate)) throw new BoardSecurityRuntimeConfigurationError();
    const serviceId = candidate['serviceId'];
    const token = candidate['token'];
    const capabilities = candidate['capabilities'];
    if (
      typeof serviceId !== 'string' ||
      !safeIdentifier(serviceId) ||
      serviceIds.has(serviceId) ||
      typeof token !== 'string' ||
      token.length < 32 ||
      token.length > 512 ||
      tokens.has(token) ||
      !Array.isArray(capabilities) ||
      capabilities.length === 0 ||
      capabilities.some(
        capability =>
          typeof capability !== 'string' ||
          !SERVICE_CAPABILITIES.has(capability as ServiceCapability),
      )
    ) {
      throw new BoardSecurityRuntimeConfigurationError();
    }
    serviceIds.add(serviceId);
    tokens.add(token);
    identities.push({
      serviceId,
      token,
      capabilities: [...new Set(capabilities as ServiceCapability[])],
    });
  }
  return identities;
}

function commaSeparated(value: string | undefined): string[] {
  return value
    ? value
        .split(',')
        .map(item => item.trim())
        .filter(Boolean)
    : [];
}

function safeOrigin(value: string): boolean {
  try {
    const parsed = new URL(value);
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      !parsed.username &&
      !parsed.password &&
      parsed.pathname === '/' &&
      !parsed.search &&
      !parsed.hash
    );
  } catch {
    return false;
  }
}

function safeIdentifier(value: string): boolean {
  return value.length <= 200 && /^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
