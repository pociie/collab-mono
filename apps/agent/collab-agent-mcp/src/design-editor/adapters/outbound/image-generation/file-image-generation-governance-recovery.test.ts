import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { FileTransactionalImageGenerationGovernance } from './file-image-generation-governance.js';

const roots: string[] = [];

afterEach(async () => {
  await Promise.all(roots.splice(0).map(root => rm(root, { recursive: true, force: true })));
});

describe('file transactional image generation governance recovery', () => {
  it('releases a reservation from a separate runtime and replays reconciliation idempotently', async () => {
    const ledgerPath = await temporaryLedgerPath();
    const authorization = await governance(ledgerPath).authorize(quote('operation-a', 'key-a'));
    if (!authorization.approved) throw new Error('expected authorization');

    const recovered = await governance(ledgerPath).reconcileInterrupted({
      operationId: authorization.operationId,
      authorizationId: authorization.authorizationId,
      reason: 'runtime-restart',
    });

    expect(recovered).toEqual({
      status: 'released',
      consumedUnits: 0,
      criticConsumedUnits: 0,
      settledMinorUnits: 0,
      criticSettledMinorUnits: 0,
    });
    expect(await governance(ledgerPath).snapshot()).toMatchObject({
      reservedMinorUnits: 0,
      reservedUnits: 0,
      settledMinorUnits: 0,
      consumedUnits: 0,
    });

    const replay = await governance(ledgerPath).reconcileInterrupted({
      operationId: authorization.operationId,
      authorizationId: authorization.authorizationId,
      reason: 'repeated-runtime-restart',
    });

    expect(replay).toEqual(recovered);
    expect(await governance(ledgerPath).snapshot()).toMatchObject({
      reservedMinorUnits: 0,
      reservedUnits: 0,
      settledMinorUnits: 0,
      consumedUnits: 0,
    });
    const persisted = await readFile(ledgerPath, 'utf8');
    expect(persisted).toContain('"status": "released"');
    expect(persisted).toContain('"releaseReason": "runtime-restart"');
    expect(persisted).not.toContain('repeated-runtime-restart');
  });

  it('projects an already settled record without overwriting its exact consumption', async () => {
    const ledgerPath = await temporaryLedgerPath();
    const authorization = await governance(ledgerPath).authorize(quote('operation-a', 'key-a'));
    if (!authorization.approved) throw new Error('expected authorization');
    await governance(ledgerPath).settle({
      authorization,
      consumedUnits: 3,
    });

    const recovered = await governance(ledgerPath).reconcileInterrupted({
      operationId: authorization.operationId,
      authorizationId: authorization.authorizationId,
      reason: 'runtime-restart',
    });

    expect(recovered).toEqual({
      status: 'settled',
      consumedUnits: 3,
      criticConsumedUnits: 0,
      settledMinorUnits: 6,
      criticSettledMinorUnits: 0,
    });
    expect(await governance(ledgerPath).snapshot()).toMatchObject({
      reservedMinorUnits: 0,
      reservedUnits: 0,
      settledMinorUnits: 6,
      consumedUnits: 3,
    });
    const persisted = await readFile(ledgerPath, 'utf8');
    expect(persisted).toContain('"status": "settled"');
    expect(persisted).toContain('"consumedUnits": 3');
    expect(persisted).not.toContain('"releaseReason"');
  });

  it('fails closed for unknown or mismatched authorization identity', async () => {
    const ledgerPath = await temporaryLedgerPath();
    const authorization = await governance(ledgerPath).authorize(quote('operation-a', 'key-a'));
    if (!authorization.approved) throw new Error('expected authorization');

    await expect(
      governance(ledgerPath).reconcileInterrupted({
        operationId: 'operation-unknown',
        authorizationId: authorization.authorizationId,
        reason: 'runtime-restart',
      }),
    ).rejects.toThrow('unknown image generation governance authorization');
    await expect(
      governance(ledgerPath).reconcileInterrupted({
        operationId: authorization.operationId,
        authorizationId: 'image-governance:operation-mismatch',
        reason: 'runtime-restart',
      }),
    ).rejects.toThrow('unknown image generation governance authorization');

    expect(await governance(ledgerPath).snapshot()).toMatchObject({
      reservedMinorUnits: 8,
      reservedUnits: 4,
      settledMinorUnits: 0,
      consumedUnits: 0,
    });
  });

  it('settles journaled generator and critic units during restart recovery', async () => {
    const ledgerPath = await temporaryLedgerPath();
    const port = new FileTransactionalImageGenerationGovernance({
      ledgerPath,
      maxCostMinor: 100,
      quotaUnits: 20,
      criticQuotaUnits: 20,
    });
    const authorization = await port.authorize({
      ...quote('operation-observed', 'key-observed'),
      criticQuote: {
        providerId: 'critic-provider',
        modelId: 'critic-model',
        unitCostMinor: 3,
        requestedUnitLimit: 4,
      },
    });
    if (!authorization.approved) throw new Error('expected authorization');
    await port.observeUnit({
      authorization,
      unit: 'generator-candidate',
      unitId: 'round:0:candidate:a',
    });
    await port.observeUnit({
      authorization,
      unit: 'vision-critic-evaluation',
      unitId: 'round:0:candidate:a',
    });

    await expect(
      port.reconcileInterrupted({
        operationId: authorization.operationId,
        authorizationId: authorization.authorizationId,
        reason: 'runtime-restart',
      }),
    ).resolves.toEqual({
      status: 'settled',
      consumedUnits: 1,
      criticConsumedUnits: 1,
      settledMinorUnits: 5,
      criticSettledMinorUnits: 3,
    });
    expect(await port.snapshot()).toMatchObject({
      consumedUnits: 1,
      consumedCriticUnits: 1,
      settledMinorUnits: 5,
      reservedMinorUnits: 0,
    });
  });

  it('releases a stale ledger-only reservation while preserving known authorizations', async () => {
    const ledgerPath = await temporaryLedgerPath();
    const port = governance(ledgerPath);
    const orphan = await port.authorize(quote('operation-orphan', 'key-orphan'));
    const known = await port.authorize(quote('operation-known', 'key-known'));
    if (!orphan.approved || !known.approved) throw new Error('expected authorizations');

    await expect(
      port.reconcileOrphaned({
        knownAuthorizationIds: [known.authorizationId],
        staleBefore: new Date(Date.now() + 1_000),
        reason: 'runtime-restart-orphan-scan',
      }),
    ).resolves.toBe(1);
    expect(await port.snapshot()).toMatchObject({
      reservedMinorUnits: known.authorizedMinorUnits,
      reservedUnits: known.unitLimit,
    });
    await expect(
      port.reconcileInterrupted({
        operationId: orphan.operationId,
        authorizationId: orphan.authorizationId,
        reason: 'repeat',
      }),
    ).resolves.toMatchObject({ status: 'released' });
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
  return new FileTransactionalImageGenerationGovernance({
    ledgerPath,
    maxCostMinor: 100,
    quotaUnits: 20,
  });
}

async function temporaryLedgerPath() {
  const root = await mkdtemp(join(tmpdir(), 'design-governance-recovery-'));
  roots.push(root);
  return join(root, 'governance-ledger.json');
}
