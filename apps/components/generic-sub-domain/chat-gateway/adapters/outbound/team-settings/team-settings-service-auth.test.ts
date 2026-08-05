import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { teamSettingsServiceAuthHeaders } from './team-settings-client.js';

describe('team settings service auth', () => {
  it('signs the canonical user-scoped GET request without exposing the secret', () => {
    const secret = 'team-settings-service-secret-with-at-least-32-bytes';
    const timestamp = 1_786_000_000_000;
    const headers = teamSettingsServiceAuthHeaders({
      method: 'GET',
      path: '/team/personal-agent-settings',
      userId: 'user-a',
      env: { COLLAB_TEAM_SETTINGS_SERVICE_SECRET: secret },
      now: () => timestamp,
    });
    const payload = [
      'collab-team-settings/v1',
      String(timestamp),
      'GET',
      '/team/personal-agent-settings',
      'user-a',
    ].join('\n');
    const expected = createHmac('sha256', secret).update(payload).digest('base64url');

    expect(headers).toEqual({
      'x-collab-team-settings-timestamp': String(timestamp),
      'x-collab-team-settings-signature': `v1:${expected}`,
    });
    expect(JSON.stringify(headers)).not.toContain(secret);
  });

  it('does not emit a weak or unconfigured service credential', () => {
    expect(
      teamSettingsServiceAuthHeaders({
        method: 'GET',
        path: '/team/personal-agent-settings',
        userId: 'user-a',
        env: {},
      }),
    ).toEqual({});
  });
});
