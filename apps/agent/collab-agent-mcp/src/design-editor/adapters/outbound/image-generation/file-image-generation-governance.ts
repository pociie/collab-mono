import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import type {
  ImageGenerationGovernanceAuthorization,
  ImageGenerationGovernancePort,
  ImageGenerationGovernanceUnit,
} from '../../../design-image-generation-governance-port.js';

type ApprovedAuthorization = Extract<ImageGenerationGovernanceAuthorization, { approved: true }>;

interface GovernanceLedgerRecord {
  idempotencyKey: string;
  authorization: ApprovedAuthorization;
  status: 'reserved' | 'settled' | 'released';
  consumedUnits: number;
  criticConsumedUnits: number;
  observedUnitIds: Record<ImageGenerationGovernanceUnit, string[]>;
  authorizedAt: string;
  releaseReason?: string;
}

interface GovernanceLedger {
  schemaVersion: 'design-editor/image-generation-governance-ledger/v2';
  maxCostMinor: number;
  quotaUnits: number;
  criticQuotaUnits: number;
  records: Record<string, GovernanceLedgerRecord>;
}

interface LegacyGovernanceLedger {
  schemaVersion: 'design-editor/image-generation-governance-ledger/v1';
  maxCostMinor: number;
  quotaUnits: number;
  records: Record<
    string,
    Omit<GovernanceLedgerRecord, 'criticConsumedUnits' | 'observedUnitIds' | 'authorizedAt'> & {
      criticConsumedUnits?: never;
      observedUnitIds?: never;
      authorizedAt?: never;
    }
  >;
}

export class FileTransactionalImageGenerationGovernance implements ImageGenerationGovernancePort {
  private readonly lockPath: string;

  constructor(
    private readonly input: {
      ledgerPath: string;
      maxCostMinor: number;
      quotaUnits: number;
      criticQuotaUnits?: number;
      lockTimeoutMs?: number;
      staleLockMs?: number;
    },
  ) {
    if (!input.ledgerPath.trim()) throw new Error('governance ledger path is required');
    assertNonNegativeInteger(input.maxCostMinor, 'max cost');
    assertNonNegativeInteger(input.quotaUnits, 'quota');
    assertNonNegativeInteger(input.criticQuotaUnits ?? 0, 'critic quota');
    this.lockPath = `${input.ledgerPath}.lock`;
  }

  async authorize(
    input: Parameters<ImageGenerationGovernancePort['authorize']>[0],
  ): Promise<ImageGenerationGovernanceAuthorization> {
    return this.transaction<ImageGenerationGovernanceAuthorization>(ledger => {
      const existing = ledger.records[input.operationId];
      if (existing) {
        if (
          existing.idempotencyKey !== input.idempotencyKey ||
          !quoteMatches(existing.authorization, input)
        ) {
          return {
            value: {
              approved: false as const,
              reason: 'invalid-quote' as const,
              detail: `operation ${input.operationId} has a different governance identity or quote`,
            },
            changed: false,
          };
        }
        return { value: existing.authorization, changed: false };
      }
      const invalidQuote = validateQuote(input);
      if (invalidQuote) {
        return {
          value: {
            approved: false as const,
            reason: 'invalid-quote' as const,
            detail: invalidQuote,
          },
          changed: false,
        };
      }
      const authorizedMinorUnits = input.unitCostMinor * input.requestedUnitLimit;
      const criticAuthorizedMinorUnits = input.criticQuote
        ? input.criticQuote.unitCostMinor * input.criticQuote.requestedUnitLimit
        : 0;
      const totalAuthorizedMinorUnits = authorizedMinorUnits + criticAuthorizedMinorUnits;
      if (
        !Number.isSafeInteger(authorizedMinorUnits) ||
        !Number.isSafeInteger(criticAuthorizedMinorUnits) ||
        !Number.isSafeInteger(totalAuthorizedMinorUnits)
      ) {
        return {
          value: {
            approved: false as const,
            reason: 'invalid-quote' as const,
            detail: 'projected image generation cost is not a safe integer',
          },
          changed: false,
        };
      }
      const totals = ledgerTotals(ledger);
      if (
        totals.settledMinorUnits + totals.reservedMinorUnits + totalAuthorizedMinorUnits >
        ledger.maxCostMinor
      ) {
        return {
          value: {
            approved: false as const,
            reason: 'cost-ceiling-exceeded' as const,
            detail: `required=${totalAuthorizedMinorUnits}, available=${Math.max(
              0,
              ledger.maxCostMinor - totals.settledMinorUnits - totals.reservedMinorUnits,
            )}`,
          },
          changed: false,
        };
      }
      if (
        totals.consumedUnits + totals.reservedUnits + input.requestedUnitLimit >
        ledger.quotaUnits
      ) {
        return {
          value: {
            approved: false as const,
            reason: 'quota-insufficient' as const,
            detail: `required=${input.requestedUnitLimit}, available=${Math.max(
              0,
              ledger.quotaUnits - totals.consumedUnits - totals.reservedUnits,
            )}`,
          },
          changed: false,
        };
      }
      if (
        input.criticQuote &&
        totals.consumedCriticUnits +
          totals.reservedCriticUnits +
          input.criticQuote.requestedUnitLimit >
          ledger.criticQuotaUnits
      ) {
        return {
          value: {
            approved: false as const,
            reason: 'quota-insufficient' as const,
            detail: `critic-required=${
              input.criticQuote.requestedUnitLimit
            }, critic-available=${Math.max(
              0,
              ledger.criticQuotaUnits - totals.consumedCriticUnits - totals.reservedCriticUnits,
            )}`,
          },
          changed: false,
        };
      }
      const authorization: ApprovedAuthorization = {
        approved: true,
        authorizationId: `image-governance:${input.operationId}`,
        operationId: input.operationId,
        providerId: input.providerId,
        modelId: input.modelId,
        currency: input.currency,
        authorizedMinorUnits,
        unitLimit: input.requestedUnitLimit,
        unitCostMinor: input.unitCostMinor,
        ...(input.criticQuote
          ? {
              critic: {
                providerId: input.criticQuote.providerId,
                modelId: input.criticQuote.modelId,
                unitCostMinor: input.criticQuote.unitCostMinor,
                unitLimit: input.criticQuote.requestedUnitLimit,
                authorizedMinorUnits: criticAuthorizedMinorUnits,
              },
            }
          : {}),
      };
      ledger.records[input.operationId] = {
        idempotencyKey: input.idempotencyKey,
        authorization,
        status: 'reserved',
        consumedUnits: 0,
        criticConsumedUnits: 0,
        observedUnitIds: {
          'generator-candidate': [],
          'vision-critic-evaluation': [],
        },
        authorizedAt: new Date().toISOString(),
      };
      return { value: authorization, changed: true };
    });
  }

  async observeUnit(
    input: Parameters<ImageGenerationGovernancePort['observeUnit']>[0],
  ): Promise<'recorded' | 'replayed'> {
    return this.transaction(ledger => {
      const record = ledger.records[input.authorization.operationId];
      assertAuthorization(record, input.authorization);
      if (record.status !== 'reserved') {
        throw new Error('image generation governance authorization is not active');
      }
      const unitId = boundedUnitId(input.unitId);
      const ids = record.observedUnitIds[input.unit];
      if (ids.includes(unitId)) {
        return { value: 'replayed' as const, changed: false };
      }
      const limit =
        input.unit === 'generator-candidate'
          ? record.authorization.unitLimit
          : (record.authorization.critic?.unitLimit ?? 0);
      if (ids.length >= limit) {
        throw new Error(`image generation observed ${input.unit} exceeds authorized unit limit`);
      }
      ids.push(unitId);
      return { value: 'recorded' as const, changed: true };
    });
  }

  async settle(input: Parameters<ImageGenerationGovernancePort['settle']>[0]): Promise<void> {
    await this.transaction(ledger => {
      const record = ledger.records[input.authorization.operationId];
      assertAuthorization(record, input.authorization);
      if (record.status !== 'reserved') return { value: undefined, changed: false };
      assertNonNegativeInteger(input.consumedUnits, 'consumed units');
      if (input.consumedUnits > record.authorization.unitLimit) {
        throw new Error('image generation settlement exceeds authorized unit limit');
      }
      const criticConsumedUnits = input.criticConsumedUnits ?? 0;
      assertNonNegativeInteger(criticConsumedUnits, 'critic consumed units');
      if (criticConsumedUnits > (record.authorization.critic?.unitLimit ?? 0)) {
        throw new Error('image quality critic settlement exceeds authorized unit limit');
      }
      assertObservedSettlement(record, input.consumedUnits, criticConsumedUnits);
      record.status = 'settled';
      record.consumedUnits = input.consumedUnits;
      record.criticConsumedUnits = criticConsumedUnits;
      return { value: undefined, changed: true };
    });
  }

  async release(input: Parameters<ImageGenerationGovernancePort['release']>[0]): Promise<void> {
    await this.transaction(ledger => {
      const record = ledger.records[input.authorization.operationId];
      if (!record) return { value: undefined, changed: false };
      assertAuthorization(record, input.authorization);
      if (record.status !== 'reserved') return { value: undefined, changed: false };
      record.status = 'released';
      record.releaseReason = input.reason.slice(0, 600);
      return { value: undefined, changed: true };
    });
  }

  async reconcileInterrupted(
    input: Parameters<ImageGenerationGovernancePort['reconcileInterrupted']>[0],
  ) {
    return this.transaction(ledger => {
      const record = ledger.records[input.operationId];
      if (!record || record.authorization.authorizationId !== input.authorizationId) {
        throw new Error('unknown image generation governance authorization');
      }
      const changed = record.status === 'reserved';
      if (changed) {
        const observedGeneratorUnits = record.observedUnitIds['generator-candidate'].length;
        const observedCriticUnits = record.observedUnitIds['vision-critic-evaluation'].length;
        if (observedGeneratorUnits > 0 || observedCriticUnits > 0) {
          record.status = 'settled';
          record.consumedUnits = observedGeneratorUnits;
          record.criticConsumedUnits = observedCriticUnits;
        } else {
          record.status = 'released';
          record.releaseReason = input.reason.slice(0, 600);
        }
      }
      return {
        value:
          record.status === 'settled'
            ? {
                status: 'settled' as const,
                consumedUnits: record.consumedUnits,
                criticConsumedUnits: record.criticConsumedUnits,
                settledMinorUnits:
                  record.consumedUnits * record.authorization.unitCostMinor +
                  record.criticConsumedUnits * (record.authorization.critic?.unitCostMinor ?? 0),
                criticSettledMinorUnits:
                  record.criticConsumedUnits * (record.authorization.critic?.unitCostMinor ?? 0),
              }
            : {
                status: 'released' as const,
                consumedUnits: 0,
                criticConsumedUnits: 0,
                settledMinorUnits: 0,
                criticSettledMinorUnits: 0,
              },
        changed,
      };
    });
  }

  async reconcileOrphaned(
    input: Parameters<ImageGenerationGovernancePort['reconcileOrphaned']>[0],
  ): Promise<number> {
    const known = new Set(input.knownAuthorizationIds);
    const staleBefore = input.staleBefore.getTime();
    if (!Number.isFinite(staleBefore)) {
      throw new Error('image generation orphan reconciliation requires a valid stale-before time');
    }
    return this.transaction(ledger => {
      let reconciled = 0;
      for (const record of Object.values(ledger.records)) {
        if (
          record.status !== 'reserved' ||
          known.has(record.authorization.authorizationId) ||
          Date.parse(record.authorizedAt) > staleBefore
        ) {
          continue;
        }
        const observedGeneratorUnits = record.observedUnitIds['generator-candidate'].length;
        const observedCriticUnits = record.observedUnitIds['vision-critic-evaluation'].length;
        if (observedGeneratorUnits > 0 || observedCriticUnits > 0) {
          record.status = 'settled';
          record.consumedUnits = observedGeneratorUnits;
          record.criticConsumedUnits = observedCriticUnits;
        } else {
          record.status = 'released';
          record.releaseReason = input.reason.slice(0, 600);
        }
        reconciled += 1;
      }
      return { value: reconciled, changed: reconciled > 0 };
    });
  }

  async snapshot() {
    return this.transaction(ledger => ({
      value: {
        maxCostMinor: ledger.maxCostMinor,
        quotaUnits: ledger.quotaUnits,
        criticQuotaUnits: ledger.criticQuotaUnits,
        ...ledgerTotals(ledger),
      },
      changed: false,
    }));
  }

  private async transaction<T>(
    operation: (ledger: GovernanceLedger) => { value: T; changed: boolean },
  ): Promise<T> {
    await mkdir(dirname(this.input.ledgerPath), { recursive: true });
    await this.acquireLock();
    try {
      const ledger = await this.readLedger();
      const result = operation(ledger);
      if (result.changed) await this.writeLedger(ledger);
      return result.value;
    } finally {
      await rm(this.lockPath, { recursive: true, force: true });
    }
  }

  private async acquireLock() {
    const timeoutMs = this.input.lockTimeoutMs ?? 5_000;
    const staleLockMs = this.input.staleLockMs ?? 30_000;
    const deadline = Date.now() + timeoutMs;
    while (true) {
      try {
        await mkdir(this.lockPath);
        return;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
        const lock = await stat(this.lockPath).catch(() => undefined);
        if (lock && Date.now() - lock.mtimeMs > staleLockMs) {
          await rm(this.lockPath, { recursive: true, force: true });
          continue;
        }
        if (Date.now() >= deadline) {
          throw new Error(`timed out acquiring image governance ledger lock`);
        }
        await new Promise(resolve => setTimeout(resolve, 10));
      }
    }
  }

  private async readLedger(): Promise<GovernanceLedger> {
    try {
      const parsed = JSON.parse(await readFile(this.input.ledgerPath, 'utf8')) as
        | GovernanceLedger
        | LegacyGovernanceLedger;
      const ledger = migrateLedger(parsed, this.input.criticQuotaUnits ?? 0);
      if (
        ledger.maxCostMinor !== this.input.maxCostMinor ||
        ledger.quotaUnits !== this.input.quotaUnits ||
        ledger.criticQuotaUnits !== (this.input.criticQuotaUnits ?? 0) ||
        !ledger.records ||
        typeof ledger.records !== 'object'
      ) {
        throw new Error('image governance ledger configuration or schema mismatch');
      }
      return ledger;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      return {
        schemaVersion: 'design-editor/image-generation-governance-ledger/v2',
        maxCostMinor: this.input.maxCostMinor,
        quotaUnits: this.input.quotaUnits,
        criticQuotaUnits: this.input.criticQuotaUnits ?? 0,
        records: {},
      };
    }
  }

  private async writeLedger(ledger: GovernanceLedger) {
    const temporaryPath = `${this.input.ledgerPath}.${process.pid}.${randomUUID()}.tmp`;
    try {
      await writeFile(temporaryPath, `${JSON.stringify(ledger, null, 2)}\n`, 'utf8');
      await rename(temporaryPath, this.input.ledgerPath);
    } finally {
      await rm(temporaryPath, { force: true });
    }
  }
}

function validateQuote(
  input: Parameters<ImageGenerationGovernancePort['authorize']>[0],
): string | undefined {
  if (
    !input.operationId.trim() ||
    !input.idempotencyKey.trim() ||
    !input.providerId.trim() ||
    !input.modelId.trim() ||
    !input.currency.trim() ||
    !Number.isSafeInteger(input.unitCostMinor) ||
    input.unitCostMinor < 0 ||
    !Number.isSafeInteger(input.requestedUnitLimit) ||
    input.requestedUnitLimit < 1 ||
    (input.criticQuote !== undefined &&
      (!input.criticQuote.providerId.trim() ||
        !input.criticQuote.modelId.trim() ||
        !Number.isSafeInteger(input.criticQuote.unitCostMinor) ||
        input.criticQuote.unitCostMinor < 0 ||
        !Number.isSafeInteger(input.criticQuote.requestedUnitLimit) ||
        input.criticQuote.requestedUnitLimit < 1))
  ) {
    return 'governance quote fields must be bounded non-empty values';
  }
  return undefined;
}

function quoteMatches(
  authorization: ApprovedAuthorization,
  input: Parameters<ImageGenerationGovernancePort['authorize']>[0],
) {
  return (
    authorization.providerId === input.providerId &&
    authorization.modelId === input.modelId &&
    authorization.currency === input.currency &&
    authorization.unitCostMinor === input.unitCostMinor &&
    authorization.unitLimit === input.requestedUnitLimit &&
    criticQuoteMatches(authorization, input)
  );
}

function assertAuthorization(
  record: GovernanceLedgerRecord | undefined,
  authorization: ApprovedAuthorization,
): asserts record is GovernanceLedgerRecord {
  if (
    !record ||
    record.authorization.authorizationId !== authorization.authorizationId ||
    !quoteMatches(record.authorization, {
      operationId: authorization.operationId,
      idempotencyKey: record.idempotencyKey,
      providerId: authorization.providerId,
      modelId: authorization.modelId,
      currency: authorization.currency,
      unitCostMinor: authorization.unitCostMinor,
      requestedUnitLimit: authorization.unitLimit,
      ...(authorization.critic
        ? {
            criticQuote: {
              providerId: authorization.critic.providerId,
              modelId: authorization.critic.modelId,
              unitCostMinor: authorization.critic.unitCostMinor,
              requestedUnitLimit: authorization.critic.unitLimit,
            },
          }
        : {}),
    })
  ) {
    throw new Error('unknown image generation governance authorization');
  }
}

function ledgerTotals(ledger: GovernanceLedger) {
  let reservedMinorUnits = 0;
  let settledMinorUnits = 0;
  let reservedUnits = 0;
  let consumedUnits = 0;
  let reservedCriticUnits = 0;
  let consumedCriticUnits = 0;
  for (const record of Object.values(ledger.records)) {
    if (record.status === 'reserved') {
      reservedMinorUnits += authorizationTotal(record.authorization);
      reservedUnits += record.authorization.unitLimit;
      reservedCriticUnits += record.authorization.critic?.unitLimit ?? 0;
    }
    if (record.status === 'settled') {
      settledMinorUnits +=
        record.consumedUnits * record.authorization.unitCostMinor +
        record.criticConsumedUnits * (record.authorization.critic?.unitCostMinor ?? 0);
      consumedUnits += record.consumedUnits;
      consumedCriticUnits += record.criticConsumedUnits;
    }
  }
  return {
    reservedMinorUnits,
    settledMinorUnits,
    reservedUnits,
    consumedUnits,
    reservedCriticUnits,
    consumedCriticUnits,
  };
}

function criticQuoteMatches(
  authorization: ApprovedAuthorization,
  input: Parameters<ImageGenerationGovernancePort['authorize']>[0],
): boolean {
  if (!authorization.critic && !input.criticQuote) return true;
  if (!authorization.critic || !input.criticQuote) return false;
  return (
    authorization.critic.providerId === input.criticQuote.providerId &&
    authorization.critic.modelId === input.criticQuote.modelId &&
    authorization.critic.unitCostMinor === input.criticQuote.unitCostMinor &&
    authorization.critic.unitLimit === input.criticQuote.requestedUnitLimit
  );
}

function authorizationTotal(authorization: ApprovedAuthorization): number {
  return authorization.authorizedMinorUnits + (authorization.critic?.authorizedMinorUnits ?? 0);
}

function migrateLedger(
  ledger: GovernanceLedger | LegacyGovernanceLedger,
  criticQuotaUnits: number,
): GovernanceLedger {
  if (ledger.schemaVersion === 'design-editor/image-generation-governance-ledger/v2') {
    return ledger;
  }
  if (ledger.schemaVersion !== 'design-editor/image-generation-governance-ledger/v1') {
    throw new Error('image governance ledger configuration or schema mismatch');
  }
  return {
    schemaVersion: 'design-editor/image-generation-governance-ledger/v2',
    maxCostMinor: ledger.maxCostMinor,
    quotaUnits: ledger.quotaUnits,
    criticQuotaUnits,
    records: Object.fromEntries(
      Object.entries(ledger.records).map(([operationId, record]) => [
        operationId,
        {
          ...record,
          criticConsumedUnits: 0,
          observedUnitIds: {
            'generator-candidate': [],
            'vision-critic-evaluation': [],
          },
          authorizedAt: new Date(0).toISOString(),
        },
      ]),
    ),
  };
}

function boundedUnitId(unitId: string): string {
  const normalized = unitId.trim();
  if (!normalized || normalized.length > 240) {
    throw new Error('image generation governance unit id must contain 1-240 characters');
  }
  return normalized;
}

function assertObservedSettlement(
  record: GovernanceLedgerRecord,
  consumedUnits: number,
  criticConsumedUnits: number,
): void {
  const observedGenerator = record.observedUnitIds['generator-candidate'].length;
  const observedCritic = record.observedUnitIds['vision-critic-evaluation'].length;
  if (
    (observedGenerator > 0 && observedGenerator !== consumedUnits) ||
    (observedCritic > 0 && observedCritic !== criticConsumedUnits)
  ) {
    throw new Error('image generation settlement does not match journaled observed units');
  }
}

function assertNonNegativeInteger(value: number, label: string) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(`image generation governance ${label} must be a non-negative safe integer`);
  }
}
