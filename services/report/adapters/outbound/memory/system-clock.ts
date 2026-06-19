import type { Clock } from '../../../application/ports/outbound/clock.js';

export const systemClock: Clock = {
  now: () => new Date().toISOString(),
};
