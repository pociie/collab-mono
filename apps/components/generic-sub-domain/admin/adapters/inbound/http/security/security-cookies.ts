import type { SecurityHttpResponse } from './http-types.js';

export const SETUP_SESSION_COOKIE = 'collab_setup_session';
export const NORMAL_SESSION_COOKIE = 'collab_session';
export const LEGACY_USER_COOKIE = 'collab_user_id';

export interface SecurityCookiePolicy {
  readonly secure: boolean;
}

export function readCookie(
  header: string | readonly string[] | undefined,
  key: string,
): string | undefined {
  const raw = typeof header === 'string' ? header : header?.join(';');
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

export function setSetupSessionCookie(
  response: SecurityHttpResponse,
  token: string,
  expiresAt: string,
  policy: SecurityCookiePolicy,
  now: Date = new Date(),
): void {
  response.setHeader(
    'Set-Cookie',
    bearerCookie(SETUP_SESSION_COOKIE, token, '/bootstrap', expiresAt, policy, now, 'Strict'),
  );
}

export function clearSetupSessionCookie(
  response: SecurityHttpResponse,
  policy: SecurityCookiePolicy,
): void {
  response.setHeader(
    'Set-Cookie',
    expiredCookie(SETUP_SESSION_COOKIE, '/bootstrap', policy, 'Strict'),
  );
}

export function setNormalSessionCookie(
  response: SecurityHttpResponse,
  token: string,
  expiresAt: string,
  policy: SecurityCookiePolicy,
  now: Date = new Date(),
): void {
  response.setHeader('Set-Cookie', [
    bearerCookie(NORMAL_SESSION_COOKIE, token, '/', expiresAt, policy, now, 'Lax'),
    expiredCookie(LEGACY_USER_COOKIE, '/', policy, 'Lax'),
  ]);
}

export function clearNormalSessionCookies(
  response: SecurityHttpResponse,
  policy: SecurityCookiePolicy,
): void {
  response.setHeader('Set-Cookie', [
    expiredCookie(NORMAL_SESSION_COOKIE, '/', policy, 'Lax'),
    expiredCookie(LEGACY_USER_COOKIE, '/', policy, 'Lax'),
  ]);
}

export function setBootstrapCompletionCookies(
  response: SecurityHttpResponse,
  token: string,
  expiresAt: string,
  policy: SecurityCookiePolicy,
  now: Date = new Date(),
): void {
  response.setHeader('Set-Cookie', [
    bearerCookie(NORMAL_SESSION_COOKIE, token, '/', expiresAt, policy, now, 'Lax'),
    expiredCookie(LEGACY_USER_COOKIE, '/', policy, 'Lax'),
    expiredCookie(SETUP_SESSION_COOKIE, '/bootstrap', policy, 'Strict'),
  ]);
}

function bearerCookie(
  name: string,
  token: string,
  path: string,
  expiresAt: string,
  policy: SecurityCookiePolicy,
  now: Date,
  sameSite: 'Lax' | 'Strict',
): string {
  const expiresAtMs = Date.parse(expiresAt);
  if (!Number.isFinite(expiresAtMs)) {
    throw new Error('Security session expiry is invalid');
  }
  const maximumAge = Math.max(0, Math.floor((expiresAtMs - now.getTime()) / 1000));
  return [
    `${name}=${encodeURIComponent(token)}`,
    `Path=${path}`,
    `Max-Age=${maximumAge}`,
    `SameSite=${sameSite}`,
    'HttpOnly',
    ...(policy.secure ? ['Secure'] : []),
  ].join('; ');
}

function expiredCookie(
  name: string,
  path: string,
  policy: SecurityCookiePolicy,
  sameSite: 'Lax' | 'Strict',
): string {
  return [
    `${name}=`,
    `Path=${path}`,
    'Max-Age=0',
    `SameSite=${sameSite}`,
    'HttpOnly',
    ...(policy.secure ? ['Secure'] : []),
  ].join('; ');
}
