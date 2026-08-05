import { describe, expect, it } from 'vitest';
import {
  assertAuthSessionConfiguration,
  authenticatedUserId,
  createAuthSessionCookie,
  createExpiredAuthSessionCookie,
  parseCookie,
} from './auth-session.js';

const PRODUCTION_ENV = {
  NODE_ENV: 'production',
  COLLAB_AUTH_SESSION_SECRET: 'production-session-secret-must-be-at-least-32-bytes',
} satisfies NodeJS.ProcessEnv;

describe('authenticated Admin browser session', () => {
  it('signs and verifies an HttpOnly Secure production cookie', () => {
    const cookie = createAuthSessionCookie('user@example.test', PRODUCTION_ENV);
    const value = parseCookie(cookie, 'collab_user_id');

    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('Secure');
    expect(value).toMatch(/^v1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{43}$/u);
    expect(
      authenticatedUserId({ headers: { cookie: `collab_user_id=${encodeURIComponent(value!)}` } }, PRODUCTION_ENV),
    ).toBe('user@example.test');
  });

  it('rejects forged, unsigned, malformed, and wrong-secret production cookies', () => {
    const signed = parseCookie(createAuthSessionCookie('victim', PRODUCTION_ENV), 'collab_user_id')!;
    const forged = `${signed.slice(0, -1)}${signed.endsWith('a') ? 'b' : 'a'}`;

    expect(authenticatedUserId(request(forged), PRODUCTION_ENV)).toBeUndefined();
    expect(authenticatedUserId(request('victim'), PRODUCTION_ENV)).toBeUndefined();
    expect(authenticatedUserId(request('%E0%A4%A'), PRODUCTION_ENV)).toBeUndefined();
    expect(
      authenticatedUserId(request(signed), {
        ...PRODUCTION_ENV,
        COLLAB_AUTH_SESSION_SECRET: 'a-different-production-session-secret-with-32-bytes',
      }),
    ).toBeUndefined();
  });

  it('fails production startup without a sufficiently strong deployment secret', () => {
    expect(() => assertAuthSessionConfiguration({ NODE_ENV: 'production' })).toThrow(
      'COLLAB_AUTH_SESSION_SECRET',
    );
    expect(() =>
      assertAuthSessionConfiguration({
        NODE_ENV: 'production',
        COLLAB_AUTH_SESSION_SECRET: 'too-short',
      }),
    ).toThrow('at least 32');
    expect(() => assertAuthSessionConfiguration(PRODUCTION_ENV)).not.toThrow();
  });

  it('keeps unsigned local sessions development-only and expires securely in production', () => {
    const developmentCookie = createAuthSessionCookie('local.design', { NODE_ENV: 'development' });
    expect(developmentCookie).not.toContain('Secure');
    expect(authenticatedUserId({ headers: { cookie: developmentCookie } }, { NODE_ENV: 'development' })).toBe(
      'local.design',
    );
    expect(createExpiredAuthSessionCookie(PRODUCTION_ENV)).toContain('Secure');
  });
});

function request(value: string) {
  return { headers: { cookie: `collab_user_id=${encodeURIComponent(value)}` } };
}
