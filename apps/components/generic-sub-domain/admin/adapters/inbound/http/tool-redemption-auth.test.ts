import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { createToolRedemptionAuthPayload } from '@collab/app-tool-runtime';
import { verifyProductionToolRedemption } from './tool-redemption-auth.js';

const secret = 'production-redemption-secret-at-least-32-bytes';
const timestamp = '1785924000000';
const toolOrigin = 'https://design.example.test';
const provisioningToken = 'opaque-single-use-token';

function signature() {
  const payload = createToolRedemptionAuthPayload({
    timestamp,
    toolOrigin,
    provisioningToken,
  });
  return `v1:${createHmac('sha256', secret).update(payload).digest('base64url')}`;
}

describe('production tool redemption authentication', () => {
  it('accepts only a current exact-origin signed request', () => {
    expect(
      verifyProductionToolRedemption({
        timestamp,
        signature: signature(),
        toolOrigin,
        provisioningToken,
        secret,
        now: () => Number(timestamp),
      }),
    ).toBe(true);
    expect(
      verifyProductionToolRedemption({
        timestamp,
        signature: signature(),
        toolOrigin: 'https://other.example.test',
        provisioningToken,
        secret,
        now: () => Number(timestamp),
      }),
    ).toBe(false);
  });

  it('rejects stale, unsigned, short-secret, and changed-token requests', () => {
    const common = { timestamp, toolOrigin, provisioningToken, secret };
    expect(
      verifyProductionToolRedemption({
        ...common,
        signature: signature(),
        now: () => Number(timestamp) + 30_001,
      }),
    ).toBe(false);
    expect(verifyProductionToolRedemption(common)).toBe(false);
    expect(
      verifyProductionToolRedemption({
        ...common,
        signature: signature(),
        secret: 'short',
        now: () => Number(timestamp),
      }),
    ).toBe(false);
    expect(
      verifyProductionToolRedemption({
        ...common,
        signature: signature(),
        provisioningToken: 'changed',
        now: () => Number(timestamp),
      }),
    ).toBe(false);
  });
});
