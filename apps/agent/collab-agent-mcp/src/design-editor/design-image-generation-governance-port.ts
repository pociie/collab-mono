export interface ImageGenerationGovernanceCriticQuote {
  providerId: string;
  modelId: string;
  unitCostMinor: number;
  requestedUnitLimit: number;
}

export interface ImageGenerationGovernanceCriticAuthorization {
  providerId: string;
  modelId: string;
  unitCostMinor: number;
  unitLimit: number;
  authorizedMinorUnits: number;
}

export type ImageGenerationGovernanceUnit = 'generator-candidate' | 'vision-critic-evaluation';

export type ImageGenerationGovernanceAuthorization =
  | {
      approved: true;
      authorizationId: string;
      operationId: string;
      providerId: string;
      modelId: string;
      currency: string;
      authorizedMinorUnits: number;
      unitLimit: number;
      unitCostMinor: number;
      critic?: ImageGenerationGovernanceCriticAuthorization;
    }
  | {
      approved: false;
      reason: 'cost-ceiling-exceeded' | 'quota-insufficient' | 'invalid-quote';
      detail: string;
    };

export interface ImageGenerationGovernanceSettlement {
  status: 'settled' | 'released';
  consumedUnits: number;
  criticConsumedUnits: number;
  settledMinorUnits: number;
  criticSettledMinorUnits: number;
}

export interface ImageGenerationGovernanceSnapshot {
  maxCostMinor: number;
  quotaUnits: number;
  criticQuotaUnits: number;
  reservedMinorUnits: number;
  settledMinorUnits: number;
  reservedUnits: number;
  consumedUnits: number;
  reservedCriticUnits: number;
  consumedCriticUnits: number;
}

export interface ImageGenerationGovernancePort {
  authorize(input: {
    operationId: string;
    idempotencyKey: string;
    providerId: string;
    modelId: string;
    currency: string;
    unitCostMinor: number;
    requestedUnitLimit: number;
    criticQuote?: ImageGenerationGovernanceCriticQuote;
  }): Promise<ImageGenerationGovernanceAuthorization>;
  settle(input: {
    authorization: Extract<ImageGenerationGovernanceAuthorization, { approved: true }>;
    consumedUnits: number;
    criticConsumedUnits?: number;
  }): Promise<void>;
  observeUnit(input: {
    authorization: Extract<ImageGenerationGovernanceAuthorization, { approved: true }>;
    unit: ImageGenerationGovernanceUnit;
    unitId: string;
  }): Promise<'recorded' | 'replayed'>;
  release(input: {
    authorization: Extract<ImageGenerationGovernanceAuthorization, { approved: true }>;
    reason: string;
  }): Promise<void>;
  reconcileInterrupted(input: {
    operationId: string;
    authorizationId: string;
    reason: string;
  }): Promise<ImageGenerationGovernanceSettlement>;
  reconcileOrphaned(input: {
    knownAuthorizationIds: readonly string[];
    staleBefore: Date;
    reason: string;
  }): Promise<number>;
  snapshot?(): Promise<ImageGenerationGovernanceSnapshot> | ImageGenerationGovernanceSnapshot;
}

/**
 * Process-local bounded ledger for composition tests and single-runtime deployments.
 *
 * Durable operation provenance remains in the image operation store. Multi-process
 * deployments should provide a transactional implementation of the same port.
 */
export class InMemoryBoundedImageGenerationGovernance implements ImageGenerationGovernancePort {
  private readonly authorizations = new Map<
    string,
    {
      idempotencyKey: string;
      authorization: Extract<ImageGenerationGovernanceAuthorization, { approved: true }>;
      status: 'reserved' | 'settled' | 'released';
      consumedUnits: number;
      criticConsumedUnits: number;
      observedUnitIds: Record<ImageGenerationGovernanceUnit, Set<string>>;
      authorizedAt: Date;
    }
  >();
  private reservedMinorUnits = 0;
  private settledMinorUnits = 0;
  private reservedUnits = 0;
  private consumedUnits = 0;
  private reservedCriticUnits = 0;
  private consumedCriticUnits = 0;

  constructor(
    private readonly limits: {
      maxCostMinor: number;
      quotaUnits: number;
      criticQuotaUnits?: number;
    },
  ) {
    assertNonNegativeInteger(limits.maxCostMinor, 'max cost');
    assertNonNegativeInteger(limits.quotaUnits, 'quota');
    assertNonNegativeInteger(limits.criticQuotaUnits ?? 0, 'critic quota');
  }

  async authorize(
    input: Parameters<ImageGenerationGovernancePort['authorize']>[0],
  ): Promise<ImageGenerationGovernanceAuthorization> {
    const existing = this.authorizations.get(input.operationId);
    if (existing) {
      if (existing.idempotencyKey !== input.idempotencyKey) {
        return {
          approved: false,
          reason: 'invalid-quote',
          detail: `operation ${input.operationId} has a different governance idempotency key`,
        };
      }
      return existing.authorization;
    }
    if (
      !input.operationId.trim() ||
      !input.providerId.trim() ||
      !input.modelId.trim() ||
      !input.currency.trim() ||
      !Number.isSafeInteger(input.unitCostMinor) ||
      input.unitCostMinor < 0 ||
      !Number.isSafeInteger(input.requestedUnitLimit) ||
      input.requestedUnitLimit < 1 ||
      (input.criticQuote !== undefined && !validCriticQuote(input.criticQuote))
    ) {
      return {
        approved: false,
        reason: 'invalid-quote',
        detail: 'governance quote fields must be bounded non-empty values',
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
        approved: false,
        reason: 'invalid-quote',
        detail: 'projected image generation cost is not a safe integer',
      };
    }
    if (
      this.settledMinorUnits + this.reservedMinorUnits + totalAuthorizedMinorUnits >
      this.limits.maxCostMinor
    ) {
      return {
        approved: false,
        reason: 'cost-ceiling-exceeded',
        detail: `required=${totalAuthorizedMinorUnits}, available=${Math.max(
          0,
          this.limits.maxCostMinor - this.settledMinorUnits - this.reservedMinorUnits,
        )}`,
      };
    }
    if (
      this.consumedUnits + this.reservedUnits + input.requestedUnitLimit >
      this.limits.quotaUnits
    ) {
      return {
        approved: false,
        reason: 'quota-insufficient',
        detail: `required=${input.requestedUnitLimit}, available=${Math.max(
          0,
          this.limits.quotaUnits - this.consumedUnits - this.reservedUnits,
        )}`,
      };
    }
    if (
      input.criticQuote &&
      this.consumedCriticUnits + this.reservedCriticUnits + input.criticQuote.requestedUnitLimit >
        (this.limits.criticQuotaUnits ?? 0)
    ) {
      return {
        approved: false,
        reason: 'quota-insufficient',
        detail: `critic-required=${
          input.criticQuote.requestedUnitLimit
        }, critic-available=${Math.max(
          0,
          (this.limits.criticQuotaUnits ?? 0) - this.consumedCriticUnits - this.reservedCriticUnits,
        )}`,
      };
    }

    const authorization: Extract<ImageGenerationGovernanceAuthorization, { approved: true }> = {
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
    this.reservedMinorUnits += totalAuthorizedMinorUnits;
    this.reservedUnits += input.requestedUnitLimit;
    this.reservedCriticUnits += input.criticQuote?.requestedUnitLimit ?? 0;
    this.authorizations.set(input.operationId, {
      idempotencyKey: input.idempotencyKey,
      authorization,
      status: 'reserved',
      consumedUnits: 0,
      criticConsumedUnits: 0,
      observedUnitIds: {
        'generator-candidate': new Set(),
        'vision-critic-evaluation': new Set(),
      },
      authorizedAt: new Date(),
    });
    return authorization;
  }

  async observeUnit(
    input: Parameters<ImageGenerationGovernancePort['observeUnit']>[0],
  ): Promise<'recorded' | 'replayed'> {
    const record = this.authorizations.get(input.authorization.operationId);
    if (
      !record ||
      record.authorization.authorizationId !== input.authorization.authorizationId ||
      record.status !== 'reserved'
    ) {
      throw new Error('unknown or inactive image generation governance authorization');
    }
    const unitId = boundedUnitId(input.unitId);
    const ids = record.observedUnitIds[input.unit];
    if (ids.has(unitId)) return 'replayed';
    const limit =
      input.unit === 'generator-candidate'
        ? record.authorization.unitLimit
        : (record.authorization.critic?.unitLimit ?? 0);
    if (ids.size >= limit) {
      throw new Error(`image generation observed ${input.unit} exceeds authorized unit limit`);
    }
    ids.add(unitId);
    return 'recorded';
  }

  async settle(input: Parameters<ImageGenerationGovernancePort['settle']>[0]): Promise<void> {
    const record = this.authorizations.get(input.authorization.operationId);
    if (!record || record.authorization.authorizationId !== input.authorization.authorizationId) {
      throw new Error('unknown image generation governance authorization');
    }
    if (record.status !== 'reserved') return;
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
    this.reservedMinorUnits -= authorizationTotal(record.authorization);
    this.reservedUnits -= record.authorization.unitLimit;
    this.reservedCriticUnits -= record.authorization.critic?.unitLimit ?? 0;
    this.settledMinorUnits +=
      input.consumedUnits * record.authorization.unitCostMinor +
      criticConsumedUnits * (record.authorization.critic?.unitCostMinor ?? 0);
    this.consumedUnits += input.consumedUnits;
    this.consumedCriticUnits += criticConsumedUnits;
    record.status = 'settled';
    record.consumedUnits = input.consumedUnits;
    record.criticConsumedUnits = criticConsumedUnits;
  }

  async release(input: Parameters<ImageGenerationGovernancePort['release']>[0]): Promise<void> {
    const record = this.authorizations.get(input.authorization.operationId);
    if (!record || record.status !== 'reserved') return;
    this.reservedMinorUnits -= authorizationTotal(record.authorization);
    this.reservedUnits -= record.authorization.unitLimit;
    this.reservedCriticUnits -= record.authorization.critic?.unitLimit ?? 0;
    record.status = 'released';
  }

  async reconcileInterrupted(
    input: Parameters<ImageGenerationGovernancePort['reconcileInterrupted']>[0],
  ): Promise<ImageGenerationGovernanceSettlement> {
    const record = this.authorizations.get(input.operationId);
    if (!record || record.authorization.authorizationId !== input.authorizationId) {
      throw new Error('unknown image generation governance authorization');
    }
    if (record.status === 'reserved') {
      const observedGeneratorUnits = record.observedUnitIds['generator-candidate'].size;
      const observedCriticUnits = record.observedUnitIds['vision-critic-evaluation'].size;
      this.reservedMinorUnits -= authorizationTotal(record.authorization);
      this.reservedUnits -= record.authorization.unitLimit;
      this.reservedCriticUnits -= record.authorization.critic?.unitLimit ?? 0;
      if (observedGeneratorUnits > 0 || observedCriticUnits > 0) {
        record.status = 'settled';
        record.consumedUnits = observedGeneratorUnits;
        record.criticConsumedUnits = observedCriticUnits;
        this.settledMinorUnits +=
          observedGeneratorUnits * record.authorization.unitCostMinor +
          observedCriticUnits * (record.authorization.critic?.unitCostMinor ?? 0);
        this.consumedUnits += observedGeneratorUnits;
        this.consumedCriticUnits += observedCriticUnits;
      } else {
        record.status = 'released';
      }
    }
    return record.status === 'settled'
      ? {
          status: 'settled',
          consumedUnits: record.consumedUnits,
          criticConsumedUnits: record.criticConsumedUnits,
          settledMinorUnits:
            record.consumedUnits * record.authorization.unitCostMinor +
            record.criticConsumedUnits * (record.authorization.critic?.unitCostMinor ?? 0),
          criticSettledMinorUnits:
            record.criticConsumedUnits * (record.authorization.critic?.unitCostMinor ?? 0),
        }
      : {
          status: 'released',
          consumedUnits: 0,
          criticConsumedUnits: 0,
          settledMinorUnits: 0,
          criticSettledMinorUnits: 0,
        };
  }

  async reconcileOrphaned(
    input: Parameters<ImageGenerationGovernancePort['reconcileOrphaned']>[0],
  ): Promise<number> {
    const known = new Set(input.knownAuthorizationIds);
    const staleBefore = input.staleBefore.getTime();
    if (!Number.isFinite(staleBefore)) {
      throw new Error('image generation orphan reconciliation requires a valid stale-before time');
    }
    let reconciled = 0;
    for (const record of this.authorizations.values()) {
      if (
        record.status !== 'reserved' ||
        known.has(record.authorization.authorizationId) ||
        record.authorizedAt.getTime() > staleBefore
      ) {
        continue;
      }
      await this.reconcileInterrupted({
        operationId: record.authorization.operationId,
        authorizationId: record.authorization.authorizationId,
        reason: input.reason,
      });
      reconciled += 1;
    }
    return reconciled;
  }

  snapshot() {
    return {
      maxCostMinor: this.limits.maxCostMinor,
      quotaUnits: this.limits.quotaUnits,
      criticQuotaUnits: this.limits.criticQuotaUnits ?? 0,
      reservedMinorUnits: this.reservedMinorUnits,
      settledMinorUnits: this.settledMinorUnits,
      reservedUnits: this.reservedUnits,
      consumedUnits: this.consumedUnits,
      reservedCriticUnits: this.reservedCriticUnits,
      consumedCriticUnits: this.consumedCriticUnits,
    };
  }
}

function validCriticQuote(quote: ImageGenerationGovernanceCriticQuote): boolean {
  return (
    Boolean(quote.providerId.trim()) &&
    Boolean(quote.modelId.trim()) &&
    Number.isSafeInteger(quote.unitCostMinor) &&
    quote.unitCostMinor >= 0 &&
    Number.isSafeInteger(quote.requestedUnitLimit) &&
    quote.requestedUnitLimit >= 1
  );
}

function authorizationTotal(
  authorization: Extract<ImageGenerationGovernanceAuthorization, { approved: true }>,
): number {
  return authorization.authorizedMinorUnits + (authorization.critic?.authorizedMinorUnits ?? 0);
}

function boundedUnitId(unitId: string): string {
  const normalized = unitId.trim();
  if (!normalized || normalized.length > 240) {
    throw new Error('image generation governance unit id must contain 1-240 characters');
  }
  return normalized;
}

function assertObservedSettlement(
  record: {
    observedUnitIds: Record<ImageGenerationGovernanceUnit, Set<string>>;
  },
  consumedUnits: number,
  criticConsumedUnits: number,
): void {
  const observedGenerator = record.observedUnitIds['generator-candidate'].size;
  const observedCritic = record.observedUnitIds['vision-critic-evaluation'].size;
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
