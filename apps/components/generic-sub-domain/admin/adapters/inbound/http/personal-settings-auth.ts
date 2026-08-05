import { createHmac, timingSafeEqual } from 'node:crypto';
import { authenticatedUserId, type CookieHeaderRequest } from './auth-session.js';

const SERVICE_AUTH_PROTOCOL = 'collab-team-settings/v1';
const MAX_CLOCK_SKEW_MS = 30_000;

export interface PersonalSettingsAuthRequest extends CookieHeaderRequest {
  method?: string;
  headers: CookieHeaderRequest['headers'] & {
    'x-collab-team-settings-timestamp'?: string;
    'x-collab-team-settings-signature'?: string;
  };
  socket?: { remoteAddress?: string };
}

export function isAuthorizedPersonalSettingsRequest(input: {
  request: PersonalSettingsAuthRequest;
  userId: string;
  path: '/team/personal-settings' | '/team/personal-agent-settings';
  method: 'GET' | 'PATCH';
  env?: NodeJS.ProcessEnv;
  now?: () => number;
}): boolean {
  const env = input.env ?? process.env;
  if (authenticatedUserId(input.request, env) === input.userId) return true;
  if (
    verifyTeamSettingsServiceRequest({
      timestamp: input.request.headers['x-collab-team-settings-timestamp'],
      signature: input.request.headers['x-collab-team-settings-signature'],
      method: input.method,
      path: input.path,
      userId: input.userId,
      secret: env.COLLAB_TEAM_SETTINGS_SERVICE_SECRET,
      now: input.now,
    })
  ) {
    return true;
  }
  return (
    env.NODE_ENV !== 'production' &&
    (env.COLLAB_TEAM_SETTINGS_SERVICE_AUTH_PROFILE?.trim() || 'development') === 'development' &&
    isLoopback(input.request.socket?.remoteAddress)
  );
}

export function verifyTeamSettingsServiceRequest(input: {
  timestamp?: string;
  signature?: string;
  method: 'GET' | 'PATCH';
  path: string;
  userId: string;
  secret?: string;
  now?: () => number;
}): boolean {
  const timestamp = input.timestamp?.trim();
  const signature = input.signature?.trim();
  const secret = input.secret?.trim();
  if (!timestamp || !signature || !secret || Buffer.byteLength(secret, 'utf8') < 32) return false;
  const requestedAt = Number(timestamp);
  if (
    !Number.isSafeInteger(requestedAt) ||
    Math.abs((input.now ?? Date.now)() - requestedAt) > MAX_CLOCK_SKEW_MS
  ) {
    return false;
  }
  let payload: string;
  try {
    payload = createTeamSettingsServiceAuthPayload({
      timestamp,
      method: input.method,
      path: input.path,
      userId: input.userId,
    });
  } catch {
    return false;
  }
  const expected = createHmac('sha256', secret).update(payload).digest('base64url');
  const supplied = signature.startsWith('v1:') ? signature.slice(3) : '';
  if (supplied.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(supplied), Buffer.from(expected));
}

export function createTeamSettingsServiceAuthPayload(input: {
  timestamp: string;
  method: 'GET' | 'PATCH';
  path: string;
  userId: string;
}): string {
  if (!/^\d{13}$/u.test(input.timestamp)) throw new Error('invalid timestamp');
  if (!input.path.startsWith('/team/') || input.path.includes('\n')) throw new Error('invalid path');
  const userId = input.userId.trim();
  if (!userId || userId.length > 256 || /[\n\r]/u.test(userId)) throw new Error('invalid userId');
  return [SERVICE_AUTH_PROTOCOL, input.timestamp, input.method, input.path, userId].join('\n');
}

function isLoopback(address: string | undefined): boolean {
  return address === '127.0.0.1' || address === '::1' || address === '::ffff:127.0.0.1';
}
