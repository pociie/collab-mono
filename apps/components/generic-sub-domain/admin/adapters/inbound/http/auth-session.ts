import { createHmac, timingSafeEqual } from 'node:crypto';

export const AUTH_SESSION_COOKIE = 'collab_user_id';
const AUTH_SESSION_VERSION = 'v1';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
const MIN_PRODUCTION_SECRET_BYTES = 32;

export interface CookieHeaderRequest {
  headers: {
    cookie?: string | string[];
  };
}

export function authenticatedUserId(
  request: CookieHeaderRequest,
  env: NodeJS.ProcessEnv = process.env,
): string | undefined {
  const value = parseCookie(request.headers.cookie, AUTH_SESSION_COOKIE);
  if (!value) return undefined;
  const secret = authSessionSecret(env);
  if (!secret) return env.NODE_ENV === 'production' ? undefined : validUserId(value);
  return verifySessionValue(value, secret);
}

export function createAuthSessionCookie(
  userId: string,
  env: NodeJS.ProcessEnv = process.env,
): string {
  const value = createSessionValue(userId, env);
  return [
    `${AUTH_SESSION_COOKIE}=${encodeURIComponent(value)}`,
    'Path=/',
    `Max-Age=${SESSION_MAX_AGE_SECONDS}`,
    'SameSite=Lax',
    'HttpOnly',
    ...(env.NODE_ENV === 'production' ? ['Secure'] : []),
  ].join('; ');
}

export function createExpiredAuthSessionCookie(
  env: NodeJS.ProcessEnv = process.env,
): string {
  return [
    `${AUTH_SESSION_COOKIE}=`,
    'Path=/',
    'Max-Age=0',
    'SameSite=Lax',
    'HttpOnly',
    ...(env.NODE_ENV === 'production' ? ['Secure'] : []),
  ].join('; ');
}

export function assertAuthSessionConfiguration(env: NodeJS.ProcessEnv = process.env): void {
  if (env.NODE_ENV !== 'production') return;
  if (!authSessionSecret(env)) {
    throw new Error(
      `COLLAB_AUTH_SESSION_SECRET must contain at least ${MIN_PRODUCTION_SECRET_BYTES} UTF-8 bytes in production`,
    );
  }
}

export function parseCookie(
  header: string | string[] | undefined,
  key: string,
): string | undefined {
  const raw = Array.isArray(header) ? header.join(';') : header;
  if (!raw) return undefined;

  for (const part of raw.split(';')) {
    const [name, ...valueParts] = part.trim().split('=');
    if (name !== key) continue;
    const value = valueParts.join('=');
    if (!value) return undefined;
    try {
      return decodeURIComponent(value);
    } catch {
      return undefined;
    }
  }
  return undefined;
}

function createSessionValue(userId: string, env: NodeJS.ProcessEnv): string {
  const valid = validUserId(userId);
  if (!valid) throw new Error('Authenticated user id is invalid');
  const secret = authSessionSecret(env);
  if (!secret) {
    if (env.NODE_ENV === 'production') {
      throw new Error('Authenticated session signing is unavailable');
    }
    return valid;
  }
  const encodedUserId = Buffer.from(valid, 'utf8').toString('base64url');
  const payload = `${AUTH_SESSION_VERSION}.${encodedUserId}`;
  return `${payload}.${sessionSignature(payload, secret)}`;
}

function verifySessionValue(value: string, secret: string): string | undefined {
  const [version, encodedUserId, signature, ...extra] = value.split('.');
  if (
    version !== AUTH_SESSION_VERSION ||
    !encodedUserId ||
    !signature ||
    extra.length > 0 ||
    !/^[A-Za-z0-9_-]+$/u.test(encodedUserId) ||
    !/^[A-Za-z0-9_-]{43}$/u.test(signature)
  ) {
    return undefined;
  }
  const payload = `${version}.${encodedUserId}`;
  const expected = sessionSignature(payload, secret);
  const actualBytes = Buffer.from(signature);
  const expectedBytes = Buffer.from(expected);
  if (
    actualBytes.byteLength !== expectedBytes.byteLength ||
    !timingSafeEqual(actualBytes, expectedBytes)
  ) {
    return undefined;
  }
  try {
    return validUserId(Buffer.from(encodedUserId, 'base64url').toString('utf8'));
  } catch {
    return undefined;
  }
}

function sessionSignature(payload: string, secret: string): string {
  return createHmac('sha256', secret).update(payload).digest('base64url');
}

function authSessionSecret(env: NodeJS.ProcessEnv): string | undefined {
  const secret = env.COLLAB_AUTH_SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret, 'utf8') < MIN_PRODUCTION_SECRET_BYTES) return undefined;
  return secret;
}

function validUserId(value: string): string | undefined {
  const normalized = value.trim();
  return normalized &&
    normalized.length <= 256 &&
    !/[\u0000-\u001f\u007f]/u.test(normalized)
    ? normalized
    : undefined;
}
