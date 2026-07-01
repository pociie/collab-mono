import { describe, expect, it } from 'vitest';
import {
  gatewayReferenceId,
} from './gateway-reference-id.js';

describe('gatewayReferenceId', () => {
  it('creates a prefixed reference id from timestamp and entropy', () => {
    expect(gatewayReferenceId('req', {
      now: () => 36,
      random: () => 0.5,
    })).toBe('req-10-i');
  });
});
