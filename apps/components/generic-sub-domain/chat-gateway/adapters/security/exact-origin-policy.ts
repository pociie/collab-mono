import { ChatGatewaySecurityConfigurationError } from './chat-gateway-security-contract.js';

export function resolveChatGatewayTrustedOrigins(
  environment: Readonly<Record<string, string | undefined>> = process.env,
): readonly string[] {
  const configuredOrigins = commaSeparated(environment['COLLAB_TRUSTED_ORIGINS']);
  if (environment['NODE_ENV'] === 'production' && configuredOrigins.length === 0) {
    throw new ChatGatewaySecurityConfigurationError();
  }
  const trustedOrigins =
    configuredOrigins.length > 0 ? configuredOrigins.map(exactOrigin) : ['http://localhost:5173'];
  if (new Set(trustedOrigins).size !== trustedOrigins.length) {
    throw new ChatGatewaySecurityConfigurationError();
  }
  return trustedOrigins;
}

export function isTrustedSocketOrigin(
  origin: string | undefined,
  trustedOrigins: readonly string[],
): boolean {
  return typeof origin === 'string' && trustedOrigins.includes(origin);
}

export function createExactCorsOrigin(
  trustedOrigins: readonly string[],
): (
  origin: string | undefined,
  callback: (error: Error | null, allowed?: boolean) => void,
) => void {
  return (origin, callback) => callback(null, isTrustedSocketOrigin(origin, trustedOrigins));
}

function exactOrigin(value: string): string {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new ChatGatewaySecurityConfigurationError();
  }
  if (
    (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') ||
    ['*', '?', '[', ']', '{', '}'].some(symbol => parsed.hostname.includes(symbol)) ||
    parsed.username ||
    parsed.password ||
    parsed.pathname !== '/' ||
    parsed.search ||
    parsed.hash ||
    parsed.origin !== value
  ) {
    throw new ChatGatewaySecurityConfigurationError();
  }
  return parsed.origin;
}

function commaSeparated(value: string | undefined): string[] {
  return value
    ? value
        .split(',')
        .map(item => item.trim())
        .filter(Boolean)
    : [];
}
