import type {
  PromptRunShadowModeAttemptCancellation,
  PromptRunShadowModeBindingLease,
  PromptRunShadowModeBindingRegistry,
  PromptRunShadowModeBindingSeedReceipt,
  PromptRunShadowModeClaimedPrincipal,
} from '../../../../ports/outbound/run/prompt-run-shadow-mode-binding-registry.js';

declare const promptRunShadowModeLifetimeCandidateBrand: unique symbol;

/** Process-local only. It is deliberately neither serializable nor a public DTO. */
interface PromptRunShadowModeLifetimeCandidate {
  readonly [promptRunShadowModeLifetimeCandidateBrand]: true;
}

interface StagedOpeningSeed {
  readonly seedReceipt: PromptRunShadowModeBindingSeedReceipt;
}

interface LocalCandidate {
  readonly lease: PromptRunShadowModeBindingLease;
  readonly expiresAt: number;
  busy: boolean;
}

interface AttachedBinding {
  readonly handle: PromptRunShadowModeBindingLease['handle'];
  readonly expiresAt: number;
  revision: number;
  busy: boolean;
}

interface BindingAllocation {
  orchestratorRunId?: string;
  final: boolean;
}

type LifetimeOperation =
  | 'stage'
  | 'create_candidate'
  | 'discard'
  | 'attach'
  | 'retain'
  | 'terminal';

type LifetimeFailure =
  | 'invalid_input'
  | 'registry_rejected'
  | 'candidate_busy'
  | 'binding_busy'
  | 'orchestrator_conflict'
  | 'attempt_capability_missing';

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

interface AttachedLifetime {
  readonly attemptCancellation: PromptRunShadowModeAttemptCancellation;
}

interface TerminalDisposition {
  readonly disposition: 'closed' | 'already_absent' | 'reservation_preserved';
}

/**
 * Application-private singleton owner for the ordinary opening/attachment lifetime.
 *
 * Composition is expected to create one instance. The owner intentionally exposes no
 * reservation, consume, transition-authorizer, or cancellation-claimant operation.
 */
export class PromptRunShadowModeBindingLifetimeOwner {
  private readonly stagedOpeningSeeds = new Map<string, StagedOpeningSeed>();
  private readonly seenOpeningSeedReceipts = new WeakSet<PromptRunShadowModeBindingSeedReceipt>();
  private readonly localCandidates = new WeakMap<
    PromptRunShadowModeLifetimeCandidate,
    LocalCandidate
  >();
  private readonly attachedByOrchestrator = new Map<string, AttachedBinding>();
  /** Mirrors registry allocation order, including bounded final tombstones. */
  private readonly allocationsByHandle = new Map<
    PromptRunShadowModeBindingLease['handle'],
    BindingAllocation
  >();

  constructor(
    private readonly registry: PromptRunShadowModeBindingRegistry,
    private readonly lifetimeCapacity = 256,
    private readonly now: () => number = Date.now,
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
    try {
      exactObject(input, ['requestRefId', 'claimedPrincipal', 'expiresAt'], ['taskRefId']);
      const requestRefId = requestRef(input.requestRefId);
      const taskRefId = optionalTaskRef(input.taskRefId);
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
        requestRefId: input.requestRefId,
        ...(input.taskRefId === undefined ? {} : { taskRefId: input.taskRefId }),
        claimedPrincipal,
        seedReceipt: staged.seedReceipt,
        expiresAt: input.expiresAt,
      });
      this.recordAllocation(lease.handle);
      const candidate = Object.freeze({}) as PromptRunShadowModeLifetimeCandidate;
      this.localCandidates.set(candidate, { lease, expiresAt: input.expiresAt, busy: false });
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
        expiresAt: local.expiresAt,
        revision: attached.revision,
        busy: false,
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
      const terminal = this.registry.terminal({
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
            }
            this.markAllocationFinal(attached.handle);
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
