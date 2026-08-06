import type { ContextEvidenceContinuationCommand } from '../../../../../domain/coordination/index.js';
import type { OrchestratorRun } from '../../../../../domain/prompt-run/index.js';
import type { SubmittedPromptRequest } from '../../../../ports/inbound/prompt-submission-use-case-ports.js';
import type {
  PromptRunShadowModeAttemptCancellation,
  PromptRunShadowModeClaimedPrincipal,
  PromptRunShadowModeContinuationCorrelation,
  PromptRunShadowModeReservationChallenge,
  PromptRunShadowModeRunCancellationChallengeIssuer,
  PromptRunShadowModePreparedSuccessorReceipt,
  PromptRunShadowModeTransitionReceipt,
} from '../../../../ports/outbound/run/prompt-run-shadow-mode-binding-registry.js';
import type {
  PromptRunShadowModeReservedContinuationClaim,
  PromptRunShadowModeReservedContinuationClaimFacts,
  PromptRunShadowModeReservedContinuationClaimResult,
} from '../lifetime/prompt-run-shadow-mode-binding-lifetime-owner.js';
import type { PromptRunShadowModeFreshContinuationDerivation } from '../readiness/prompt-run-shadow-mode-readiness.js';
import type { PromptRunShadowModeTransitionAuthorizer } from '../readiness/prompt-run-shadow-mode-transition-authorizer.js';
import type { PromptRunShadowModePreparedSuccessorProof } from './prompt-run-shadow-mode-prepared-successor.js';

declare const promptRunShadowModeReservedSubmissionCarrierBrand: unique symbol;

/** Empty process-local carrier. It is deliberately not a request or public DTO field. */
export interface PromptRunShadowModeReservedSubmissionCarrier {
  readonly [promptRunShadowModeReservedSubmissionCarrierBrand]: true;
}

export type PromptRunShadowModeContinuationTransferReady =
  | { readonly lane: 'ordinary' }
  | {
      readonly lane: 'reserved';
      readonly carrier: PromptRunShadowModeReservedSubmissionCarrier;
    };

export interface PromptRunShadowModeReservedSubmissionFacts {
  readonly reservationClaim: PromptRunShadowModeReservedContinuationClaim;
  readonly preparedReceipt: PromptRunShadowModePreparedSuccessorReceipt;
  readonly correlation: PromptRunShadowModeContinuationCorrelation;
  readonly expiresAt: number;
}

export type PromptRunShadowModeReservedSubmissionClaimResult<T> =
  | { readonly status: 'claimed'; readonly value: T }
  | { readonly status: 'denied' };

interface ReservedContinuationClaimRole {
  reserveForContinuation(input: {
    readonly command: ContextEvidenceContinuationCommand;
    readonly connectionId: string;
  }): unknown;
  claimReservedContinuation<T>(input: {
    readonly command: ContextEvidenceContinuationCommand;
    readonly connectionId: string;
    readonly accept: (facts: PromptRunShadowModeReservedContinuationClaimFacts) => T;
  }): PromptRunShadowModeReservedContinuationClaimResult<T>;
  consumeReservedContinuation(input: {
    readonly claim: PromptRunShadowModeReservedContinuationClaim;
    readonly correlation: PromptRunShadowModeContinuationCorrelation;
    readonly successorOrchestratorRunId: string;
    readonly authorize: (
      reservation: PromptRunShadowModeReservationChallenge,
    ) => PromptRunShadowModeTransitionReceipt;
  }): unknown;
  abandonReservedContinuation(input: {
    readonly claim: PromptRunShadowModeReservedContinuationClaim;
  }): unknown;
}

interface PreparedSuccessorReadyRole {
  issueFromReady(input: {
    readonly command: ContextEvidenceContinuationCommand;
    readonly request: SubmittedPromptRequest;
    readonly claimedPrincipal: PromptRunShadowModeClaimedPrincipal;
  }): PromptRunShadowModePreparedSuccessorProof | undefined;
}

interface PrepareReadyInput {
  readonly command: ContextEvidenceContinuationCommand;
  readonly request: SubmittedPromptRequest;
  readonly connectionId: string;
}

interface ClaimForSubmissionInput<T> {
  readonly carrier: PromptRunShadowModeReservedSubmissionCarrier;
  readonly request: SubmittedPromptRequest;
  readonly connectionId: string;
  readonly accept: (facts: PromptRunShadowModeReservedSubmissionFacts) => T;
}

interface TransferAfterPersistenceInput {
  readonly facts: PromptRunShadowModeReservedSubmissionFacts;
  readonly freshDerivation: PromptRunShadowModeFreshContinuationDerivation;
  readonly persistedSuccessor: OrchestratorRun;
}

interface ValidPreparedProof {
  readonly reservationClaim: PromptRunShadowModeReservedContinuationClaim;
  readonly preparedReceipt: PromptRunShadowModePreparedSuccessorReceipt;
  readonly correlation: PromptRunShadowModeContinuationCorrelation;
}

interface CarrierRecord {
  readonly command: ContextEvidenceContinuationCommand;
  readonly request: SubmittedPromptRequest;
  readonly requestSnapshot: string;
  readonly connectionId: string;
  readonly proof: ValidPreparedProof;
  readonly expiresAt: number;
}

interface PreparedClaimValue {
  readonly requestSnapshot?: string;
  readonly proof?: ValidPreparedProof;
  readonly ownerExpiresAt?: number;
}

const DEFAULT_CARRIER_CAPACITY = 256;
const DEFAULT_CARRIER_TTL_MS = 60_000;
const MAX_CARRIER_CAPACITY = 4_096;
const MAX_CARRIER_TTL_MS = 60_000;
const MAX_REQUEST_SNAPSHOT_NODES = 20_000;
const MAX_REQUEST_SNAPSHOT_DEPTH = 64;
const MAX_REQUEST_SNAPSHOT_TEXT_CODE_UNITS = 262_144;
const MAX_REQUEST_SNAPSHOT_SERIALIZED_CODE_UNITS = 2_097_152;

const ordinaryReady = Object.freeze({ lane: 'ordinary' as const });
const deniedClaim = Object.freeze({ status: 'denied' as const });

/**
 * Application-private bridge from an exact continuation-ready object through synchronous
 * proof authorization and binding transfer. It never grants execution authority itself.
 */
export class PromptRunShadowModeContinuationTransferCoordinator {
  private readonly liveCarriers = new Map<
    PromptRunShadowModeReservedSubmissionCarrier,
    CarrierRecord
  >();
  private readonly suppressionTombstones = new WeakSet<SubmittedPromptRequest>();
  private readonly activeClaims = new WeakSet<PromptRunShadowModeReservedSubmissionCarrier>();
  private readonly reenteredClaims = new WeakSet<PromptRunShadowModeReservedSubmissionCarrier>();

  constructor(
    private readonly lifetimeOwner: ReservedContinuationClaimRole,
    private readonly preparedOwner: PreparedSuccessorReadyRole,
    private readonly runCancellationChallengeIssuer: PromptRunShadowModeRunCancellationChallengeIssuer,
    private readonly transitionAuthorizer: PromptRunShadowModeTransitionAuthorizer,
    private readonly capacity = DEFAULT_CARRIER_CAPACITY,
    private readonly carrierTtlMs = DEFAULT_CARRIER_TTL_MS,
    private readonly now: () => number = Date.now,
  ) {
    if (!isSafeIntegerWithin(capacity, 1, MAX_CARRIER_CAPACITY)) {
      throw new Error('shadow continuation transfer capacity invalid');
    }
    if (!isSafeIntegerWithin(carrierTtlMs, 1, MAX_CARRIER_TTL_MS)) {
      throw new Error('shadow continuation transfer ttl invalid');
    }
    if (typeof now !== 'function') {
      throw new Error('shadow continuation transfer clock invalid');
    }
    if (typeof lifetimeOwner?.claimReservedContinuation !== 'function') {
      throw new Error('shadow continuation transfer lifetime owner invalid');
    }
    if (typeof preparedOwner?.issueFromReady !== 'function') {
      throw new Error('shadow continuation transfer prepared owner invalid');
    }
    if (typeof lifetimeOwner?.consumeReservedContinuation !== 'function') {
      throw new Error('shadow continuation transfer lifetime consume invalid');
    }
    if (typeof lifetimeOwner?.abandonReservedContinuation !== 'function') {
      throw new Error('shadow continuation transfer lifetime abandon invalid');
    }
    if (typeof runCancellationChallengeIssuer?.issue !== 'function') {
      throw new Error('shadow continuation transfer cancellation issuer invalid');
    }
    if (typeof transitionAuthorizer?.authorize !== 'function') {
      throw new Error('shadow continuation transfer authorizer invalid');
    }
  }

  /** Negotiation-facing facet on the same singleton that later owns ready/submission transfer. */
  reserve(input: {
    readonly command: ContextEvidenceContinuationCommand;
    readonly connectionId: string;
  }): unknown {
    return this.lifetimeOwner.reserveForContinuation(input);
  }

  prepareReady(input: PrepareReadyInput): PromptRunShadowModeContinuationTransferReady {
    let command: ContextEvidenceContinuationCommand;
    let request: SubmittedPromptRequest;
    let connectionId: string;
    let now: number;
    try {
      exactObject(input, ['command', 'request', 'connectionId']);
      command = objectIdentity(input.command, 'command');
      request = objectIdentity(input.request, 'request');
      connectionId = stableRef(input.connectionId, 'connection');
      now = safeNow(this.now());
    } catch {
      return this.untrackedSuppression(input);
    }

    this.sweepExpired(now);
    if (this.suppressionTombstones.has(request)) {
      return this.reserveSuppressionOnly(request);
    }

    let claimResult: PromptRunShadowModeReservedContinuationClaimResult<PreparedClaimValue>;
    try {
      claimResult = this.lifetimeOwner.claimReservedContinuation({
        command,
        connectionId,
        accept: facts => this.prepareClaimValue(command, request, facts),
      });
    } catch {
      this.suppressionTombstones.add(request);
      return this.reserveSuppressionOnly(request);
    }

    if (!isObject(claimResult)) {
      this.suppressionTombstones.add(request);
      return this.reserveSuppressionOnly(request);
    }
    if (claimResult.status === 'ordinary_unreserved') return ordinaryReady;

    this.suppressionTombstones.add(request);
    if (claimResult.status !== 'reserved_claimed') {
      return this.reserveSuppressionOnly(request);
    }

    const value = claimResult.value;
    const preparedValue = validPreparedClaimValue(value) ? value : undefined;
    const requestSnapshot = preparedValue?.requestSnapshot;
    const proof = preparedValue?.proof;
    const ownerExpiry = safeOwnerExpiry(preparedValue?.ownerExpiresAt);
    if (requestSnapshot === undefined || proof === undefined || ownerExpiry === undefined) {
      return this.untrackedSuppression({ request });
    }
    let expiresAt: number;
    try {
      expiresAt = boundedExpiry(now, this.carrierTtlMs, ownerExpiry);
    } catch {
      return this.untrackedSuppression({ request });
    }
    return this.reserveCarrier({
      command,
      request,
      requestSnapshot,
      connectionId,
      proof,
      expiresAt,
    });
  }

  claimForSubmission<T>(
    input: ClaimForSubmissionInput<T>,
  ): PromptRunShadowModeReservedSubmissionClaimResult<T> {
    let carrier: PromptRunShadowModeReservedSubmissionCarrier;
    let request: SubmittedPromptRequest;
    try {
      exactObject(input, ['carrier', 'request', 'connectionId', 'accept']);
      carrier = objectIdentity(input.carrier, 'carrier');
      request = objectIdentity(input.request, 'request');
    } catch {
      return deniedClaim;
    }

    const record = this.liveCarriers.get(carrier);
    if (record === undefined) {
      if (this.activeClaims.has(carrier)) this.reenteredClaims.add(carrier);
      return deniedClaim;
    }
    if (record.request !== request) return deniedClaim;

    // An exact-request attempt is one-shot even when reconnect or mutation makes it invalid.
    // A foreign object cannot burn the rightful carrier.
    this.liveCarriers.delete(carrier);
    this.suppressionTombstones.add(request);
    let connectionId: string;
    let accept: ClaimForSubmissionInput<T>['accept'];
    let now: number;
    try {
      connectionId = stableRef(input.connectionId, 'connection');
      if (typeof input.accept !== 'function') {
        throw new Error('shadow continuation transfer acceptor invalid');
      }
      accept = input.accept;
      now = safeNow(this.now());
    } catch {
      return deniedClaim;
    }
    this.sweepExpired(now);
    if (
      record.connectionId !== connectionId ||
      record.expiresAt <= now ||
      !matchesSnapshot(request, record.requestSnapshot)
    ) {
      return deniedClaim;
    }

    const facts = Object.freeze({
      reservationClaim: record.proof.reservationClaim,
      preparedReceipt: record.proof.preparedReceipt,
      correlation: record.proof.correlation,
      expiresAt: record.expiresAt,
    });
    this.activeClaims.add(carrier);
    try {
      const value = accept(facts);
      if (isPromiseLike(value) || this.reenteredClaims.has(carrier)) return deniedClaim;
      return Object.freeze({ status: 'claimed' as const, value });
    } catch {
      return deniedClaim;
    } finally {
      this.activeClaims.delete(carrier);
      this.reenteredClaims.delete(carrier);
    }
  }

  transferAfterPersistence(
    input: TransferAfterPersistenceInput,
  ): PromptRunShadowModeAttemptCancellation | undefined {
    let claimedFacts: PromptRunShadowModeReservedSubmissionFacts;
    let freshDerivation: PromptRunShadowModeFreshContinuationDerivation;
    let persistedSuccessor: OrchestratorRun;
    try {
      exactObject(input, ['facts', 'freshDerivation', 'persistedSuccessor']);
      claimedFacts = claimedSubmissionFacts(input.facts);
      freshDerivation = freshContinuationDerivation(input.freshDerivation);
      persistedSuccessor = objectIdentity(input.persistedSuccessor, 'persisted successor');
      const cancellation = this.runCancellationChallengeIssuer.issue({
        generation: freshDerivation.generation,
        correlation: claimedFacts.correlation,
        persistedSuccessor,
      });
      const consumed = this.lifetimeOwner.consumeReservedContinuation({
        claim: claimedFacts.reservationClaim,
        correlation: claimedFacts.correlation,
        successorOrchestratorRunId: persistedSuccessor.id,
        authorize: reservation =>
          this.transitionAuthorizer.authorize({
            derivation: freshDerivation.receipt,
            reservation,
            cancellation,
          }),
      });
      const attemptCancellation = completedAttemptCancellation(consumed);
      if (attemptCancellation !== undefined) return attemptCancellation;
    } catch {
      // Every private proof/authorization/consume failure leaves the successor unbound.
    }
    this.abandonReservedContinuation(
      directClaimedFacts(input) as PromptRunShadowModeReservedSubmissionFacts,
    );
    return undefined;
  }

  abandonReservedContinuation(facts: PromptRunShadowModeReservedSubmissionFacts): void {
    try {
      const claimedFacts = claimedSubmissionFacts(facts);
      this.lifetimeOwner.abandonReservedContinuation({
        claim: claimedFacts.reservationClaim,
      });
    } catch {
      // Bounded private cleanup cannot alter the effective continuation path.
    }
  }

  private prepareClaimValue(
    command: ContextEvidenceContinuationCommand,
    request: SubmittedPromptRequest,
    facts: PromptRunShadowModeReservedContinuationClaimFacts,
  ): PreparedClaimValue {
    let requestSnapshot: string | undefined;
    let proof: ValidPreparedProof | undefined;
    try {
      requestSnapshot = snapshotRequest(request);
      const prepared = this.preparedOwner.issueFromReady({
        command,
        request,
        claimedPrincipal: facts.claimedPrincipal,
      });
      proof = validatePreparedProof(prepared, command, request, facts);
    } catch {
      // A private proof failure selects suppression-only; it never restores the ordinary lane.
    }
    return Object.freeze({
      ...(requestSnapshot === undefined ? {} : { requestSnapshot }),
      ...(proof === undefined ? {} : { proof }),
      ...(safeOwnerExpiry(facts.expiresAt) === undefined
        ? {}
        : { ownerExpiresAt: facts.expiresAt }),
    });
  }

  private reserveSuppressionOnly(
    request: SubmittedPromptRequest,
  ): PromptRunShadowModeContinuationTransferReady {
    // A suppression carrier grants no authority, so retaining it would only let denial/replay
    // churn evict a legitimate bounded proof carrier.
    return this.untrackedSuppression({ request });
  }

  private reserveCarrier(record: CarrierRecord): PromptRunShadowModeContinuationTransferReady {
    while (this.liveCarriers.size >= this.capacity) {
      const oldest = this.liveCarriers.keys().next().value;
      if (oldest === undefined) break;
      this.liveCarriers.delete(oldest);
    }
    const carrier = Object.freeze({}) as PromptRunShadowModeReservedSubmissionCarrier;
    this.liveCarriers.set(carrier, Object.freeze(record));
    return Object.freeze({ lane: 'reserved' as const, carrier });
  }

  private untrackedSuppression(input: unknown): PromptRunShadowModeContinuationTransferReady {
    const request = directDataProperty(input, 'request');
    if (isObject(request)) {
      this.suppressionTombstones.add(request as unknown as SubmittedPromptRequest);
    }
    return Object.freeze({
      lane: 'reserved' as const,
      carrier: Object.freeze({}) as PromptRunShadowModeReservedSubmissionCarrier,
    });
  }

  private sweepExpired(now: number): void {
    for (const [carrier, record] of this.liveCarriers) {
      if (record.expiresAt <= now) this.liveCarriers.delete(carrier);
    }
  }
}

function validatePreparedProof(
  proof: PromptRunShadowModePreparedSuccessorProof | undefined,
  command: ContextEvidenceContinuationCommand,
  request: SubmittedPromptRequest,
  facts: PromptRunShadowModeReservedContinuationClaimFacts,
): ValidPreparedProof | undefined {
  if (proof === undefined || !isObject(proof) || !Object.isFrozen(proof)) return undefined;
  try {
    exactObject(proof, ['receipt', 'correlation']);
    opaqueIdentity(proof.receipt, 'prepared receipt');
    opaqueIdentity(facts.claim, 'reservation claim');
    exactObject(
      proof.correlation,
      [
        'originalRequestRefId',
        'successorRequestRefId',
        'claimedPrincipal',
        'coordinationId',
        'originalOrchestratorRunId',
        'subAgentRunId',
      ],
      ['successorTaskRefId'],
    );
    exactObject(proof.correlation.claimedPrincipal, [
      'connectionId',
      'claimedTeamId',
      'claimedUserId',
    ]);
    const expectedTaskRefId = request.taskRef?.id;
    if (
      proof.correlation.originalRequestRefId !== command.requestRefId ||
      proof.correlation.successorRequestRefId !== request.requestRef.id ||
      !sameOptionalProperty(proof.correlation, 'successorTaskRefId', expectedTaskRefId) ||
      !sameOptionalProperty(facts, 'taskRefId', expectedTaskRefId) ||
      facts.requestRefId !== request.requestRef.id ||
      proof.correlation.coordinationId !== command.coordinationId ||
      proof.correlation.originalOrchestratorRunId !== command.orchestratorRunId ||
      proof.correlation.subAgentRunId !== command.subAgentRunId ||
      proof.correlation.claimedPrincipal.connectionId !== facts.claimedPrincipal.connectionId ||
      proof.correlation.claimedPrincipal.claimedTeamId !== facts.claimedPrincipal.claimedTeamId ||
      proof.correlation.claimedPrincipal.claimedUserId !== facts.claimedPrincipal.claimedUserId
    ) {
      return undefined;
    }
    safeExpiry(facts.expiresAt);
    return Object.freeze({
      reservationClaim: facts.claim,
      preparedReceipt: proof.receipt,
      correlation: proof.correlation,
    });
  } catch {
    return undefined;
  }
}

function claimedSubmissionFacts(value: unknown): PromptRunShadowModeReservedSubmissionFacts {
  exactObject(value, ['reservationClaim', 'preparedReceipt', 'correlation', 'expiresAt']);
  opaqueIdentity(value.reservationClaim, 'reservation claim');
  opaqueIdentity(value.preparedReceipt, 'prepared receipt');
  exactContinuationCorrelation(value.correlation);
  safeExpiry(value.expiresAt as number);
  return value as unknown as PromptRunShadowModeReservedSubmissionFacts;
}

function freshContinuationDerivation(
  value: unknown,
): PromptRunShadowModeFreshContinuationDerivation {
  exactObject(value, ['receipt', 'generation']);
  opaqueIdentity(value.receipt, 'fresh derivation receipt');
  opaqueIdentity(value.generation, 'prepared successor generation');
  return value as unknown as PromptRunShadowModeFreshContinuationDerivation;
}

function exactContinuationCorrelation(value: unknown): void {
  exactObject(
    value,
    [
      'originalRequestRefId',
      'successorRequestRefId',
      'claimedPrincipal',
      'coordinationId',
      'originalOrchestratorRunId',
      'subAgentRunId',
    ],
    ['successorTaskRefId'],
  );
  exactObject(value.claimedPrincipal, ['connectionId', 'claimedTeamId', 'claimedUserId']);
  stablePrivateRef(value.originalRequestRefId);
  stablePrivateRef(value.successorRequestRefId);
  if (value.successorTaskRefId !== undefined) stablePrivateRef(value.successorTaskRefId);
  stablePrivateRef(value.claimedPrincipal.connectionId);
  stablePrivateRef(value.claimedPrincipal.claimedTeamId);
  stablePrivateRef(value.claimedPrincipal.claimedUserId);
  stablePrivateRef(value.coordinationId);
  stablePrivateRef(value.originalOrchestratorRunId);
  stablePrivateRef(value.subAgentRunId);
}

function completedAttemptCancellation(
  value: unknown,
): PromptRunShadowModeAttemptCancellation | undefined {
  if (!isObject(value) || directDataProperty(value, 'status') !== 'completed') return undefined;
  const completedValue = directDataProperty(value, 'value');
  const attemptCancellation = directDataProperty(completedValue, 'attemptCancellation');
  if (!isObject(attemptCancellation)) return undefined;
  const cancelAttempt = Reflect.get(attemptCancellation, 'cancelAttempt');
  const releaseAttempt = Reflect.get(attemptCancellation, 'releaseAttempt');
  return typeof cancelAttempt === 'function' && typeof releaseAttempt === 'function'
    ? (attemptCancellation as unknown as PromptRunShadowModeAttemptCancellation)
    : undefined;
}

function directClaimedFacts(input: unknown): unknown {
  return directDataProperty(input, 'facts');
}

function validPreparedClaimValue(value: unknown): value is PreparedClaimValue {
  if (!isObject(value) || !Object.isFrozen(value)) return false;
  try {
    exactObject(value, [], ['requestSnapshot', 'proof', 'ownerExpiresAt']);
    return (
      (value.requestSnapshot === undefined || typeof value.requestSnapshot === 'string') &&
      (value.ownerExpiresAt === undefined ||
        (typeof value.ownerExpiresAt === 'number' &&
          Number.isSafeInteger(value.ownerExpiresAt) &&
          value.ownerExpiresAt >= 0))
    );
  } catch {
    return false;
  }
}

function safeOwnerExpiry(value: number | undefined): number | undefined {
  return value === undefined || !Number.isSafeInteger(value) || value < 0 ? undefined : value;
}

function boundedExpiry(now: number, ttlMs: number, ownerExpiry?: number): number {
  const localExpiry = now + ttlMs;
  safeExpiry(localExpiry);
  return ownerExpiry === undefined ? localExpiry : Math.min(localExpiry, ownerExpiry);
}

function snapshotRequest(request: SubmittedPromptRequest): string {
  // Every effective request field is covered: provider/model/reasoning, attachments,
  // context, workspace, history, and task data can all alter downstream execution even when
  // identity correlation is unchanged. The full snapshot is retained only by the bounded,
  // short-lived authority map; denial-only carriers retain no snapshot at all.
  const snapshot = snapshotValue(request, new WeakSet<object>(), { nodes: 0, textCodeUnits: 0 }, 0);
  const serialized = JSON.stringify(snapshot);
  if (serialized.length > MAX_REQUEST_SNAPSHOT_SERIALIZED_CODE_UNITS) {
    throw new Error('request snapshot serialized size exceeded');
  }
  return serialized;
}

function matchesSnapshot(request: SubmittedPromptRequest, expected: string): boolean {
  try {
    return snapshotRequest(request) === expected;
  } catch {
    return false;
  }
}

type SnapshotValue =
  | readonly ['undefined']
  | readonly ['null']
  | readonly ['string', string]
  | readonly ['number', number]
  | readonly ['boolean', boolean]
  | readonly ['array', readonly SnapshotValue[]]
  | readonly ['object', readonly (readonly [string, SnapshotValue])[]];

function snapshotValue(
  value: unknown,
  seen: WeakSet<object>,
  budget: { nodes: number; textCodeUnits: number },
  depth: number,
): SnapshotValue {
  budget.nodes += 1;
  if (budget.nodes > MAX_REQUEST_SNAPSHOT_NODES || depth > MAX_REQUEST_SNAPSHOT_DEPTH) {
    throw new Error('request snapshot too large');
  }
  if (value === undefined) return ['undefined'];
  if (value === null) return ['null'];
  if (typeof value === 'string') {
    consumeSnapshotText(value, budget);
    return ['string', value];
  }
  if (typeof value === 'number' && Number.isFinite(value)) return ['number', value];
  if (typeof value === 'boolean') return ['boolean', value];
  if (!isObject(value)) throw new Error('request snapshot value invalid');
  if (seen.has(value)) throw new Error('request snapshot cyclic');
  seen.add(value);
  try {
    if (Array.isArray(value)) {
      if (value.length > MAX_REQUEST_SNAPSHOT_NODES - budget.nodes) {
        throw new Error('request snapshot array too large');
      }
      const keys = Reflect.ownKeys(value);
      if (
        keys.length !== value.length + 1 ||
        keys.some(key => key !== 'length' && !isCanonicalArrayIndex(key, value.length))
      ) {
        throw new Error('request snapshot array property invalid');
      }
      const items: SnapshotValue[] = [];
      for (let index = 0; index < value.length; index += 1) {
        const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
        if (descriptor === undefined || !('value' in descriptor) || !descriptor.enumerable) {
          throw new Error('request snapshot sparse array invalid');
        }
        items.push(snapshotValue(descriptor.value, seen, budget, depth + 1));
      }
      return ['array', items];
    }
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new Error('request snapshot prototype invalid');
    }
    const entries: Array<readonly [string, SnapshotValue]> = [];
    const keys = Reflect.ownKeys(value);
    if (keys.some(key => typeof key === 'symbol')) throw new Error('request snapshot symbol');
    for (const key of (keys as string[]).sort()) {
      consumeSnapshotText(key, budget);
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (descriptor === undefined || !('value' in descriptor) || !descriptor.enumerable) {
        throw new Error('request snapshot property invalid');
      }
      entries.push([key, snapshotValue(descriptor.value, seen, budget, depth + 1)]);
    }
    return ['object', entries];
  } finally {
    seen.delete(value);
  }
}

function isCanonicalArrayIndex(key: PropertyKey, length: number): boolean {
  if (typeof key !== 'string' || key.length === 0) return false;
  const index = Number(key);
  return Number.isSafeInteger(index) && index >= 0 && index < length && String(index) === key;
}

function consumeSnapshotText(value: string, budget: { textCodeUnits: number }): void {
  budget.textCodeUnits += value.length;
  if (budget.textCodeUnits > MAX_REQUEST_SNAPSHOT_TEXT_CODE_UNITS) {
    throw new Error('request snapshot text size exceeded');
  }
}

function exactObject(
  value: unknown,
  requiredKeys: readonly string[],
  optionalKeys: readonly string[] = [],
): asserts value is Record<string, unknown> {
  if (!isObject(value)) throw new Error('shadow continuation transfer input invalid');
  const allowed = new Set([...requiredKeys, ...optionalKeys]);
  const keys = Reflect.ownKeys(value);
  if (
    keys.some(key => typeof key !== 'string' || !allowed.has(key)) ||
    requiredKeys.some(key => !Object.prototype.hasOwnProperty.call(value, key))
  ) {
    throw new Error('shadow continuation transfer input invalid');
  }
  for (const key of keys) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (descriptor === undefined || !('value' in descriptor) || !descriptor.enumerable) {
      throw new Error('shadow continuation transfer input invalid');
    }
  }
}

function directDataProperty(value: unknown, key: string): unknown {
  if (!isObject(value)) return undefined;
  const descriptor = Object.getOwnPropertyDescriptor(value, key);
  return descriptor !== undefined && 'value' in descriptor ? descriptor.value : undefined;
}

function objectIdentity<T extends object>(value: T, label: string): T {
  if (!isObject(value)) throw new Error(`shadow continuation transfer ${label} invalid`);
  return value;
}

function opaqueIdentity(value: unknown, label: string): void {
  if (!isObject(value) || !Object.isFrozen(value) || Reflect.ownKeys(value).length !== 0) {
    throw new Error(`shadow continuation transfer ${label} invalid`);
  }
}

function stableRef(value: string, label: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`shadow continuation transfer ${label} invalid`);
  }
  return value;
}

function stablePrivateRef(value: unknown): void {
  if (typeof value !== 'string' || !/^[a-z0-9][a-z0-9:._-]{0,159}$/i.test(value)) {
    throw new Error('shadow continuation correlation invalid');
  }
}

function safeNow(value: number): number {
  safeExpiry(value);
  return value;
}

function safeExpiry(value: number): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error('shadow continuation transfer time invalid');
  }
}

function isSafeIntegerWithin(value: number, minimum: number, maximum: number): boolean {
  return Number.isSafeInteger(value) && value >= minimum && value <= maximum;
}

function sameOptionalProperty(value: object, key: string, expected: string | undefined): boolean {
  return (
    Object.prototype.hasOwnProperty.call(value, key) === (expected !== undefined) &&
    (value as Record<string, unknown>)[key] === expected
  );
}

function isPromiseLike(value: unknown): value is PromiseLike<unknown> {
  return (
    (typeof value === 'object' && value !== null && 'then' in value) ||
    (typeof value === 'function' && 'then' in value)
  );
}

function isObject(value: unknown): value is object & Record<PropertyKey, unknown> {
  return typeof value === 'object' && value !== null;
}
