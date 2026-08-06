import { describe, expect, it } from 'vitest';
import { FixedWindowInvitationRedemptionRateLimiter } from './invitation-redemption-rate-limiter.js';

describe('FixedWindowInvitationRedemptionRateLimiter', () => {
  it('bounds attempts per client and resets only after the full window', () => {
    const limiter = createLimiter();
    const startedAt = new Date('2026-07-28T00:00:00.000Z');

    expect(limiter.consume('client-a', startedAt)).toBe(true);
    expect(limiter.consume('client-a', plus(startedAt, 1))).toBe(true);
    expect(limiter.consume('client-a', plus(startedAt, 2))).toBe(false);
    expect(limiter.consume('client-b', plus(startedAt, 2))).toBe(true);
    expect(limiter.consume('client-a', plus(startedAt, 999))).toBe(false);
    expect(limiter.consume('client-a', plus(startedAt, 1_000))).toBe(true);
  });

  it('keeps bounded client state and fails closed for malformed keys', () => {
    const limiter = createLimiter();
    const at = new Date('2026-07-28T00:00:00.000Z');

    expect(limiter.consume('', at)).toBe(false);
    expect(limiter.consume('client-a', at)).toBe(true);
    expect(limiter.consume('client-b', plus(at, 1))).toBe(true);
    expect(limiter.consume('client-c', plus(at, 2))).toBe(true);
    expect(limiter.consume('client-a', plus(at, 3))).toBe(true);
  });
});

function createLimiter(): FixedWindowInvitationRedemptionRateLimiter {
  return new FixedWindowInvitationRedemptionRateLimiter({
    maximumAttempts: 2,
    windowMs: 1_000,
    maximumClients: 2,
  });
}

function plus(value: Date, milliseconds: number): Date {
  return new Date(value.getTime() + milliseconds);
}
