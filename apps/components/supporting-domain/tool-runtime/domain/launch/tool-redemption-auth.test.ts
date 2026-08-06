import { describe, expect, it } from 'vitest';
import {
  createToolRedemptionAuthPayload,
  createToolRevocationAuthPayload,
} from './tool-redemption-auth.js';

describe('tool redemption auth payload', () => {
  it('creates an exact canonical payload without serializing extra state', () => {
    expect(
      createToolRedemptionAuthPayload({
        timestamp: '1785924000000',
        toolOrigin: 'https://design.example.test',
        provisioningToken: 'opaque-one-time-token',
      }),
    ).toBe(
      'collab-tool-redemption/v1\n1785924000000\nhttps://design.example.test\nopaque-one-time-token',
    );
  });

  it('rejects non-canonical origins and timestamps', () => {
    expect(() =>
      createToolRedemptionAuthPayload({
        timestamp: 'now',
        toolOrigin: 'https://design.example.test',
        provisioningToken: 'token',
      }),
    ).toThrow(/timestamp/u);
    expect(() =>
      createToolRedemptionAuthPayload({
        timestamp: '1785924000000',
        toolOrigin: 'https://design.example.test/path',
        provisioningToken: 'token',
      }),
    ).toThrow(/canonical/u);
  });
});

describe('tool revocation auth payload', () => {
  it('binds the exact credential revision to a canonical tool origin', () => {
    expect(
      createToolRevocationAuthPayload({
        timestamp: '1785924000000',
        toolOrigin: 'https://design.example.test',
        credentialRevision: 'credential-revision-7',
      }),
    ).toBe(
      'collab-tool-revocation/v1\n1785924000000\nhttps://design.example.test\ncredential-revision-7',
    );
  });

  it('rejects a path-bearing origin and an empty revision', () => {
    expect(() =>
      createToolRevocationAuthPayload({
        timestamp: '1785924000000',
        toolOrigin: 'https://design.example.test/path',
        credentialRevision: 'revision',
      }),
    ).toThrow(/canonical/u);
    expect(() =>
      createToolRevocationAuthPayload({
        timestamp: '1785924000000',
        toolOrigin: 'https://design.example.test',
        credentialRevision: ' ',
      }),
    ).toThrow(/revision/u);
  });
});
