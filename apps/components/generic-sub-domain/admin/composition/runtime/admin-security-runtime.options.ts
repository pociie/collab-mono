import { resolve } from 'node:path';
import { defaultAdminControlDatabasePath } from '../../adapters/outbound/control-store/sqlite-control-database.js';
import type { AdminAuthMode } from '../../adapters/inbound/http/security/security-http-policy.js';
import type { AdminServiceIdentity } from '../../adapters/inbound/http/security/request-authority-http-resolver.js';
import type { ServiceCapability } from '../../application/security-control/request-authority.js';

const DEFAULT_SETUP_SESSION_TTL_MS = 15 * 60 * 1000;
const DEFAULT_NORMAL_SESSION_TTL_MS = 12 * 60 * 60 * 1000;

export interface AdminSecretStoreRuntimeOptions {
  readonly activeKeyVersion: number;
  readonly readableKeyVersions: readonly number[];
  readonly environment: Readonly<Record<string, string | undefined>>;
}

export interface AdminInvitationSecurityRuntimeOptions {
  readonly keyId: string;
  readonly pepper: Uint8Array;
}

export interface AdminSecurityRuntimeOptions {
  readonly databasePath: string;
  readonly authMode: AdminAuthMode;
  readonly trustedOrigins: readonly string[];
  readonly secureCookies: boolean;
  /**
   * Allows the local direct-dashboard UI to configure storage before a
   * storage-backed principal exists. This is deliberately unavailable in
   * production and storage mutations still require an exact trusted Origin.
   */
  readonly directDashboardStorageAccess?: boolean;
  readonly setupSessionTtlMs: number;
  readonly normalSessionTtlMs: number;
  readonly bootstrapToken?: string;
  readonly workspaceServiceUrl?: string;
  readonly internalServiceToken?: string;
  readonly serviceIdentities?: readonly AdminServiceIdentity[];
  readonly secretStore?: AdminSecretStoreRuntimeOptions;
  readonly invitationSecurity?: AdminInvitationSecurityRuntimeOptions;
  readonly now?: () => Date;
}

export class AdminSecurityRuntimeConfigurationError extends Error {
  constructor() {
    super('Admin security runtime configuration is invalid');
    this.name = 'AdminSecurityRuntimeConfigurationError';
  }
}

export function resolveAdminSecurityRuntimeOptions(
  environment: Readonly<Record<string, string | undefined>> = process.env,
): AdminSecurityRuntimeOptions {
  const environmentName = environment['NODE_ENV'] ?? 'development';
  const production = environmentName === 'production';
  const directDashboardStorageAccess =
    environment['COLLAB_DIRECT_DASHBOARD_STORAGE_ACCESS'] === 'true';
  if (production && directDashboardStorageAccess) {
    throw new AdminSecurityRuntimeConfigurationError();
  }
  const authMode = resolveAdminAuthMode(environment['COLLAB_AUTH_MODE']);
  if (
    authMode === 'dev-picker' &&
    (production || environment['COLLAB_DEV_PICKER_ENABLED'] !== 'true')
  ) {
    throw new AdminSecurityRuntimeConfigurationError();
  }

  const configuredOrigins = commaSeparated(environment['COLLAB_TRUSTED_ORIGINS']);
  if (production && configuredOrigins.length === 0) {
    throw new AdminSecurityRuntimeConfigurationError();
  }
  const trustedOrigins =
    configuredOrigins.length > 0 ? configuredOrigins : ['http://localhost:5173'];

  const workspaceRoot = resolve(environment['COLLAB_ROOT'] ?? process.cwd());
  const databasePath =
    environment['COLLAB_ADMIN_CONTROL_DATABASE_PATH'] ??
    defaultAdminControlDatabasePath(workspaceRoot);
  const bootstrapToken = optionalBoundedSecret(environment['COLLAB_BOOTSTRAP_TOKEN']);
  const workspaceServiceUrl = environment['WORKSPACE_SERVICE_URL'] ?? 'http://localhost:3002';
  if (!safeServiceOrigin(workspaceServiceUrl)) {
    throw new AdminSecurityRuntimeConfigurationError();
  }
  const internalServiceToken = optionalInternalServiceToken(
    environment['COLLAB_INTERNAL_SERVICE_TOKEN'],
  );
  const serviceIdentities = parseServiceIdentities(
    environment['COLLAB_ADMIN_SERVICE_IDENTITIES_JSON'],
  );
  const invitationSecurity = invitationSecurityOptions(environment);
  if (production && authMode === 'session' && !invitationSecurity) {
    throw new AdminSecurityRuntimeConfigurationError();
  }
  const activeKeyVersion = positiveInteger(
    environment['COLLAB_CONTROL_SECRET_ACTIVE_KEY_VERSION'],
    1,
  );
  const activeKey = environment[`COLLAB_CONTROL_SECRET_KEY_V${activeKeyVersion}`];
  const secretStoreRequested =
    environment['COLLAB_CONTROL_SECRET_STORE'] === 'enabled' || activeKey !== undefined;
  if (
    environment['COLLAB_CONTROL_SECRET_STORE'] !== undefined &&
    environment['COLLAB_CONTROL_SECRET_STORE'] !== 'enabled' &&
    environment['COLLAB_CONTROL_SECRET_STORE'] !== 'disabled'
  ) {
    throw new AdminSecurityRuntimeConfigurationError();
  }
  if (environment['COLLAB_CONTROL_SECRET_STORE'] === 'disabled' && activeKey !== undefined) {
    throw new AdminSecurityRuntimeConfigurationError();
  }

  return {
    databasePath,
    authMode,
    trustedOrigins,
    secureCookies: production || environment['COLLAB_SECURE_COOKIES'] === 'true',
    directDashboardStorageAccess,
    setupSessionTtlMs: positiveInteger(
      environment['COLLAB_SETUP_SESSION_TTL_MS'],
      DEFAULT_SETUP_SESSION_TTL_MS,
    ),
    normalSessionTtlMs: positiveInteger(
      environment['COLLAB_NORMAL_SESSION_TTL_MS'],
      DEFAULT_NORMAL_SESSION_TTL_MS,
    ),
    ...(bootstrapToken ? { bootstrapToken } : {}),
    workspaceServiceUrl,
    serviceIdentities,
    ...(internalServiceToken ? { internalServiceToken } : {}),
    ...(invitationSecurity ? { invitationSecurity } : {}),
    ...(secretStoreRequested
      ? {
          secretStore: {
            activeKeyVersion,
            readableKeyVersions: commaSeparated(
              environment['COLLAB_CONTROL_SECRET_READABLE_KEY_VERSIONS'],
            ).map(value => positiveInteger(value)),
            environment,
          },
        }
      : {}),
  };
}

const SERVICE_CAPABILITIES = new Set<ServiceCapability>([
  'bootstrap:workspace-provision',
  'team:read',
  'team:write',
  'workspace:read',
  'workspace:write',
  'storage:diagnostics',
]);

function parseServiceIdentities(value: string | undefined): readonly AdminServiceIdentity[] {
  if (value === undefined || value === '') return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw new AdminSecurityRuntimeConfigurationError();
  }
  if (!Array.isArray(parsed)) throw new AdminSecurityRuntimeConfigurationError();

  const identities: AdminServiceIdentity[] = [];
  const serviceIds = new Set<string>();
  const tokens = new Set<string>();
  for (const candidate of parsed) {
    if (!isRecord(candidate)) throw new AdminSecurityRuntimeConfigurationError();
    const serviceId = candidate['serviceId'];
    const token = candidate['token'];
    const capabilities = candidate['capabilities'];
    if (
      typeof serviceId !== 'string' ||
      !safeBoundedIdentifier(serviceId) ||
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
      throw new AdminSecurityRuntimeConfigurationError();
    }
    serviceIds.add(serviceId);
    tokens.add(token);
    identities.push({
      serviceId,
      audience: 'admin',
      token,
      capabilities: [...new Set(capabilities as ServiceCapability[])],
    });
  }
  return identities;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function invitationSecurityOptions(
  environment: Readonly<Record<string, string | undefined>>,
): AdminInvitationSecurityRuntimeOptions | undefined {
  const keyId = environment['COLLAB_INVITATION_HMAC_KEY_ID'];
  const encodedPepper = environment['COLLAB_INVITATION_HMAC_KEY'];
  if (encodedPepper === undefined || encodedPepper === '') {
    if (keyId === undefined || keyId === '' || safeBoundedIdentifier(keyId)) {
      return undefined;
    }
    throw new AdminSecurityRuntimeConfigurationError();
  }
  if (!keyId || !safeBoundedIdentifier(keyId) || !encodedPepper) {
    throw new AdminSecurityRuntimeConfigurationError();
  }

  let pepper: Uint8Array;
  try {
    const decoded = Buffer.from(encodedPepper, 'base64');
    if (decoded.byteLength !== 32 || decoded.toString('base64') !== encodedPepper) {
      throw new Error('invalid invitation HMAC key');
    }
    pepper = new Uint8Array(decoded);
  } catch {
    throw new AdminSecurityRuntimeConfigurationError();
  }
  return { keyId, pepper };
}

export function resolveAdminAuthMode(value: string | undefined): AdminAuthMode {
  if (value === undefined || value === 'session') return 'session';
  if (value === 'dev-picker') return 'dev-picker';
  throw new AdminSecurityRuntimeConfigurationError();
}

function commaSeparated(value: string | undefined): string[] {
  if (!value) return [];
  return value
    .split(',')
    .map(item => item.trim())
    .filter(Boolean);
}

function optionalBoundedSecret(value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  const normalized = value.trim();
  if (!normalized || normalized.length > 512) {
    throw new AdminSecurityRuntimeConfigurationError();
  }
  return normalized;
}

function optionalInternalServiceToken(value: string | undefined): string | undefined {
  if (value === undefined || value === '') return undefined;
  if (value.length < 32 || value.length > 512) {
    throw new AdminSecurityRuntimeConfigurationError();
  }
  return value;
}

function safeBoundedIdentifier(value: string): boolean {
  return value.length >= 1 && value.length <= 200 && /^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(value);
}

function safeServiceOrigin(value: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return false;
  }
  return (
    (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
    !parsed.username &&
    !parsed.password &&
    parsed.pathname === '/' &&
    !parsed.search &&
    !parsed.hash
  );
}

function positiveInteger(value: string | undefined, fallback?: number): number {
  if (value === undefined && fallback !== undefined) return fallback;
  if (!value || !/^[1-9][0-9]*$/.test(value)) {
    throw new AdminSecurityRuntimeConfigurationError();
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed)) throw new AdminSecurityRuntimeConfigurationError();
  return parsed;
}
