import { describe, expect, it } from 'vitest';
import { planDesignConceptCount } from './designConceptCountPolicy';

describe('design concept count policy', () => {
  it('defaults to a balanced batch of six', () => {
    expect(planDesignConceptCount()).toEqual({
      targetCount: 6,
      batchSize: 6,
      minimum: 4,
      maximum: 12,
      maxRegenerationRounds: 1,
      reason: 'default-balanced',
    });
  });

  it.each([
    [{ complexity: 'low' as const }, 4, 'low-complexity'],
    [{ complexity: 'high' as const }, 8, 'high-complexity'],
    [
      { complexity: 'high' as const, explorationBreadth: 'broad' as const },
      10,
      'broad-exploration',
    ],
  ])('adapts %o to %i concepts with reason %s', (input, targetCount, reason) => {
    expect(planDesignConceptCount(input)).toMatchObject({
      targetCount,
      batchSize: targetCount,
      reason,
    });
  });

  it.each([
    [2, 4],
    [4, 4],
    [7, 7],
    [12, 12],
    [20, 12],
  ])('bounds explicit requested count %i to %i', (requestedCount, targetCount) => {
    expect(planDesignConceptCount({ requestedCount })).toMatchObject({
      targetCount,
      batchSize: targetCount,
      reason: 'user-requested',
    });
  });

  it('is deterministic and keeps one bounded regeneration round', () => {
    const input = { complexity: 'medium' as const, explorationBreadth: 'broad' as const };

    expect(planDesignConceptCount(input)).toEqual(planDesignConceptCount(input));
    expect(planDesignConceptCount(input).maxRegenerationRounds).toBe(1);
    expect(planDesignConceptCount(input).targetCount).toBeGreaterThanOrEqual(4);
    expect(planDesignConceptCount(input).targetCount).toBeLessThanOrEqual(12);
  });
});
