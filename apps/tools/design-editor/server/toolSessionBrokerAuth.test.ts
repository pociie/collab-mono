import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { createToolRevocationAuthPayload } from '@collab/app-tool-runtime';
import { signToolSessionRedemption, verifyToolSessionRevocation } from './toolSessionBrokerAuth';

const secret = 'production-redemption-secret-at-least-32-bytes';
const timestamp = '1785924000000';
const toolOrigin = 'https://design.example.test';

describe('tool session broker authentication', () => {
  it('signs a redemption without exposing the shared secret', () => {
    const signature = signToolSessionRedemption({
      timestamp,
      toolOrigin,
      provisioningToken: 'one-time-token',
      secret,
    });
    expect(signature).toMatch(/^v1:[A-Za-z0-9_-]{43}$/u);
    expect(signature).not.toContain(secret);
  });

  it('verifies only current revocation requests with an exact body', () => {
    const credentialRevision = 'credential-revision-2';
    const payload = createToolRevocationAuthPayload({ timestamp, toolOrigin, credentialRevision });
    const signature = `v1:${createHmac('sha256', secret).update(payload).digest('base64url')}`;
    const common = {
      timestamp,
      signature,
      toolOrigin,
      credentialRevision,
      secret,
      now: () => Number(timestamp),
    };
    expect(verifyToolSessionRevocation(common)).toBe(true);
    expect(verifyToolSessionRevocation({ ...common, credentialRevision: 'changed-revision' })).toBe(
      false,
    );
    expect(verifyToolSessionRevocation({ ...common, now: () => Number(timestamp) + 30_001 })).toBe(
      false,
    );
  });
});
