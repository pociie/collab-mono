import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { createAuthSessionCookie } from './auth-session.js';
import {
  createTeamSettingsServiceAuthPayload,
  isAuthorizedPersonalSettingsRequest,
  verifyTeamSettingsServiceRequest,
} from './personal-settings-auth.js';

const SESSION_SECRET = 'admin-browser-session-secret-with-at-least-32-bytes';
const SERVICE_SECRET = 'chat-gateway-team-settings-secret-with-at-least-32-bytes';
const NOW = 1_786_000_000_000;

describe('personal settings owner and service authentication', () => {
  it('allows only the matching signed browser-session owner in production', () => {
    const env = { NODE_ENV: 'production', COLLAB_AUTH_SESSION_SECRET: SESSION_SECRET };
    const cookie = createAuthSessionCookie('user-a', env);
    const request = { headers: { cookie }, socket: { remoteAddress: '203.0.113.10' } };

    expect(
      isAuthorizedPersonalSettingsRequest({
        request,
        userId: 'user-a',
        method: 'GET',
        path: '/team/personal-agent-settings',
        env,
      }),
    ).toBe(true);
    expect(
      isAuthorizedPersonalSettingsRequest({
        request,
        userId: 'user-b',
        method: 'GET',
        path: '/team/personal-agent-settings',
        env,
      }),
    ).toBe(false);
  });

  it('verifies an exact user, method, path, and timestamp service signature', () => {
    const timestamp = String(NOW);
    const payload = createTeamSettingsServiceAuthPayload({
      timestamp,
      method: 'GET',
      path: '/team/personal-agent-settings',
      userId: 'user-a',
    });
    const signature = `v1:${createHmac('sha256', SERVICE_SECRET).update(payload).digest('base64url')}`;
    const base = {
      timestamp,
      signature,
      method: 'GET' as const,
      path: '/team/personal-agent-settings',
      userId: 'user-a',
      secret: SERVICE_SECRET,
      now: () => NOW,
    };

    expect(verifyTeamSettingsServiceRequest(base)).toBe(true);
    expect(verifyTeamSettingsServiceRequest({ ...base, userId: 'user-b' })).toBe(false);
    expect(verifyTeamSettingsServiceRequest({ ...base, path: '/team/personal-settings' })).toBe(
      false,
    );
    expect(verifyTeamSettingsServiceRequest({ ...base, now: () => NOW + 30_001 })).toBe(false);
  });

  it('allows loopback compatibility only in the explicit non-production profile', () => {
    const request = { headers: {}, socket: { remoteAddress: '127.0.0.1' } };
    const input = {
      request,
      userId: 'user-a',
      method: 'GET' as const,
      path: '/team/personal-agent-settings' as const,
    };

    expect(
      isAuthorizedPersonalSettingsRequest({
        ...input,
        env: { NODE_ENV: 'development' },
      }),
    ).toBe(true);
    expect(
      isAuthorizedPersonalSettingsRequest({
        ...input,
        env: { NODE_ENV: 'production' },
      }),
    ).toBe(false);
  });
});
