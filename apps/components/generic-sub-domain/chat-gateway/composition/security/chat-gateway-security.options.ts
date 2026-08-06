import type {
  ChatGatewayServiceAudience,
  ChatGatewayServiceAuthority,
} from '../../adapters/outbound/security/protected-service-request.js';
import type { ChatGatewaySecurityOptions } from '../../adapters/security/chat-gateway-security-contract.js';
import { ChatGatewaySecurityConfigurationError } from '../../adapters/security/chat-gateway-security-contract.js';
import { resolveChatGatewayTrustedOrigins } from '../../adapters/security/exact-origin-policy.js';

export type {
  ChatGatewayServiceAudience,
  ChatGatewayServiceAuthority,
} from '../../adapters/outbound/security/protected-service-request.js';
export {
  CHAT_GATEWAY_SECURITY_OPTIONS,
  ChatGatewaySecurityConfigurationError,
  type ChatGatewaySecurityOptions,
} from '../../adapters/security/chat-gateway-security-contract.js';
export {
  createExactCorsOrigin,
  isTrustedSocketOrigin,
  resolveChatGatewayTrustedOrigins,
} from '../../adapters/security/exact-origin-policy.js';

const REQUIRED_CAPABILITY = {
  admin: 'team:read',
  board: 'workspace:read',
} as const;

export function resolveChatGatewaySecurityOptions(
  environment: Readonly<Record<string, string | undefined>> = process.env,
): ChatGatewaySecurityOptions {
  const trustedOrigins = resolveChatGatewayTrustedOrigins(environment);
  return {
    trustedOrigins,
    adminServiceUrl: serviceOrigin(environment['TEAM_SERVICE_URL'] ?? 'http://localhost:3003'),
    boardServiceUrl: serviceOrigin(environment['WORKSPACE_SERVICE_URL'] ?? 'http://localhost:3002'),
    serviceAuthorities: parseServiceAuthorities(environment['COLLAB_CHAT_SERVICE_IDENTITIES_JSON']),
  };
}

function parseServiceAuthorities(
  value: string | undefined,
): Readonly<Record<ChatGatewayServiceAudience, ChatGatewayServiceAuthority>> {
  if (!value) throw new ChatGatewaySecurityConfigurationError();

  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw new ChatGatewaySecurityConfigurationError();
  }
  if (!Array.isArray(parsed) || parsed.length !== 2) {
    throw new ChatGatewaySecurityConfigurationError();
  }

  const identities = new Map<ChatGatewayServiceAudience, ChatGatewayServiceAuthority>();
  const serviceIds = new Set<string>();
  const tokens = new Set<string>();
  for (const candidate of parsed) {
    if (!isRecord(candidate)) throw new ChatGatewaySecurityConfigurationError();
    const serviceId = candidate['serviceId'];
    const audience = candidate['audience'];
    const token = candidate['token'];
    const capabilities = candidate['capabilities'];
    if (
      typeof serviceId !== 'string' ||
      !safeIdentifier(serviceId) ||
      serviceIds.has(serviceId) ||
      (audience !== 'admin' && audience !== 'board') ||
      identities.has(audience) ||
      typeof token !== 'string' ||
      token.length < 32 ||
      token.length > 512 ||
      tokens.has(token) ||
      !Array.isArray(capabilities) ||
      capabilities.length !== 1 ||
      capabilities[0] !== REQUIRED_CAPABILITY[audience]
    ) {
      throw new ChatGatewaySecurityConfigurationError();
    }
    serviceIds.add(serviceId);
    tokens.add(token);
    identities.set(audience, { serviceId, audience, token });
  }

  const admin = identities.get('admin');
  const board = identities.get('board');
  if (!admin || !board) throw new ChatGatewaySecurityConfigurationError();
  return { admin, board };
}

function serviceOrigin(value: string): string {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new ChatGatewaySecurityConfigurationError();
  }
  if (
    (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') ||
    parsed.username ||
    parsed.password ||
    parsed.pathname !== '/' ||
    parsed.search ||
    parsed.hash
  ) {
    throw new ChatGatewaySecurityConfigurationError();
  }
  return parsed.origin;
}

function safeIdentifier(value: string): boolean {
  return value.length <= 200 && /^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
