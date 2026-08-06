import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { FileTransactionalImageGenerationGovernance } from './file-image-generation-governance.js';

const roots: string[] = [];

afterEach(async () => {
  await Promise.all(roots.splice(0).map(root => rm(root, { recursive: true, force: true })));
});

describe('file transactional image generation governance', () => {
  it('prevents separate runtime instances from oversubscribing one ledger', async () => {
    const ledgerPath = await temporaryLedgerPath();
    const first = governance(ledgerPath);
    const second = governance(ledgerPath);
    const results = await Promise.all([
      first.authorize(quote('operation-a', 'key-a')),
      second.authorize(quote('operation-b', 'key-b')),
    ]);

    expect(results.filter(result => result.approved)).toHaveLength(1);
    expect(results.find(result => !result.approved)).toMatchObject({
      approved: false,
      reason: expect.stringMatching(/cost-ceiling-exceeded|quota-insufficient/u),
    });
    expect(await first.snapshot()).toMatchObject({
      reservedMinorUnits: 8,
      reservedUnits: 4,
      settledMinorUnits: 0,
      consumedUnits: 0,
    });
  });

  it('atomically persists settlement, release, and exact idempotent replay', async () => {
    const ledgerPath = await temporaryLedgerPath();
    const first = new FileTransactionalImageGenerationGovernance({
      ledgerPath,
      maxCostMinor: 100,
      quotaUnits: 20,
    });
    const authorization = await first.authorize(quote('operation-a', 'key-a'));
    if (!authorization.approved) throw new Error('expected authorization');
    const replay = await governanceWithLimits(ledgerPath, 100, 20).authorize(
      quote('operation-a', 'key-a'),
    );
    expect(replay).toEqual(authorization);
    await governanceWithLimits(ledgerPath, 100, 20).settle({
      authorization,
      consumedUnits: 2,
    });
    const released = await first.authorize({
      ...quote('operation-b', 'key-b'),
      requestedUnitLimit: 2,
    });
    if (!released.approved) throw new Error('expected release authorization');
    await governanceWithLimits(ledgerPath, 100, 20).release({
      authorization: released,
      reason: 'cancelled-before-dispatch',
    });

    expect(await first.snapshot()).toMatchObject({
      reservedMinorUnits: 0,
      settledMinorUnits: 4,
      reservedUnits: 0,
      consumedUnits: 2,
    });
    expect(await readFile(ledgerPath, 'utf8')).toContain(
      '"releaseReason": "cancelled-before-dispatch"',
    );
  });

  it('keeps combined critic reservations and observations consistent across runtimes', async () => {
    const ledgerPath = await temporaryLedgerPath();
    const first = governanceWithCombinedLimits(ledgerPath, 40, 8, 4);
    const second = governanceWithCombinedLimits(ledgerPath, 40, 8, 4);
    const authorization = await first.authorize(combinedQuote('operation-a', 'key-a'));
    if (!authorization.approved) throw new Error('expected combined authorization');

    const denied = await second.authorize(combinedQuote('operation-b', 'key-b'));
    expect(denied).toMatchObject({
      approved: false,
      reason: expect.stringMatching(/cost-ceiling-exceeded|quota-insufficient/u),
    });
    expect(
      await second.observeUnit({
        authorization,
        unit: 'vision-critic-evaluation',
        unitId: 'round:0:candidate:a',
      }),
    ).toBe('recorded');
    expect(
      await first.observeUnit({
        authorization,
        unit: 'vision-critic-evaluation',
        unitId: 'round:0:candidate:a',
      }),
    ).toBe('replayed');
    await first.observeUnit({
      authorization,
      unit: 'generator-candidate',
      unitId: 'round:0:candidate:a',
    });
    await second.settle({ authorization, consumedUnits: 1, criticConsumedUnits: 1 });

    expect(await first.snapshot()).toMatchObject({
      settledMinorUnits: 5,
      consumedUnits: 1,
      consumedCriticUnits: 1,
      reservedMinorUnits: 0,
    });
  });
});

function quote(operationId: string, idempotencyKey: string) {
  return {
    operationId,
    idempotencyKey,
    providerId: 'paid-provider',
    modelId: 'image-model',
    currency: 'USD',
    unitCostMinor: 2,
    requestedUnitLimit: 4,
  };
}

function governance(ledgerPath: string) {
  return governanceWithLimits(ledgerPath, 8, 4);
}

function governanceWithLimits(ledgerPath: string, maxCostMinor: number, quotaUnits: number) {
  return new FileTransactionalImageGenerationGovernance({
    ledgerPath,
    maxCostMinor,
    quotaUnits,
  });
}

function governanceWithCombinedLimits(
  ledgerPath: string,
  maxCostMinor: number,
  quotaUnits: number,
  criticQuotaUnits: number,
) {
  return new FileTransactionalImageGenerationGovernance({
    ledgerPath,
    maxCostMinor,
    quotaUnits,
    criticQuotaUnits,
  });
}

function combinedQuote(operationId: string, idempotencyKey: string) {
  return {
    ...quote(operationId, idempotencyKey),
    criticQuote: {
      providerId: 'critic-provider',
      modelId: 'critic-model',
      unitCostMinor: 3,
      requestedUnitLimit: 4,
    },
  };
}

async function temporaryLedgerPath() {
  const root = await mkdtemp(join(tmpdir(), 'design-governance-'));
  roots.push(root);
  return join(root, 'governance-ledger.json');
}
