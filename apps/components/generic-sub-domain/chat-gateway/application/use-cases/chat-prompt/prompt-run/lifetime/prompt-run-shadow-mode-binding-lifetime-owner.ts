import type {
  PromptRunShadowModeAttemptCancellation,
  PromptRunShadowModeBindingLease,
  PromptRunShadowModeBindingRegistry,
  PromptRunShadowModeBindingSeedReceipt,
  PromptRunShadowModeClaimedPrincipal,
  PromptRunShadowModeContinuationCorrelation,
  PromptRunShadowModeReservationChallenge,
  PromptRunShadowModeReservationChallengeIssuer,
  PromptRunShadowModeTransitionReceipt,
} from '../../../../ports/outbound/run/prompt-run-shadow-mode-binding-registry.js';
import type { ContextEvidenceContinuationCommand } from '../../../../../domain/coordination/index.js';

declare const promptRunShadowModeLifetimeCandidateBrand: unique symbol;
declare const promptRunShadowModeReservedContinuationClaimBrand: unique symbol;

/** Process-local only. It is deliberately neither serializable nor a public DTO. */
interface PromptRunShadowModeLifetimeCandidate {
  readonly [promptRunShadowModeLifetimeCandidateBrand]: true;
}

/** Opaque process-local identity. It is never a reservation handle or execution authority. */
export interface PromptRunShadowModeReservedContinuationClaim {
  readonly [promptRunShadowModeReservedContinuationClaimBrand]: true;
}

export interface PromptRunShadowModeReservedContinuationClaimFacts {
  readonly claim: PromptRunShadowModeReservedContinuationClaim;
  readonly claimedPrincipal: PromptRunShadowModeClaimedPrincipal;
  readonly requestRefId: string;
  readonly taskRefId?: string;
  readonly expiresAt: number;
}

export type PromptRunShadowModeReservedContinuationClaimResult<T> =
  | { readonly status: 'ordinary_unreserved' }
  | {
      readonly status: 'reserved_denied';
      readonly disposition: 'suppress_ordinary_candidate';
    }
  | {
      readonly status: 'reserved_claimed';
      readonly disposition: 'suppress_ordinary_candidate';
      readonly value: T;
    };

interface StagedOpeningSeed {
  readonly seedReceipt: PromptRunShadowModeBindingSeedReceipt;
}

interface CanonicalBindingCorrelation {
  readonly requestRefId: string;
  readonly taskRefId?: string;
  readonly claimedPrincipal: PromptRunShadowModeClaimedPrincipal;
}

interface LocalCandidate {
  readonly lease: PromptRunShadowModeBindingLease;
  readonly correlation: CanonicalBindingCorrelation;
  readonly expiresAt: number;
  busy: boolean;
}

interface AttachedContinuationReservation {
  readonly command: ContextEvidenceContinuationCommand;
  readonly commandSnapshot: ContinuationCommandSnapshot;
  readonly reservationId: string;
  readonly requestRefId: string;
  readonly orchestratorRunId: string;
  readonly coordinationId: string;
  readonly subAgentRunId: string;
  readonly expiresAt: number;
}

interface ContinuationCommandCorrelation {
  readonly requestRefId: string;
  readonly orchestratorRunId: string;
  readonly coordinationId: string;
  readonly subAgentRunId: string;
}

interface ContinuationCommandSnapshot extends ContinuationCommandCorrelation {
  readonly loadedContext: readonly {
    readonly kind: 'coordination_response';
    readonly label: string;
    readonly excerpt: string;
    readonly sourceRef: string;
  }[];
}

interface AttachedBinding {
  readonly handle: PromptRunShadowModeBindingLease['handle'];
  correlation: CanonicalBindingCorrelation;
  expiresAt: number;
  revision: number;
  busy: boolean;
  abandonmentPending: boolean;
  reservationAttempted: boolean;
  continuationClaimAttempted: boolean;
  continuationClaimInProgress: boolean;
  continuationClaimReentered: boolean;
  reservation?: AttachedContinuationReservation;
}

interface BindingAllocation {
  orchestratorRunId?: string;
  final: boolean;
}

interface ReservedContinuationClaimCustody {
  readonly attached: AttachedBinding;
  readonly reservation: AttachedContinuationReservation;
}

type LifetimeOperation =
  | 'stage'
  | 'create_candidate'
  | 'discard'
  | 'attach'
  | 'retain'
  | 'reserve_continuation'
  | 'abandon_continuation'
  | 'consume_continuation'
  | 'terminal';

type LifetimeFailure =
  | 'invalid_input'
  | 'registry_rejected'
  | 'candidate_busy'
  | 'binding_busy'
  | 'orchestrator_conflict'
  | 'attempt_capability_missing'
  | 'correlation_mismatch'
  | 'reservation_already_attempted'
  | 'reservation_result_invalid';

type LifetimeUnavailable = 'opening_seed_missing' | 'candidate_missing' | 'binding_missing';

interface LifetimeCompleted<T> {
  readonly status: 'completed';
  readonly value: T;
}

interface LifetimeContained {
  readonly status: 'contained';
  readonly operation: LifetimeOperation;
  readonly failure: LifetimeFailure;
}

interface LifetimeUnavailableResult {
  readonly status: 'unavailable';
  readonly reason: LifetimeUnavailable;
}

type LifetimeResult<T> = LifetimeCompleted<T> | LifetimeContained | LifetimeUnavailableResult;

interface StageOpeningSeedInput {
  readonly requestRefId: string;
  readonly taskRefId?: string;
  readonly seedReceipt: PromptRunShadowModeBindingSeedReceipt;
}

interface CreateCandidateInput {
  readonly requestRefId: string;
  readonly taskRefId?: string;
  readonly claimedPrincipal: PromptRunShadowModeClaimedPrincipal;
  readonly expiresAt: number;
}

interface AttachCandidateInput {
  readonly candidate: PromptRunShadowModeLifetimeCandidate;
  /** Must be the identifier returned after the orchestrator run has been persisted. */
  readonly persistedOrchestratorRunId: string;
}

interface RetainAttachedInput {
  readonly orchestratorRunId: string;
  readonly reason: 'approval' | 'handoff_review';
}

interface TerminalAttachedInput {
  readonly orchestratorRunId: string;
}

interface ReserveContinuationInput {
  readonly command: ContextEvidenceContinuationCommand;
  readonly connectionId: string;
}

interface ClaimReservedContinuationInput<T> {
  readonly command: ContextEvidenceContinuationCommand;
  readonly connectionId: string;
  readonly accept: (facts: PromptRunShadowModeReservedContinuationClaimFacts) => T;
}

export interface AbandonPromptRunShadowModeReservedContinuationInput {
  readonly claim: PromptRunShadowModeReservedContinuationClaim;
}

export interface ConsumePromptRunShadowModeReservedContinuationInput {
  readonly claim: PromptRunShadowModeReservedContinuationClaim;
  readonly correlation: PromptRunShadowModeContinuationCorrelation;
  readonly successorOrchestratorRunId: string;
  readonly authorize: (
    challenge: PromptRunShadowModeReservationChallenge,
  ) => PromptRunShadowModeTransitionReceipt;
}

interface AttachedLifetime {
  readonly attemptCancellation: PromptRunShadowModeAttemptCancellation;
}

interface TerminalDisposition {
  readonly disposition: 'closed' | 'already_absent' | 'reservation_preserved';
}

const CONTINUATION_RESERVATION_TTL_MS = 300_000;

/**
 * Application-private singleton owner for the ordinary opening/attachment lifetime.
 *
 * Composition is expected to create one instance. Transition authorization stays outside this
 * owner; only its synchronous callback and the resulting opaque receipt cross this boundary.
 */
export class PromptRunShadowModeBindingLifetimeOwner {
  private readonly stagedOpeningSeeds = new Map<string, StagedOpeningSeed>();
  private readonly seenOpeningSeedReceipts = new WeakSet<PromptRunShadowModeBindingSeedReceipt>();
  private readonly localCandidates = new WeakMap<
    PromptRunShadowModeLifetimeCandidate,
    LocalCandidate
  >();
  private readonly attachedByOrchestrator = new Map<string, AttachedBinding>();
  private readonly reservedContinuationClaims = new WeakMap<
    PromptRunShadowModeReservedContinuationClaim,
    ReservedContinuationClaimCustody
  >();
  private readonly activeContinuationClaims =
    new WeakSet<PromptRunShadowModeReservedContinuationClaim>();
  private readonly reenteredContinuationClaims =
    new WeakSet<PromptRunShadowModeReservedContinuationClaim>();
  /** Mirrors registry allocation order, including bounded final tombstones. */
  private readonly allocationsByHandle = new Map<
    PromptRunShadowModeBindingLease['handle'],
    BindingAllocation
  >();

  constructor(
    private readonly registry: PromptRunShadowModeBindingRegistry,
    private readonly lifetimeCapacity = 256,
    private readonly now: () => number = Date.now,
    private readonly reservationChallenges?: PromptRunShadowModeReservationChallengeIssuer,
  ) {
    if (
      !Number.isSafeInteger(lifetimeCapacity) ||
      lifetimeCapacity <= 0 ||
      lifetimeCapacity > 4_096
    ) {
      throw new Error('shadow binding lifetime capacity invalid');
    }
    if (typeof now !== 'function') {
      throw new Error('shadow binding lifetime clock invalid');
    }
  }

  stageOpeningSeed(input: StageOpeningSeedInput): LifetimeResult<undefined> {
    try {
      exactObject(input, ['requestRefId', 'seedReceipt'], ['taskRefId']);
      const key = openingKey(requestRef(input.requestRefId), optionalTaskRef(input.taskRefId));
      if (this.seenOpeningSeedReceipts.has(input.seedReceipt)) {
        return contained('stage', 'invalid_input');
      }
      const staged = Object.freeze({ seedReceipt: input.seedReceipt });
      this.seenOpeningSeedReceipts.add(input.seedReceipt);
      if (this.stagedOpeningSeeds.has(key)) this.stagedOpeningSeeds.delete(key);
      while (this.stagedOpeningSeeds.size >= this.lifetimeCapacity) {
        const oldest = this.stagedOpeningSeeds.keys().next().value;
        if (oldest === undefined) break;
        this.stagedOpeningSeeds.delete(oldest);
      }
      this.stagedOpeningSeeds.set(key, staged);
      return completed(undefined);
    } catch {
      return contained('stage', 'invalid_input');
    }
  }

  createCandidate(
    input: CreateCandidateInput,
  ): LifetimeResult<PromptRunShadowModeLifetimeCandidate> {
    let key: string;
    let requestRefId: string;
    let taskRefId: string | undefined;
    try {
      exactObject(input, ['requestRefId', 'claimedPrincipal', 'expiresAt'], ['taskRefId']);
      requestRefId = requestRef(input.requestRefId);
      taskRefId = optionalTaskRef(input.taskRefId);
      key = openingKey(requestRefId, taskRefId);
    } catch {
      return contained('create_candidate', 'invalid_input');
    }
    const staged = this.stagedOpeningSeeds.get(key);
    if (staged === undefined) return unavailable('opening_seed_missing');

    // Exact request/task correlation claims the staged opening once. Invalid principal,
    // expiry, or registry material must not leave a reusable opening seed behind.
    this.stagedOpeningSeeds.delete(key);
    let claimedPrincipal: PromptRunShadowModeClaimedPrincipal;
    try {
      claimedPrincipal = copyPrincipal(input.claimedPrincipal);
      safeExpiry(input.expiresAt);
    } catch {
      return contained('create_candidate', 'invalid_input');
    }
    try {
      const lease = this.registry.createCandidate({
        requestRefId,
        ...(taskRefId === undefined ? {} : { taskRefId }),
        claimedPrincipal,
        seedReceipt: staged.seedReceipt,
        expiresAt: input.expiresAt,
      });
      this.recordAllocation(lease.handle);
      const candidate = Object.freeze({}) as PromptRunShadowModeLifetimeCandidate;
      const correlation = Object.freeze({
        requestRefId,
        ...(taskRefId === undefined ? {} : { taskRefId }),
        claimedPrincipal,
      });
      this.localCandidates.set(candidate, {
        lease,
        correlation,
        expiresAt: input.expiresAt,
        busy: false,
      });
      return completed(candidate);
    } catch {
      return contained('create_candidate', 'registry_rejected');
    }
  }

  discard(candidate: PromptRunShadowModeLifetimeCandidate): LifetimeResult<undefined> {
    const local = this.localCandidates.get(candidate);
    if (local === undefined) return unavailable('candidate_missing');
    if (local.busy) return contained('discard', 'candidate_busy');
    local.busy = true;
    try {
      local.lease.discard();
      this.localCandidates.delete(candidate);
      this.markAllocationFinal(local.lease.handle);
      return completed(undefined);
    } catch {
      local.busy = false;
      return contained('discard', 'registry_rejected');
    }
  }

  attach(input: AttachCandidateInput): LifetimeResult<AttachedLifetime> {
    this.sweepExpiredAttached();
    let orchestratorRunId: string;
    try {
      exactObject(input, ['candidate', 'persistedOrchestratorRunId']);
      orchestratorRunId = stableRef(input.persistedOrchestratorRunId, 'orchestrator run');
    } catch {
      return contained('attach', 'invalid_input');
    }
    const local = this.localCandidates.get(input.candidate);
    if (local === undefined) return unavailable('candidate_missing');
    if (local.busy) return contained('attach', 'candidate_busy');
    if (this.attachedByOrchestrator.has(orchestratorRunId)) {
      return contained('attach', 'orchestrator_conflict');
    }

    local.busy = true;
    try {
      const attached = this.registry.attach({
        handle: local.lease.handle,
        expectedRevision: local.lease.revision,
        orchestratorRunId,
      });
      if (attached.attemptCancellation === undefined) {
        // Attachment already happened; contain the impossible malformed adapter result by
        // closing the private record instead of returning a candidate that can no longer discard.
        this.localCandidates.delete(input.candidate);
        try {
          this.registry.cancel({
            handle: local.lease.handle,
            expectedRevision: attached.revision,
          });
          this.markAllocationFinal(local.lease.handle);
        } catch {
          // No private cleanup failure may escape into the effective opening path.
        }
        return contained('attach', 'attempt_capability_missing');
      }
      const owned: AttachedBinding = {
        handle: local.lease.handle,
        correlation: local.correlation,
        expiresAt: local.expiresAt,
        revision: attached.revision,
        busy: false,
        abandonmentPending: false,
        reservationAttempted: false,
        continuationClaimAttempted: false,
        continuationClaimInProgress: false,
        continuationClaimReentered: false,
      };
      this.localCandidates.delete(input.candidate);
      this.attachedByOrchestrator.set(orchestratorRunId, owned);
      const allocation = this.allocationsByHandle.get(local.lease.handle);
      if (allocation !== undefined) allocation.orchestratorRunId = orchestratorRunId;
      return completed(
        Object.freeze({
          attemptCancellation: this.ownedAttemptCancellation(
            orchestratorRunId,
            owned,
            attached.attemptCancellation,
          ),
        }),
      );
    } catch {
      local.busy = false;
      return contained('attach', 'registry_rejected');
    }
  }

  retain(input: RetainAttachedInput): LifetimeResult<undefined> {
    this.sweepExpiredAttached();
    let orchestratorRunId: string;
    try {
      exactObject(input, ['orchestratorRunId', 'reason']);
      orchestratorRunId = stableRef(input.orchestratorRunId, 'orchestrator run');
      if (input.reason !== 'approval' && input.reason !== 'handoff_review') {
        throw new Error('shadow binding lifetime retention reason invalid');
      }
    } catch {
      return contained('retain', 'invalid_input');
    }
    const attached = this.attachedByOrchestrator.get(orchestratorRunId);
    if (attached === undefined) return unavailable('binding_missing');
    if (attached.busy) return contained('retain', 'binding_busy');
    attached.busy = true;
    try {
      const retained = this.registry.retain({
        handle: attached.handle,
        expectedRevision: attached.revision,
        reason: input.reason,
      });
      attached.revision = retained.revision;
      attached.busy = false;
      return completed(undefined);
    } catch {
      attached.busy = false;
      return contained('retain', 'registry_rejected');
    }
  }

  reserveForContinuation(input: ReserveContinuationInput): LifetimeResult<undefined> {
    this.sweepExpiredAttached();
    let command: ContextEvidenceContinuationCommand;
    let connectionId: string;
    try {
      exactObject(input, ['command', 'connectionId']);
      command = continuationCommand(input.command);
      connectionId = stableRef(input.connectionId, 'connection');
    } catch {
      return contained('reserve_continuation', 'invalid_input');
    }

    const commandSnapshot = snapshotContinuationCommand(command);
    const commandCorrelation = snapshotContinuationCorrelation(command);
    const attached = this.attachedByOrchestrator.get(commandCorrelation.orchestratorRunId);
    if (attached === undefined) return unavailable('binding_missing');
    if (
      attached.correlation.requestRefId !== commandCorrelation.requestRefId ||
      attached.correlation.claimedPrincipal.connectionId !== connectionId
    ) {
      return contained('reserve_continuation', 'correlation_mismatch');
    }
    if (attached.busy) return contained('reserve_continuation', 'binding_busy');
    if (attached.reservationAttempted) {
      return contained('reserve_continuation', 'reservation_already_attempted');
    }

    let expiresAt: number;
    try {
      const now = this.now();
      safeExpiry(now);
      expiresAt = now + CONTINUATION_RESERVATION_TTL_MS;
      safeExpiry(expiresAt);
      if (expiresAt <= now) throw new Error('shadow binding reservation expiry invalid');
    } catch {
      return contained('reserve_continuation', 'invalid_input');
    }

    attached.reservationAttempted = true;
    attached.busy = true;
    let reserved;
    try {
      reserved = this.registry.reserve({
        handle: attached.handle,
        expectedRevision: attached.revision,
        requestRefId: attached.correlation.requestRefId,
        ...(attached.correlation.taskRefId === undefined
          ? {}
          : { taskRefId: attached.correlation.taskRefId }),
        claimedPrincipal: attached.correlation.claimedPrincipal,
        coordinationId: commandCorrelation.coordinationId,
        orchestratorRunId: commandCorrelation.orchestratorRunId,
        subAgentRunId: commandCorrelation.subAgentRunId,
        expiresAt,
      });
    } catch {
      attached.busy = false;
      return contained('reserve_continuation', 'registry_rejected');
    }

    try {
      const reservation = strictReservationResult(reserved, attached.revision, expiresAt);
      attached.revision = reservation.revision;
      attached.expiresAt = reservation.expiresAt;
      attached.reservation = Object.freeze({
        command,
        commandSnapshot,
        reservationId: reservation.reservationId,
        ...commandCorrelation,
        expiresAt: reservation.expiresAt,
      });
      attached.busy = false;
      return completed(undefined);
    } catch {
      attached.busy = false;
      return contained('reserve_continuation', 'reservation_result_invalid');
    }
  }

  /**
   * Claims only the exact live command retained by reserveForContinuation().
   *
   * Value correlation is used solely to classify an equal foreign command as a reserved
   * suppression lane. It can never recover or mint the opaque claim.
   */
  claimReservedContinuation<T>(
    input: ClaimReservedContinuationInput<T>,
  ): PromptRunShadowModeReservedContinuationClaimResult<T> {
    const commandValue = directDataProperty(input, 'command');
    const exact = this.findExactReservation(commandValue);
    if (exact === undefined) {
      return this.classifyForeignReservation(commandValue);
    }

    const [orchestratorRunId, attached, reservation] = exact;
    if (attached.continuationClaimAttempted) {
      if (attached.continuationClaimInProgress) attached.continuationClaimReentered = true;
      return reservedContinuationDenied();
    }

    // Exact-command attempts are deliberately one-shot, including malformed input,
    // reconnect, mutation, busy, expiry, callback failure, and re-entry.
    attached.continuationClaimAttempted = true;

    let connectionId: string;
    let accept: ClaimReservedContinuationInput<T>['accept'];
    try {
      exactObject(input, ['command', 'connectionId', 'accept']);
      const command = continuationCommand(input.command);
      if (
        command !== reservation.command ||
        !matchesCommandSnapshot(command, reservation.commandSnapshot)
      ) {
        throw new Error('shadow binding continuation command mismatch');
      }
      connectionId = stableRef(input.connectionId, 'connection');
      if (connectionId !== attached.correlation.claimedPrincipal.connectionId) {
        throw new Error('shadow binding continuation connection mismatch');
      }
      if (typeof input.accept !== 'function') {
        throw new Error('shadow binding continuation acceptor invalid');
      }
      accept = input.accept;
      if (attached.busy) throw new Error('shadow binding continuation busy');
      const now = this.now();
      safeExpiry(now);
      if (reservation.expiresAt <= now || attached.expiresAt <= now) {
        if (this.attachedByOrchestrator.get(orchestratorRunId) === attached) {
          this.attachedByOrchestrator.delete(orchestratorRunId);
          this.markAllocationFinal(attached.handle);
        }
        throw new Error('shadow binding continuation reservation expired');
      }
    } catch {
      return reservedContinuationDenied();
    }

    const claim = Object.freeze({}) as PromptRunShadowModeReservedContinuationClaim;
    const facts = Object.freeze({
      claim,
      claimedPrincipal: attached.correlation.claimedPrincipal,
      requestRefId: attached.correlation.requestRefId,
      ...(attached.correlation.taskRefId === undefined
        ? {}
        : { taskRefId: attached.correlation.taskRefId }),
      expiresAt: reservation.expiresAt,
    });

    attached.busy = true;
    attached.continuationClaimInProgress = true;
    try {
      const value = accept(facts);
      if (isPromiseLike(value)) throw new Error('shadow binding continuation acceptor async');
      if (
        attached.continuationClaimReentered ||
        this.attachedByOrchestrator.get(orchestratorRunId) !== attached ||
        attached.reservation !== reservation ||
        !matchesCommandSnapshot(reservation.command, reservation.commandSnapshot)
      ) {
        throw new Error('shadow binding continuation claim invalidated');
      }
      const now = this.now();
      safeExpiry(now);
      if (reservation.expiresAt <= now || attached.expiresAt <= now) {
        throw new Error('shadow binding continuation reservation expired');
      }
      this.reservedContinuationClaims.set(claim, { attached, reservation });
      return reservedContinuationClaimed(value);
    } catch {
      return reservedContinuationDenied();
    } finally {
      attached.continuationClaimInProgress = false;
      attached.busy = false;
    }
  }

  abandonReservedContinuation(
    input: AbandonPromptRunShadowModeReservedContinuationInput,
  ): LifetimeResult<undefined> {
    let claim: PromptRunShadowModeReservedContinuationClaim;
    try {
      exactObject(input, ['claim']);
      claim = opaqueClaim(input.claim);
    } catch {
      return contained('abandon_continuation', 'invalid_input');
    }
    const custody = this.reservedContinuationClaims.get(claim);
    if (custody === undefined) {
      if (this.activeContinuationClaims.has(claim)) {
        this.reenteredContinuationClaims.add(claim);
      }
      return unavailable('binding_missing');
    }
    this.reservedContinuationClaims.delete(claim);
    this.abandonCustody(custody);
    return completed(undefined);
  }

  consumeReservedContinuation(
    input: ConsumePromptRunShadowModeReservedContinuationInput,
  ): LifetimeResult<AttachedLifetime> {
    let claim: PromptRunShadowModeReservedContinuationClaim;
    let correlation: PromptRunShadowModeContinuationCorrelation;
    let successorOrchestratorRunId: string;
    let authorize: ConsumePromptRunShadowModeReservedContinuationInput['authorize'];
    try {
      exactObject(input, ['claim', 'correlation', 'successorOrchestratorRunId', 'authorize']);
      claim = opaqueClaim(input.claim);
      correlation = copyContinuationCorrelation(input.correlation);
      successorOrchestratorRunId = stableRef(
        input.successorOrchestratorRunId,
        'successor orchestrator run',
      );
      if (typeof input.authorize !== 'function') {
        throw new Error('shadow binding continuation authorizer invalid');
      }
      authorize = input.authorize;
    } catch {
      return contained('consume_continuation', 'invalid_input');
    }

    const custody = this.reservedContinuationClaims.get(claim);
    if (custody === undefined) {
      if (this.activeContinuationClaims.has(claim)) {
        this.reenteredContinuationClaims.add(claim);
      }
      return unavailable('binding_missing');
    }
    const { attached, reservation } = custody;
    const predecessorOrchestratorRunId = reservation.orchestratorRunId;
    let successorExpiresAt: number;
    try {
      this.validateConsumeOwnerFacts(
        attached,
        reservation,
        correlation,
        predecessorOrchestratorRunId,
      );
    } catch {
      return contained('consume_continuation', 'correlation_mismatch');
    }
    if (attached.busy) return contained('consume_continuation', 'binding_busy');
    try {
      if (
        attached.abandonmentPending ||
        predecessorOrchestratorRunId === successorOrchestratorRunId ||
        this.attachedByOrchestrator.has(successorOrchestratorRunId)
      ) {
        throw new Error('shadow binding successor conflict');
      }
      const now = this.now();
      safeExpiry(now);
      if (reservation.expiresAt <= now || attached.expiresAt <= now) {
        throw new Error('shadow binding continuation reservation expired');
      }
      successorExpiresAt = now + CONTINUATION_RESERVATION_TTL_MS;
      safeExpiry(successorExpiresAt);
      if (successorExpiresAt <= now) {
        throw new Error('shadow binding successor expiry invalid');
      }
    } catch {
      this.reservedContinuationClaims.delete(claim);
      this.abandonCustody(custody);
      return contained('consume_continuation', 'orchestrator_conflict');
    }

    this.reservedContinuationClaims.delete(claim);
    attached.busy = true;
    this.activeContinuationClaims.add(claim);
    const priorRevision = attached.revision;
    let consumeReturned = false;
    let movedToSuccessor = false;
    try {
      const challengeIssuer = this.reservationChallenges;
      if (challengeIssuer === undefined) {
        throw new Error('shadow binding reservation challenge issuer unavailable');
      }
      const challenge = challengeIssuer.challenge({
        handle: attached.handle,
        expectedRevision: priorRevision,
        reservationId: reservation.reservationId,
        originalRequestRefId: reservation.requestRefId,
        coordinationId: reservation.coordinationId,
        originalOrchestratorRunId: reservation.orchestratorRunId,
        subAgentRunId: reservation.subAgentRunId,
        claimedPrincipal: attached.correlation.claimedPrincipal,
      });
      const receipt = authorize(challenge);
      if (isPromiseLike(receipt) || this.reenteredContinuationClaims.has(claim)) {
        throw new Error('shadow binding continuation authorization invalid');
      }
      const consumed = this.registry.consume({
        handle: attached.handle,
        expectedRevision: priorRevision,
        originalRequestRefId: reservation.requestRefId,
        reservationId: reservation.reservationId,
        coordinationId: reservation.coordinationId,
        originalOrchestratorRunId: reservation.orchestratorRunId,
        subAgentRunId: reservation.subAgentRunId,
        successorRequestRefId: correlation.successorRequestRefId,
        ...(correlation.successorTaskRefId === undefined
          ? {}
          : { successorTaskRefId: correlation.successorTaskRefId }),
        successorOrchestratorRunId,
        successorExpiresAt,
        claimedPrincipal: attached.correlation.claimedPrincipal,
        transitionReceipt: receipt,
      });
      consumeReturned = true;
      const attemptCancellation = strictConsumedResult(consumed, priorRevision);
      this.moveToSuccessor(
        attached,
        predecessorOrchestratorRunId,
        successorOrchestratorRunId,
        correlation,
        successorExpiresAt,
        priorRevision + 1,
      );
      movedToSuccessor = true;
      attached.busy = false;
      return completed(
        Object.freeze({
          attemptCancellation: this.ownedAttemptCancellation(
            successorOrchestratorRunId,
            attached,
            attemptCancellation,
          ),
        }),
      );
    } catch {
      if (consumeReturned) {
        if (!movedToSuccessor) {
          this.moveToSuccessor(
            attached,
            predecessorOrchestratorRunId,
            successorOrchestratorRunId,
            correlation,
            successorExpiresAt,
            priorRevision + 1,
          );
        }
        this.finalizeAfterConsumedFailure(attached, successorOrchestratorRunId, priorRevision + 1);
      } else {
        this.abandonCustody(custody);
      }
      return contained('consume_continuation', 'registry_rejected');
    } finally {
      this.activeContinuationClaims.delete(claim);
      this.reenteredContinuationClaims.delete(claim);
    }
  }

  terminal(input: TerminalAttachedInput): LifetimeResult<TerminalDisposition> {
    this.sweepExpiredAttached();
    let orchestratorRunId: string;
    try {
      exactObject(input, ['orchestratorRunId']);
      orchestratorRunId = stableRef(input.orchestratorRunId, 'orchestrator run');
    } catch {
      return contained('terminal', 'invalid_input');
    }
    const attached = this.attachedByOrchestrator.get(orchestratorRunId);
    if (attached === undefined) {
      return completed(Object.freeze({ disposition: 'already_absent' as const }));
    }
    if (attached.busy) return contained('terminal', 'binding_busy');
    attached.busy = true;
    try {
      const terminal = attached.abandonmentPending
        ? this.registry.cancel({
            handle: attached.handle,
            expectedRevision: attached.revision,
          })
        : this.registry.terminal({
            handle: attached.handle,
            expectedRevision: attached.revision,
          });
      attached.revision = terminal.revision;
      attached.busy = false;
      if (terminal.state === 'reserved_for_continuation') {
        return completed(Object.freeze({ disposition: 'reservation_preserved' as const }));
      }
      this.attachedByOrchestrator.delete(orchestratorRunId);
      this.markAllocationFinal(attached.handle);
      return completed(Object.freeze({ disposition: 'closed' as const }));
    } catch {
      attached.busy = false;
      return contained('terminal', 'registry_rejected');
    }
  }

  private validateConsumeOwnerFacts(
    attached: AttachedBinding,
    reservation: AttachedContinuationReservation,
    correlation: PromptRunShadowModeContinuationCorrelation,
    predecessorOrchestratorRunId: string,
  ): void {
    if (
      attached.reservation !== reservation ||
      this.attachedByOrchestrator.get(predecessorOrchestratorRunId) !== attached ||
      !matchesCommandSnapshot(reservation.command, reservation.commandSnapshot) ||
      correlation.originalRequestRefId !== reservation.requestRefId ||
      correlation.originalOrchestratorRunId !== reservation.orchestratorRunId ||
      correlation.coordinationId !== reservation.coordinationId ||
      correlation.subAgentRunId !== reservation.subAgentRunId ||
      !samePrincipal(correlation.claimedPrincipal, attached.correlation.claimedPrincipal) ||
      correlation.successorTaskRefId !== attached.correlation.taskRefId ||
      Object.prototype.hasOwnProperty.call(correlation, 'successorTaskRefId') !==
        Object.prototype.hasOwnProperty.call(attached.correlation, 'taskRefId')
    ) {
      throw new Error('shadow binding continuation consume facts invalid');
    }
  }

  private moveToSuccessor(
    attached: AttachedBinding,
    predecessorOrchestratorRunId: string,
    successorOrchestratorRunId: string,
    correlation: PromptRunShadowModeContinuationCorrelation,
    successorExpiresAt: number,
    revision: number,
  ): void {
    if (this.attachedByOrchestrator.get(predecessorOrchestratorRunId) === attached) {
      this.attachedByOrchestrator.delete(predecessorOrchestratorRunId);
    }
    attached.correlation = Object.freeze({
      requestRefId: correlation.successorRequestRefId,
      ...(correlation.successorTaskRefId === undefined
        ? {}
        : { taskRefId: correlation.successorTaskRefId }),
      claimedPrincipal: attached.correlation.claimedPrincipal,
    });
    attached.expiresAt = successorExpiresAt;
    attached.revision = revision;
    attached.reservation = undefined;
    attached.reservationAttempted = false;
    attached.continuationClaimAttempted = false;
    attached.continuationClaimInProgress = false;
    attached.continuationClaimReentered = false;
    attached.abandonmentPending = false;
    this.attachedByOrchestrator.set(successorOrchestratorRunId, attached);
    const allocation = this.allocationsByHandle.get(attached.handle);
    if (allocation !== undefined) allocation.orchestratorRunId = successorOrchestratorRunId;
  }

  private abandonCustody(custody: ReservedContinuationClaimCustody): void {
    const { attached, reservation } = custody;
    const orchestratorRunId = reservation.orchestratorRunId;
    if (
      attached.reservation !== reservation ||
      this.attachedByOrchestrator.get(orchestratorRunId) !== attached
    ) {
      return;
    }
    attached.busy = true;
    try {
      const cancelled = this.registry.cancel({
        handle: attached.handle,
        expectedRevision: attached.revision,
      });
      strictFinalResult(cancelled, attached.revision, 'cancelled');
      this.attachedByOrchestrator.delete(orchestratorRunId);
      this.markAllocationFinal(attached.handle);
    } catch {
      attached.abandonmentPending = true;
    } finally {
      attached.busy = false;
    }
  }

  private finalizeAfterConsumedFailure(
    attached: AttachedBinding,
    successorOrchestratorRunId: string,
    expectedRevision: number,
  ): void {
    attached.revision = expectedRevision;
    attached.busy = true;
    try {
      const cancelled = this.registry.cancel({
        handle: attached.handle,
        expectedRevision,
      });
      strictFinalResult(cancelled, expectedRevision, 'cancelled');
      if (this.attachedByOrchestrator.get(successorOrchestratorRunId) === attached) {
        this.attachedByOrchestrator.delete(successorOrchestratorRunId);
      }
      this.markAllocationFinal(attached.handle);
    } catch {
      attached.abandonmentPending = true;
    } finally {
      attached.busy = false;
    }
  }

  private ownedAttemptCancellation(
    orchestratorRunId: string,
    attached: AttachedBinding,
    capability: PromptRunShadowModeAttemptCancellation,
  ): PromptRunShadowModeAttemptCancellation {
    let settled = false;
    let settling = false;
    const owned = {} as PromptRunShadowModeAttemptCancellation;
    Object.defineProperties(owned, {
      cancelAttempt: {
        value: (): void => {
          if (settled || settling) return;
          settling = true;
          try {
            capability.cancelAttempt();
            settled = true;
            if (this.attachedByOrchestrator.get(orchestratorRunId) === attached) {
              this.attachedByOrchestrator.delete(orchestratorRunId);
              this.markAllocationFinal(attached.handle);
            }
          } catch {
            // Private cleanup is deliberately contained from the effective cancellation path.
          } finally {
            settling = false;
          }
        },
        enumerable: false,
      },
      releaseAttempt: {
        value: (): void => {
          if (settled || settling) return;
          settling = true;
          try {
            capability.releaseAttempt();
            settled = true;
          } catch {
            // Private cleanup is deliberately contained from the effective settlement path.
          } finally {
            settling = false;
          }
        },
        enumerable: false,
      },
    });
    return Object.freeze(owned);
  }

  private sweepExpiredAttached(): void {
    let now: number;
    try {
      now = this.now();
      safeExpiry(now);
    } catch {
      return;
    }
    for (const [orchestratorRunId, attached] of this.attachedByOrchestrator) {
      if (!attached.busy && attached.expiresAt <= now) {
        this.attachedByOrchestrator.delete(orchestratorRunId);
        this.markAllocationFinal(attached.handle);
      }
    }
  }

  private findExactReservation(
    command: unknown,
  ): readonly [string, AttachedBinding, AttachedContinuationReservation] | undefined {
    for (const [orchestratorRunId, attached] of this.attachedByOrchestrator) {
      const reservation = attached.reservation;
      if (reservation !== undefined && reservation.command === command) {
        return [orchestratorRunId, attached, reservation] as const;
      }
    }
    return undefined;
  }

  private classifyForeignReservation(
    command: unknown,
  ): PromptRunShadowModeReservedContinuationClaimResult<never> {
    let snapshot: ContinuationCommandSnapshot;
    try {
      snapshot = snapshotContinuationCommand(continuationCommand(command));
    } catch {
      this.sweepExpiredAttached();
      return ordinaryContinuationUnreserved();
    }
    this.sweepExpiredAttached();
    for (const attached of this.attachedByOrchestrator.values()) {
      if (
        attached.reservation !== undefined &&
        matchesCommandSnapshots(snapshot, attached.reservation.commandSnapshot)
      ) {
        return reservedContinuationDenied();
      }
    }
    return ordinaryContinuationUnreserved();
  }

  private recordAllocation(handle: PromptRunShadowModeBindingLease['handle']): void {
    while (this.allocationsByHandle.size >= this.lifetimeCapacity) {
      const oldestHandle = this.allocationsByHandle.keys().next().value;
      if (oldestHandle === undefined) return;
      const oldest = this.allocationsByHandle.get(oldestHandle);
      if (oldest?.orchestratorRunId !== undefined) {
        const attached = this.attachedByOrchestrator.get(oldest.orchestratorRunId);
        if (attached?.handle === oldestHandle) {
          this.attachedByOrchestrator.delete(oldest.orchestratorRunId);
        }
      }
      this.allocationsByHandle.delete(oldestHandle);
    }
    this.allocationsByHandle.set(handle, { final: false });
  }

  private markAllocationFinal(handle: PromptRunShadowModeBindingLease['handle']): void {
    const allocation = this.allocationsByHandle.get(handle);
    if (allocation !== undefined) allocation.final = true;
  }
}

function completed<T>(value: T): LifetimeCompleted<T> {
  return Object.freeze({ status: 'completed', value });
}

function contained(operation: LifetimeOperation, failure: LifetimeFailure): LifetimeContained {
  return Object.freeze({ status: 'contained', operation, failure });
}

function unavailable(reason: LifetimeUnavailable): LifetimeUnavailableResult {
  return Object.freeze({ status: 'unavailable', reason });
}

function ordinaryContinuationUnreserved(): PromptRunShadowModeReservedContinuationClaimResult<never> {
  return Object.freeze({ status: 'ordinary_unreserved' });
}

function reservedContinuationDenied(): PromptRunShadowModeReservedContinuationClaimResult<never> {
  return Object.freeze({
    status: 'reserved_denied',
    disposition: 'suppress_ordinary_candidate',
  });
}

function reservedContinuationClaimed<T>(
  value: T,
): PromptRunShadowModeReservedContinuationClaimResult<T> {
  return Object.freeze({
    status: 'reserved_claimed',
    disposition: 'suppress_ordinary_candidate' as const,
    value,
  });
}

function openingKey(requestRefId: string, taskRefId: string | undefined): string {
  return JSON.stringify([requestRefId, taskRefId ?? null]);
}

function copyPrincipal(
  input: PromptRunShadowModeClaimedPrincipal,
): PromptRunShadowModeClaimedPrincipal {
  exactObject(input, ['connectionId', 'claimedTeamId', 'claimedUserId']);
  return Object.freeze({
    connectionId: stableRef(input.connectionId, 'connection'),
    claimedTeamId: stableRef(input.claimedTeamId, 'claimed team'),
    claimedUserId: stableRef(input.claimedUserId, 'claimed user'),
  });
}

function samePrincipal(
  left: PromptRunShadowModeClaimedPrincipal,
  right: PromptRunShadowModeClaimedPrincipal,
): boolean {
  return (
    left.connectionId === right.connectionId &&
    left.claimedTeamId === right.claimedTeamId &&
    left.claimedUserId === right.claimedUserId
  );
}

function opaqueClaim(value: unknown): PromptRunShadowModeReservedContinuationClaim {
  if (value === null || typeof value !== 'object' || !Object.isFrozen(value)) {
    throw new Error('shadow binding continuation claim invalid');
  }
  return value as PromptRunShadowModeReservedContinuationClaim;
}

function copyContinuationCorrelation(
  input: PromptRunShadowModeContinuationCorrelation,
): PromptRunShadowModeContinuationCorrelation {
  exactObject(
    input,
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
  const hasSuccessorTaskRefId = Object.prototype.hasOwnProperty.call(input, 'successorTaskRefId');
  if (hasSuccessorTaskRefId && input.successorTaskRefId === undefined) {
    throw new Error('shadow binding continuation task presence invalid');
  }
  return Object.freeze({
    originalRequestRefId: requestRef(input.originalRequestRefId),
    successorRequestRefId: requestRef(input.successorRequestRefId),
    ...(input.successorTaskRefId === undefined
      ? {}
      : { successorTaskRefId: optionalTaskRef(input.successorTaskRefId) }),
    claimedPrincipal: copyPrincipal(input.claimedPrincipal),
    coordinationId: stableRef(input.coordinationId, 'coordination'),
    originalOrchestratorRunId: stableRef(input.originalOrchestratorRunId, 'orchestrator run'),
    subAgentRunId: stableRef(input.subAgentRunId, 'sub-agent run'),
  });
}

function requestRef(value: unknown): string {
  if (typeof value !== 'string' || !/^req-[a-z0-9][a-z0-9._-]{0,155}$/i.test(value)) {
    throw new Error('shadow binding lifetime request invalid');
  }
  return value;
}

function optionalTaskRef(value: unknown): string | undefined {
  return value === undefined ? undefined : valueFreeRef(value, 'task');
}

function stableRef(value: unknown, kind: string): string {
  if (
    typeof value !== 'string' ||
    value.length > 256 ||
    value.trim().length === 0 ||
    value.trim() !== value
  ) {
    throw new Error(`shadow binding lifetime ${kind} invalid`);
  }
  return value;
}

function valueFreeRef(value: unknown, kind: string): string {
  if (typeof value !== 'string' || !/^[a-z0-9][a-z0-9:._-]{0,159}$/i.test(value)) {
    throw new Error(`shadow binding lifetime ${kind} invalid`);
  }
  return value;
}

function safeExpiry(value: unknown): asserts value is number {
  if (!Number.isSafeInteger(value) || (value as number) < 0) {
    throw new Error('shadow binding lifetime expiry invalid');
  }
}

function continuationCommand(value: unknown): ContextEvidenceContinuationCommand {
  exactObject(value, [
    'kind',
    'status',
    'requestRefId',
    'orchestratorRunId',
    'subAgentRunId',
    'coordinationId',
    'evidenceKind',
    'loadedContext',
  ]);
  const command = value as ContextEvidenceContinuationCommand;
  if (
    command.kind !== 'resume_with_context_evidence' ||
    command.status !== 'ready' ||
    command.evidenceKind !== 'coordination_response' ||
    !Array.isArray(command.loadedContext)
  ) {
    throw new Error('shadow binding continuation command invalid');
  }
  requestRef(command.requestRefId);
  stableRef(command.orchestratorRunId, 'orchestrator run');
  stableRef(command.subAgentRunId, 'sub-agent run');
  const coordinationId = stableRef(command.coordinationId, 'coordination');
  for (const context of command.loadedContext) {
    exactObject(context, ['kind', 'label', 'excerpt', 'sourceRef']);
    if (
      context.kind !== 'coordination_response' ||
      typeof context.label !== 'string' ||
      typeof context.excerpt !== 'string' ||
      context.sourceRef !== coordinationId
    ) {
      throw new Error('shadow binding continuation context invalid');
    }
  }
  return command;
}

function snapshotContinuationCorrelation(
  command: ContextEvidenceContinuationCommand,
): ContinuationCommandCorrelation {
  return Object.freeze({
    requestRefId: command.requestRefId,
    orchestratorRunId: command.orchestratorRunId,
    coordinationId: command.coordinationId,
    subAgentRunId: command.subAgentRunId,
  });
}

function snapshotContinuationCommand(
  command: ContextEvidenceContinuationCommand,
): ContinuationCommandSnapshot {
  return Object.freeze({
    ...snapshotContinuationCorrelation(command),
    loadedContext: Object.freeze(
      command.loadedContext.map(context =>
        Object.freeze({
          kind: context.kind,
          label: context.label,
          excerpt: context.excerpt,
          sourceRef: context.sourceRef,
        }),
      ),
    ),
  });
}

function matchesCommandSnapshot(
  command: ContextEvidenceContinuationCommand,
  snapshot: ContinuationCommandSnapshot,
): boolean {
  try {
    return matchesCommandSnapshots(
      snapshotContinuationCommand(continuationCommand(command)),
      snapshot,
    );
  } catch {
    return false;
  }
}

function matchesCommandSnapshots(
  left: ContinuationCommandSnapshot,
  right: ContinuationCommandSnapshot,
): boolean {
  return (
    left.requestRefId === right.requestRefId &&
    left.orchestratorRunId === right.orchestratorRunId &&
    left.coordinationId === right.coordinationId &&
    left.subAgentRunId === right.subAgentRunId &&
    left.loadedContext.length === right.loadedContext.length &&
    left.loadedContext.every((context, index) => {
      const expected = right.loadedContext[index];
      return (
        expected !== undefined &&
        context.kind === expected.kind &&
        context.label === expected.label &&
        context.excerpt === expected.excerpt &&
        context.sourceRef === expected.sourceRef
      );
    })
  );
}

function directDataProperty(value: unknown, key: string): unknown {
  if (value === null || typeof value !== 'object') return undefined;
  const descriptor = Object.getOwnPropertyDescriptor(value, key);
  return descriptor !== undefined && 'value' in descriptor ? descriptor.value : undefined;
}

function isPromiseLike(value: unknown): boolean {
  if (value === null || (typeof value !== 'object' && typeof value !== 'function')) {
    return false;
  }
  return typeof Reflect.get(value, 'then') === 'function';
}

function strictReservationResult(
  value: unknown,
  priorRevision: number,
  expectedExpiresAt: number,
): {
  readonly revision: number;
  readonly reservationId: string;
  readonly expiresAt: number;
} {
  exactObject(value, ['state', 'revision', 'reservation']);
  const result = value as {
    readonly state: unknown;
    readonly revision: unknown;
    readonly reservation: unknown;
  };
  if (
    result.state !== 'reserved_for_continuation' ||
    !Number.isSafeInteger(result.revision) ||
    result.revision !== priorRevision + 1
  ) {
    throw new Error('shadow binding reservation result invalid');
  }
  exactObject(result.reservation, ['reservationId', 'expiresAt']);
  const reservation = result.reservation as {
    readonly reservationId: unknown;
    readonly expiresAt: unknown;
  };
  const reservationId = stableRef(reservation.reservationId, 'reservation');
  safeExpiry(reservation.expiresAt);
  if (reservation.expiresAt !== expectedExpiresAt) {
    throw new Error('shadow binding reservation expiry mismatch');
  }
  return Object.freeze({
    revision: result.revision as number,
    reservationId,
    expiresAt: reservation.expiresAt,
  });
}

function strictConsumedResult(
  value: unknown,
  priorRevision: number,
): PromptRunShadowModeAttemptCancellation {
  if (value === null || typeof value !== 'object' || !Object.isFrozen(value)) {
    throw new Error('shadow binding consume result invalid');
  }
  const keys = Reflect.ownKeys(value);
  if (
    keys.length !== 3 ||
    !keys.includes('state') ||
    !keys.includes('revision') ||
    !keys.includes('attemptCancellation')
  ) {
    throw new Error('shadow binding consume result invalid');
  }
  const state = Object.getOwnPropertyDescriptor(value, 'state');
  const revision = Object.getOwnPropertyDescriptor(value, 'revision');
  const cancellation = Object.getOwnPropertyDescriptor(value, 'attemptCancellation');
  if (
    state === undefined ||
    !('value' in state) ||
    state.value !== 'attached' ||
    state.enumerable !== true ||
    revision === undefined ||
    !('value' in revision) ||
    revision.value !== priorRevision + 1 ||
    !Number.isSafeInteger(revision.value) ||
    revision.enumerable !== true ||
    cancellation === undefined ||
    !('value' in cancellation) ||
    cancellation.value === null ||
    typeof cancellation.value !== 'object' ||
    !Object.isFrozen(cancellation.value)
  ) {
    throw new Error('shadow binding consume result invalid');
  }
  const capabilityKeys = Reflect.ownKeys(cancellation.value);
  const cancelAttempt = Object.getOwnPropertyDescriptor(cancellation.value, 'cancelAttempt');
  const releaseAttempt = Object.getOwnPropertyDescriptor(cancellation.value, 'releaseAttempt');
  if (
    capabilityKeys.length !== 2 ||
    !capabilityKeys.includes('cancelAttempt') ||
    !capabilityKeys.includes('releaseAttempt') ||
    cancelAttempt === undefined ||
    !('value' in cancelAttempt) ||
    typeof cancelAttempt.value !== 'function' ||
    cancelAttempt.enumerable !== false ||
    releaseAttempt === undefined ||
    !('value' in releaseAttempt) ||
    typeof releaseAttempt.value !== 'function' ||
    releaseAttempt.enumerable !== false
  ) {
    throw new Error('shadow binding consume attempt capability invalid');
  }
  return cancellation.value as PromptRunShadowModeAttemptCancellation;
}

function strictFinalResult(
  value: unknown,
  priorRevision: number,
  expectedState: 'cancelled',
): void {
  exactObject(value, ['state', 'revision']);
  const result = value as { readonly state: unknown; readonly revision: unknown };
  if (
    result.state !== expectedState ||
    !Number.isSafeInteger(result.revision) ||
    result.revision !== priorRevision + 1
  ) {
    throw new Error('shadow binding finalization result invalid');
  }
}

function exactObject(
  value: unknown,
  required: readonly string[],
  optional: readonly string[] = [],
): void {
  if (
    value === null ||
    typeof value !== 'object' ||
    Object.getPrototypeOf(value) !== Object.prototype
  ) {
    throw new Error('shadow binding lifetime input invalid');
  }
  const allowed = [...required, ...optional];
  const keys = Reflect.ownKeys(value);
  const descriptors = Object.getOwnPropertyDescriptors(value);
  if (
    keys.some(key => typeof key !== 'string' || !allowed.includes(key)) ||
    required.some(key => !keys.includes(key)) ||
    keys.some(key => {
      const descriptor = descriptors[key as string];
      return descriptor === undefined || !('value' in descriptor) || descriptor.enumerable !== true;
    })
  ) {
    throw new Error('shadow binding lifetime input invalid');
  }
}
