import { describe, expect, it } from 'vitest';
import { InMemoryBoundedImageGenerationGovernance } from './design-image-generation-governance-port.js';

describe('bounded image generation governance', () => {
  it('prevents concurrent reservations from oversubscribing cost or quota', async () => {
    const governance = new InMemoryBoundedImageGenerationGovernance({
      maxCostMinor: 12,
      quotaUnits: 6,
    });
    const [first, second] = await Promise.all([
      governance.authorize({
        operationId: 'operation-a',
        idempotencyKey: 'key-a',
        providerId: 'paid-provider',
        modelId: 'image-model',
        currency: 'USD',
        unitCostMinor: 2,
        requestedUnitLimit: 4,
      }),
      governance.authorize({
        operationId: 'operation-b',
        idempotencyKey: 'key-b',
        providerId: 'paid-provider',
        modelId: 'image-model',
        currency: 'USD',
        unitCostMinor: 2,
        requestedUnitLimit: 4,
      }),
    ]);

    expect([first.approved, second.approved].filter(Boolean)).toHaveLength(1);
    expect([first, second].find(result => !result.approved)).toMatchObject({
      approved: false,
      reason: expect.stringMatching(/cost-ceiling-exceeded|quota-insufficient/u),
    });
  });

  it('settles actual units, releases unused authorization, and replays authorization identity', async () => {
    const governance = new InMemoryBoundedImageGenerationGovernance({
      maxCostMinor: 100,
      quotaUnits: 20,
    });
    const authorization = await governance.authorize({
      operationId: 'operation-a',
      idempotencyKey: 'key-a',
      providerId: 'paid-provider',
      modelId: 'image-model',
      currency: 'USD',
      unitCostMinor: 3,
      requestedUnitLimit: 6,
    });
    expect(authorization.approved).toBe(true);
    const replay = await governance.authorize({
      operationId: 'operation-a',
      idempotencyKey: 'key-a',
      providerId: 'paid-provider',
      modelId: 'image-model',
      currency: 'USD',
      unitCostMinor: 3,
      requestedUnitLimit: 6,
    });
    expect(replay).toEqual(authorization);
    if (!authorization.approved) throw new Error('expected authorization');
    await governance.settle({ authorization, consumedUnits: 2 });
    expect(governance.snapshot()).toMatchObject({
      reservedMinorUnits: 0,
      settledMinorUnits: 6,
      reservedUnits: 0,
      consumedUnits: 2,
    });

    const released = await governance.authorize({
      operationId: 'operation-b',
      idempotencyKey: 'key-b',
      providerId: 'paid-provider',
      modelId: 'image-model',
      currency: 'USD',
      unitCostMinor: 3,
      requestedUnitLimit: 4,
    });
    if (!released.approved) throw new Error('expected second authorization');
    await governance.release({ authorization: released, reason: 'cancelled-before-dispatch' });
    expect(governance.snapshot()).toMatchObject({
      reservedMinorUnits: 0,
      reservedUnits: 0,
      settledMinorUnits: 6,
      consumedUnits: 2,
    });
  });

  it('reserves generator and critic atomically and settles journaled logical units', async () => {
    const governance = new InMemoryBoundedImageGenerationGovernance({
      maxCostMinor: 100,
      quotaUnits: 10,
      criticQuotaUnits: 4,
    });
    const authorization = await governance.authorize({
      operationId: 'operation-combined',
      idempotencyKey: 'key-combined',
      providerId: 'image-provider',
      modelId: 'image-model',
      currency: 'USD',
      unitCostMinor: 2,
      requestedUnitLimit: 4,
      criticQuote: {
        providerId: 'critic-provider',
        modelId: 'critic-model',
        unitCostMinor: 3,
        requestedUnitLimit: 4,
      },
    });
    if (!authorization.approved) throw new Error('expected combined authorization');

    expect(
      await governance.observeUnit({
        authorization,
        unit: 'generator-candidate',
        unitId: 'round:0:candidate:a',
      }),
    ).toBe('recorded');
    expect(
      await governance.observeUnit({
        authorization,
        unit: 'generator-candidate',
        unitId: 'round:0:candidate:a',
      }),
    ).toBe('replayed');
    await governance.observeUnit({
      authorization,
      unit: 'vision-critic-evaluation',
      unitId: 'round:0:candidate:a',
    });
    await governance.settle({
      authorization,
      consumedUnits: 1,
      criticConsumedUnits: 1,
    });

    expect(governance.snapshot()).toMatchObject({
      settledMinorUnits: 5,
      consumedUnits: 1,
      consumedCriticUnits: 1,
      reservedMinorUnits: 0,
    });
  });

  it('denies a combined reservation when the critic quota cannot cover the bounded plan', async () => {
    const governance = new InMemoryBoundedImageGenerationGovernance({
      maxCostMinor: 100,
      quotaUnits: 10,
      criticQuotaUnits: 1,
    });
    await expect(
      governance.authorize({
        operationId: 'operation-denied',
        idempotencyKey: 'key-denied',
        providerId: 'image-provider',
        modelId: 'image-model',
        currency: 'USD',
        unitCostMinor: 2,
        requestedUnitLimit: 4,
        criticQuote: {
          providerId: 'critic-provider',
          modelId: 'critic-model',
          unitCostMinor: 3,
          requestedUnitLimit: 4,
        },
      }),
    ).resolves.toMatchObject({
      approved: false,
      reason: 'quota-insufficient',
      detail: expect.stringContaining('critic-required=4'),
    });
    expect(governance.snapshot()).toMatchObject({
      reservedMinorUnits: 0,
      reservedUnits: 0,
      reservedCriticUnits: 0,
    });
  });
});
