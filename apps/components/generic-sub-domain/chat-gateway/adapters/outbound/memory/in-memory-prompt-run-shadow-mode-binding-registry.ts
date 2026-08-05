import type {
  AttachPromptRunShadowModeBindingInput,
  ConsumePromptRunShadowModeBindingInput,
  CreatePromptRunShadowModeBindingCandidateInput,
  IssuePromptRunShadowModeTransitionReceiptInput,
  PromptRunShadowModeAttemptCancellation,
  PromptRunShadowModeBindingLease,
  PromptRunShadowModeBindingHandle,
  PromptRunShadowModeBindingRegistry,
  PromptRunShadowModeBindingSeed,
  PromptRunShadowModeBindingSeedClaimant,
  PromptRunShadowModeBindingSeedIssuer,
  PromptRunShadowModeBindingSeedReceipt,
  PromptRunShadowModeBindingState,
  PromptRunShadowModeBindingTransitionResult,
  PromptRunShadowModeBindingTransitionInput,
  PromptRunShadowModeClaimedPrincipal,
  PromptRunShadowModeTransitionReceipt,
  PromptRunShadowModeTransitionReceiptIssuer,
  ReservePromptRunShadowModeBindingInput,
  RetainPromptRunShadowModeBindingInput,
} from '../../../application/ports/outbound/run/prompt-run-shadow-mode-binding-registry.js';

interface MutableBindingRecord {
  readonly bindingId: string;
  requestRefId: string;
  readonly taskRefId?: string;
  readonly claimedPrincipal: PromptRunShadowModeClaimedPrincipal;
  seed: PromptRunShadowModeBindingSeed;
  state: PromptRunShadowModeBindingState;
  revision: number;
  attemptEpoch: number;
  readonly createdAt: number;
  expiresAt: number;
  orchestratorRunId?: string;
  retentionReason?: 'approval' | 'handoff_review';
  reservation?: {
    readonly reservationId: string;
    readonly coordinationId: string;
    readonly orchestratorRunId: string;
    readonly subAgentRunId: string;
    readonly expiresAt: number;
  };
  transitionReceipt?: PromptRunShadowModeTransitionReceipt;
}

interface IssuedTransitionReceipt {
  readonly bindingId: string;
  readonly revision: number;
  readonly reservationId: string;
  readonly decision: CopiedRuntimeTransitionDecision;
  readonly successorSeed: PromptRunShadowModeBindingSeed;
}

interface CopiedRuntimeTransitionDecision {
  readonly priorMode: PromptRunShadowModeBindingSeed['mode'];
  readonly requestedMode: PromptRunShadowModeBindingSeed['mode'];
  readonly effectiveMode: PromptRunShadowModeBindingSeed['mode'];
  readonly decision: 'allow';
  readonly reason: string;
  readonly policyVersion: string;
  readonly sessionState: 'active';
  readonly capabilityDecision: PromptRunShadowModeBindingSeed['capabilityDecision'];
  readonly budget: PromptRunShadowModeBindingSeed['budget'];
  readonly checks: Readonly<Record<(typeof TRANSITION_CHECK_KEYS)[number], boolean>>;
  readonly evidenceRefs: readonly string[];
  readonly zeroGrant: true;
  readonly hardSafety: 'preserved';
  readonly finalEdgeEnforcement: 'required';
}

export interface InMemoryPromptRunShadowModeBindingRegistryOptions {
  readonly capacity?: number;
  readonly now: () => number;
  readonly seedClaimant: PromptRunShadowModeBindingSeedClaimant;
}

const FINAL_STATES: readonly PromptRunShadowModeBindingState[] = ['cancelled', 'expired', 'closed'];

export class InMemoryPromptRunShadowModeBindingSeedAuthority
  implements PromptRunShadowModeBindingSeedIssuer, PromptRunShadowModeBindingSeedClaimant
{
  private readonly seeds = new WeakMap<
    PromptRunShadowModeBindingSeedReceipt,
    PromptRunShadowModeBindingSeed
  >();

  issue(seed: PromptRunShadowModeBindingSeed): PromptRunShadowModeBindingSeedReceipt {
    const copied = copySeed(seed);
    const receipt = Object.freeze({}) as PromptRunShadowModeBindingSeedReceipt;
    this.seeds.set(receipt, copied);
    return receipt;
  }

  claim<T>(
    receipt: PromptRunShadowModeBindingSeedReceipt,
    accept: (seed: PromptRunShadowModeBindingSeed) => T,
  ): T {
    const seed = this.seeds.get(receipt);
    if (seed === undefined) throw new Error('shadow binding seed receipt invalid');
    if (typeof accept !== 'function') throw new Error('shadow binding seed acceptor invalid');
    this.seeds.delete(receipt);
    try {
      return accept(seed);
    } catch (error) {
      this.seeds.set(receipt, seed);
      throw error;
    }
  }
}

export class InMemoryPromptRunShadowModeBindingRegistry
  implements PromptRunShadowModeBindingRegistry, PromptRunShadowModeTransitionReceiptIssuer
{
  private readonly records = new Map<string, MutableBindingRecord>();
  private readonly handles = new WeakMap<PromptRunShadowModeBindingHandle, string>();
  private readonly transitionReceipts = new WeakMap<
    PromptRunShadowModeTransitionReceipt,
    IssuedTransitionReceipt
  >();
  private readonly capacity: number;
  private readonly now: () => number;
  private readonly seedClaimant: PromptRunShadowModeBindingSeedClaimant;
  private sequence = 0;

  constructor(options: InMemoryPromptRunShadowModeBindingRegistryOptions) {
    exactObject(options, ['now', 'seedClaimant'], ['capacity']);
    const capacity = options.capacity ?? 256;
    if (!Number.isSafeInteger(capacity) || capacity <= 0 || capacity > 4_096) {
      throw new Error('shadow binding capacity invalid');
    }
    if (typeof options.now !== 'function') {
      throw new Error('shadow binding clock invalid');
    }
    if (
      options.seedClaimant === null ||
      typeof options.seedClaimant !== 'object' ||
      typeof options.seedClaimant.claim !== 'function'
    ) {
      throw new Error('shadow binding seed claimant invalid');
    }
    this.capacity = capacity;
    this.now = options.now;
    this.seedClaimant = options.seedClaimant;
  }

  createCandidate(
    input: CreatePromptRunShadowModeBindingCandidateInput,
  ): PromptRunShadowModeBindingLease {
    this.sweep();
    exactObject(
      input,
      ['requestRefId', 'claimedPrincipal', 'seedReceipt', 'expiresAt'],
      ['taskRefId'],
    );
    const now = this.currentTime();
    const requestRefId = requestRef(input.requestRefId);
    const taskRefId = optionalRef(input.taskRefId, 'task');
    const claimedPrincipal = copyPrincipal(input.claimedPrincipal);
    const expiresAt = futureTime(input.expiresAt, now);
    return this.seedClaimant.claim(input.seedReceipt, seed => {
      const copiedSeed = copySeed(seed);
      this.evictOldestIfFull();
      const bindingId = `shadow-binding-${++this.sequence}`;
      const handle = Object.freeze({}) as PromptRunShadowModeBindingHandle;
      this.handles.set(handle, bindingId);
      this.records.set(bindingId, {
        bindingId,
        requestRefId,
        ...(taskRefId === undefined ? {} : { taskRefId }),
        claimedPrincipal,
        seed: copiedSeed,
        state: 'candidate',
        revision: 0,
        attemptEpoch: 0,
        createdAt: now,
        expiresAt,
      });
      let closed = false;
      const lease = {} as PromptRunShadowModeBindingLease;
      Object.defineProperties(lease, {
        handle: { value: handle, enumerable: false },
        revision: { value: 0, enumerable: false },
        discard: {
          value: (): void => {
            if (closed) return;
            this.discardCandidate(handle);
            closed = true;
          },
          enumerable: false,
        },
      });
      return Object.freeze(lease);
    });
  }

  attach(input: AttachPromptRunShadowModeBindingInput): PromptRunShadowModeBindingTransitionResult {
    this.sweep();
    exactObject(input, ['handle', 'expectedRevision', 'orchestratorRunId']);
    const record = this.transitionRecord(input);
    requireState(record, ['candidate']);
    const orchestratorRunId = stableRef(input.orchestratorRunId, 'orchestrator run');
    record.state = 'attached';
    record.attemptEpoch += 1;
    record.orchestratorRunId = orchestratorRunId;
    record.revision += 1;
    return resultOf(record, this.attemptCancellationFor(record));
  }

  retain(input: RetainPromptRunShadowModeBindingInput): PromptRunShadowModeBindingTransitionResult {
    this.sweep();
    exactObject(input, ['handle', 'expectedRevision', 'reason']);
    const record = this.transitionRecord(input);
    requireState(record, ['attached', 'retained']);
    if (input.reason !== 'approval' && input.reason !== 'handoff_review') {
      throw new Error('shadow binding retention reason invalid');
    }
    record.state = 'retained';
    record.retentionReason = input.reason;
    record.revision += 1;
    return resultOf(record);
  }

  reserve(
    input: ReservePromptRunShadowModeBindingInput,
  ): PromptRunShadowModeBindingTransitionResult {
    this.sweep();
    exactObject(
      input,
      [
        'handle',
        'expectedRevision',
        'requestRefId',
        'claimedPrincipal',
        'coordinationId',
        'orchestratorRunId',
        'subAgentRunId',
        'expiresAt',
      ],
      ['taskRefId'],
    );
    const record = this.transitionRecord(input);
    requireState(record, ['attached', 'retained']);
    if (record.requestRefId !== requestRef(input.requestRefId)) {
      throw new Error('shadow binding request mismatch');
    }
    if (record.taskRefId !== optionalRef(input.taskRefId, 'task')) {
      throw new Error('shadow binding task mismatch');
    }
    if (!samePrincipal(record.claimedPrincipal, copyPrincipal(input.claimedPrincipal))) {
      throw new Error('shadow binding principal mismatch');
    }
    const orchestratorRunId = stableRef(input.orchestratorRunId, 'orchestrator run');
    if (record.orchestratorRunId !== orchestratorRunId) {
      throw new Error('shadow binding orchestrator mismatch');
    }
    const expiresAt = futureTime(input.expiresAt, this.currentTime());
    const subAgentRunId = stableRef(input.subAgentRunId, 'sub-agent run');
    const coordinationId = stableRef(input.coordinationId, 'coordination');
    const reservationId = `shadow-reservation-${++this.sequence}`;
    record.state = 'reserved_for_continuation';
    record.expiresAt = expiresAt;
    record.retentionReason = undefined;
    record.reservation = {
      reservationId,
      coordinationId,
      orchestratorRunId,
      subAgentRunId,
      expiresAt,
    };
    record.revision += 1;
    return resultOf(record);
  }

  issue(
    input: IssuePromptRunShadowModeTransitionReceiptInput,
  ): PromptRunShadowModeTransitionReceipt {
    this.sweep();
    exactObject(input, [
      'handle',
      'expectedRevision',
      'reservationId',
      'decision',
      'successorSeed',
    ]);
    const record = this.transitionRecord(input);
    requireState(record, ['reserved_for_continuation']);
    const reservationId = stableRef(input.reservationId, 'reservation');
    if (record.reservation?.reservationId !== reservationId) {
      throw new Error('shadow binding reservation mismatch');
    }
    const decision = copyTransitionDecision(input.decision);
    const successorSeed = copySeed(input.successorSeed);
    validateTransitionCoherence(record.seed, successorSeed, decision);
    const receipt = Object.freeze({}) as PromptRunShadowModeTransitionReceipt;
    if (record.transitionReceipt !== undefined) {
      this.transitionReceipts.delete(record.transitionReceipt);
    }
    this.transitionReceipts.set(receipt, {
      bindingId: record.bindingId,
      revision: record.revision,
      reservationId,
      decision,
      successorSeed,
    });
    record.transitionReceipt = receipt;
    return receipt;
  }

  consume(
    input: ConsumePromptRunShadowModeBindingInput,
  ): PromptRunShadowModeBindingTransitionResult {
    this.sweep();
    exactObject(
      input,
      [
        'handle',
        'expectedRevision',
        'originalRequestRefId',
        'reservationId',
        'coordinationId',
        'originalOrchestratorRunId',
        'subAgentRunId',
        'successorRequestRefId',
        'successorOrchestratorRunId',
        'successorExpiresAt',
        'claimedPrincipal',
        'transitionReceipt',
      ],
      ['successorTaskRefId'],
    );
    const record = this.transitionRecord(input);
    requireState(record, ['reserved_for_continuation']);
    if (record.requestRefId !== requestRef(input.originalRequestRefId)) {
      throw new Error('shadow binding original request mismatch');
    }
    const reservationId = stableRef(input.reservationId, 'reservation');
    if (record.reservation?.reservationId !== reservationId) {
      throw new Error('shadow binding reservation mismatch');
    }
    if (
      record.reservation.coordinationId !== stableRef(input.coordinationId, 'coordination') ||
      record.reservation.orchestratorRunId !==
        stableRef(input.originalOrchestratorRunId, 'orchestrator run') ||
      record.reservation.subAgentRunId !== stableRef(input.subAgentRunId, 'sub-agent run')
    ) {
      throw new Error('shadow binding reservation correlation mismatch');
    }
    const principal = copyPrincipal(input.claimedPrincipal);
    if (!samePrincipal(record.claimedPrincipal, principal)) {
      throw new Error('shadow binding principal mismatch');
    }
    const successorTaskRefId = optionalRef(input.successorTaskRefId, 'task');
    if (record.taskRefId !== successorTaskRefId) {
      throw new Error('shadow binding task mismatch');
    }
    const receipt = this.transitionReceipts.get(input.transitionReceipt);
    if (
      receipt === undefined ||
      record.transitionReceipt !== input.transitionReceipt ||
      receipt.bindingId !== record.bindingId ||
      receipt.revision !== record.revision ||
      receipt.reservationId !== reservationId
    ) {
      throw new Error('shadow binding transition receipt invalid');
    }
    validateTransitionCoherence(record.seed, receipt.successorSeed, receipt.decision);
    const successorExpiresAt = futureTime(input.successorExpiresAt, this.currentTime());
    const successorRequestRefId = requestRef(input.successorRequestRefId);
    const successorOrchestratorRunId = stableRef(
      input.successorOrchestratorRunId,
      'successor orchestrator run',
    );
    this.transitionReceipts.delete(input.transitionReceipt);
    record.transitionReceipt = undefined;
    record.seed = receipt.successorSeed;
    record.requestRefId = successorRequestRefId;
    record.orchestratorRunId = successorOrchestratorRunId;
    record.expiresAt = successorExpiresAt;
    record.state = 'attached';
    record.reservation = undefined;
    if (record.transitionReceipt !== undefined) {
      this.transitionReceipts.delete(record.transitionReceipt);
      record.transitionReceipt = undefined;
    }
    record.revision += 1;
    record.attemptEpoch += 1;
    return resultOf(record, this.attemptCancellationFor(record));
  }

  terminal(
    input: PromptRunShadowModeBindingTransitionInput,
  ): PromptRunShadowModeBindingTransitionResult {
    this.sweep();
    exactObject(input, ['handle', 'expectedRevision']);
    const record = this.transitionRecord(input);
    if (record.state === 'reserved_for_continuation') return resultOf(record);
    requireState(record, ['candidate', 'attached', 'retained']);
    return this.finalize(record, 'closed');
  }

  cancel(
    input: PromptRunShadowModeBindingTransitionInput,
  ): PromptRunShadowModeBindingTransitionResult {
    this.sweep();
    exactObject(input, ['handle', 'expectedRevision']);
    const record = this.recordForHandle(input.handle);
    validateRevision(input.expectedRevision);
    if (record.state === 'cancelled') return resultOf(record);
    if (FINAL_STATES.includes(record.state)) throw new Error('shadow binding already final');
    if (record.revision !== input.expectedRevision) {
      throw new Error('shadow binding revision stale');
    }
    requireState(record, ['candidate', 'attached', 'retained', 'reserved_for_continuation']);
    return this.finalize(record, 'cancelled');
  }

  expire(
    input: PromptRunShadowModeBindingTransitionInput,
  ): PromptRunShadowModeBindingTransitionResult {
    this.sweep();
    exactObject(input, ['handle', 'expectedRevision']);
    const record = this.recordForHandle(input.handle);
    validateRevision(input.expectedRevision);
    if (record.state === 'expired') return resultOf(record);
    if (FINAL_STATES.includes(record.state)) throw new Error('shadow binding already final');
    if (record.revision !== input.expectedRevision) {
      throw new Error('shadow binding revision stale');
    }
    requireState(record, ['candidate', 'attached', 'retained', 'reserved_for_continuation']);
    if (record.expiresAt > this.currentTime()) throw new Error('shadow binding not expired');
    return this.finalize(record, 'expired');
  }

  private transitionRecord(input: PromptRunShadowModeBindingTransitionInput): MutableBindingRecord {
    const record = this.recordForHandle(input.handle);
    validateRevision(input.expectedRevision);
    if (record.revision !== input.expectedRevision)
      throw new Error('shadow binding revision stale');
    if (FINAL_STATES.includes(record.state)) throw new Error('shadow binding already final');
    return record;
  }

  private recordForHandle(handle: PromptRunShadowModeBindingHandle): MutableBindingRecord {
    const bindingId = this.handles.get(handle);
    const record = bindingId === undefined ? undefined : this.records.get(bindingId);
    if (record === undefined) throw new Error('shadow binding missing');
    return record;
  }

  private finalize(
    record: MutableBindingRecord,
    state: Extract<PromptRunShadowModeBindingState, 'cancelled' | 'expired' | 'closed'>,
  ): PromptRunShadowModeBindingTransitionResult {
    record.state = state;
    record.reservation = undefined;
    if (record.transitionReceipt !== undefined) {
      this.transitionReceipts.delete(record.transitionReceipt);
      record.transitionReceipt = undefined;
    }
    record.retentionReason = undefined;
    record.revision += 1;
    return resultOf(record);
  }

  private discardCandidate(handle: PromptRunShadowModeBindingHandle): void {
    this.sweep();
    const bindingId = this.handles.get(handle);
    if (bindingId === undefined) return;
    const record = this.records.get(bindingId);
    if (record === undefined || FINAL_STATES.includes(record.state)) return;
    if (record.state !== 'candidate') return;
    this.finalize(record, 'closed');
  }

  private attemptCancellationFor(
    record: MutableBindingRecord,
  ): PromptRunShadowModeAttemptCancellation {
    const bindingId = record.bindingId;
    const epoch = record.attemptEpoch;
    const orchestratorRunId = record.orchestratorRunId;
    if (orchestratorRunId === undefined) {
      throw new Error('shadow binding attempt owner missing');
    }
    let settled = false;
    const capability = {} as PromptRunShadowModeAttemptCancellation;
    Object.defineProperties(capability, {
      cancelAttempt: {
        value: (): void => {
          if (settled) return;
          this.cancelAttempt(bindingId, epoch, orchestratorRunId);
          settled = true;
        },
        enumerable: false,
      },
      releaseAttempt: {
        value: (): void => {
          settled = true;
        },
        enumerable: false,
      },
    });
    return Object.freeze(capability);
  }

  private cancelAttempt(bindingId: string, epoch: number, orchestratorRunId: string): void {
    this.sweep();
    const record = this.records.get(bindingId);
    if (
      record === undefined ||
      FINAL_STATES.includes(record.state) ||
      record.attemptEpoch !== epoch ||
      record.orchestratorRunId !== orchestratorRunId
    ) {
      return;
    }
    requireState(record, ['attached', 'retained', 'reserved_for_continuation']);
    this.finalize(record, 'cancelled');
  }

  private sweep(exceptBindingId?: string): void {
    const now = this.currentTime();
    for (const record of this.records.values()) {
      if (
        record.bindingId !== exceptBindingId &&
        !FINAL_STATES.includes(record.state) &&
        record.expiresAt <= now
      ) {
        this.finalize(record, 'expired');
      }
    }
  }

  private currentTime(): number {
    const value = this.now();
    if (!Number.isSafeInteger(value) || value < 0) throw new Error('shadow binding clock invalid');
    return value;
  }

  private evictOldestIfFull(): void {
    if (this.records.size < this.capacity) return;
    const oldest = this.records.keys().next().value as string | undefined;
    if (oldest !== undefined) {
      const record = this.records.get(oldest);
      if (record?.transitionReceipt !== undefined) {
        this.transitionReceipts.delete(record.transitionReceipt);
      }
      this.records.delete(oldest);
    }
  }
}

function resultOf(
  record: MutableBindingRecord,
  attemptCancellation?: PromptRunShadowModeAttemptCancellation,
): PromptRunShadowModeBindingTransitionResult {
  const result = {
    state: record.state,
    revision: record.revision,
    ...(record.reservation === undefined
      ? {}
      : {
          reservation: {
            reservationId: record.reservation.reservationId,
            expiresAt: record.reservation.expiresAt,
          },
        }),
  } as PromptRunShadowModeBindingTransitionResult;
  if (attemptCancellation !== undefined) {
    Object.defineProperty(result, 'attemptCancellation', {
      value: attemptCancellation,
      enumerable: false,
    });
  }
  return deepFreeze(result);
}

function copySeed(input: PromptRunShadowModeBindingSeed): PromptRunShadowModeBindingSeed {
  exactObject(input, [
    'schemaVersion',
    'mode',
    'policyVersion',
    'workstreams',
    'capabilityRequests',
    'capabilityDecision',
    'workspaceStatus',
    'budget',
    'evidenceRefs',
    'zeroGrant',
    'hardSafety',
    'finalEdgeEnforcement',
  ]);
  if (input.schemaVersion !== 1 || !MODES.includes(input.mode)) seedInvalid();
  const policyVersion = valueFreeRef(input.policyVersion, 'policy');
  plainArray(input.workstreams);
  if (
    input.workstreams.some(item => !WORKSTREAMS.includes(item)) ||
    new Set(input.workstreams).size !== input.workstreams.length
  ) {
    seedInvalid();
  }
  plainArray(input.capabilityRequests);
  const capabilityRequests = input.capabilityRequests.map(request => {
    exactObject(request, ['capabilityId', 'requirement', 'evidenceRefs']);
    if (!CAPABILITIES.includes(request.capabilityId)) seedInvalid();
    if (request.requirement !== 'required' && request.requirement !== 'optional') seedInvalid();
    return deepFreeze({
      capabilityId: request.capabilityId,
      requirement: request.requirement,
      evidenceRefs: copyRefs(request.evidenceRefs),
    });
  });
  if (
    new Set(capabilityRequests.map(request => request.capabilityId)).size !==
    capabilityRequests.length
  ) {
    seedInvalid();
  }
  const capabilityDecision = copyCapabilityDecision(input.capabilityDecision);
  const requestedCapabilityIds = capabilityRequests.map(request => request.capabilityId);
  const decidedCapabilityIds = [
    ...capabilityDecision.allowedCapabilityIds,
    ...capabilityDecision.degradedCapabilityIds,
    ...capabilityDecision.deniedCapabilityIds,
  ];
  if (
    requestedCapabilityIds.length !== decidedCapabilityIds.length ||
    requestedCapabilityIds.some(capabilityId => !decidedCapabilityIds.includes(capabilityId))
  ) {
    seedInvalid();
  }
  if (!WORKSPACE_STATUSES.includes(input.workspaceStatus)) seedInvalid();
  const budget = copyBudget(input.budget);
  if (
    input.zeroGrant !== true ||
    input.hardSafety !== 'preserved' ||
    input.finalEdgeEnforcement !== 'required'
  ) {
    seedInvalid();
  }
  return deepFreeze({
    schemaVersion: 1,
    mode: input.mode,
    policyVersion,
    workstreams: [...input.workstreams],
    capabilityRequests,
    capabilityDecision,
    workspaceStatus: input.workspaceStatus,
    budget,
    evidenceRefs: copyRefs(input.evidenceRefs),
    zeroGrant: true,
    hardSafety: 'preserved',
    finalEdgeEnforcement: 'required',
  });
}

function copyCapabilityDecision(
  input: PromptRunShadowModeBindingSeed['capabilityDecision'],
): PromptRunShadowModeBindingSeed['capabilityDecision'] {
  exactObject(
    input,
    [
      'decision',
      'allowedCapabilityIds',
      'degradedCapabilityIds',
      'deniedCapabilityIds',
      'requiredActions',
      'zeroGrant',
    ],
    ['stopCondition'],
  );
  if (!DECISIONS.includes(input.decision) || input.zeroGrant !== true) seedInvalid();
  for (const list of [
    input.allowedCapabilityIds,
    input.degradedCapabilityIds,
    input.deniedCapabilityIds,
  ]) {
    plainArray(list);
    if (list.some(item => !CAPABILITIES.includes(item)) || new Set(list).size !== list.length) {
      seedInvalid();
    }
  }
  const allCapabilityIds = [
    ...input.allowedCapabilityIds,
    ...input.degradedCapabilityIds,
    ...input.deniedCapabilityIds,
  ];
  if (new Set(allCapabilityIds).size !== allCapabilityIds.length) seedInvalid();
  plainArray(input.requiredActions);
  if (input.requiredActions.some(action => !REQUIRED_ACTIONS.includes(action as never))) {
    seedInvalid();
  }
  if (new Set(input.requiredActions).size !== input.requiredActions.length) seedInvalid();
  if (input.stopCondition !== undefined && !STOP_CONDITIONS.includes(input.stopCondition)) {
    seedInvalid();
  }
  return deepFreeze({
    decision: input.decision,
    allowedCapabilityIds: [...input.allowedCapabilityIds],
    degradedCapabilityIds: [...input.degradedCapabilityIds],
    deniedCapabilityIds: [...input.deniedCapabilityIds],
    requiredActions: [...input.requiredActions],
    ...(input.stopCondition === undefined ? {} : { stopCondition: input.stopCondition }),
    zeroGrant: true,
  });
}

function copyTransitionDecision(input: unknown): CopiedRuntimeTransitionDecision {
  exactObject(
    input,
    [
      'priorMode',
      'requestedMode',
      'effectiveMode',
      'decision',
      'reason',
      'policyVersion',
      'sessionState',
      'capabilityDecision',
      'budget',
      'checks',
      'evidenceRefs',
      'zeroGrant',
      'hardSafety',
      'finalEdgeEnforcement',
    ],
    ['stopReason'],
  );
  const decision = input as {
    readonly priorMode: unknown;
    readonly requestedMode: unknown;
    readonly effectiveMode: unknown;
    readonly decision: unknown;
    readonly reason: unknown;
    readonly policyVersion: unknown;
    readonly sessionState: unknown;
    readonly capabilityDecision: PromptRunShadowModeBindingSeed['capabilityDecision'];
    readonly budget: PromptRunShadowModeBindingSeed['budget'];
    readonly checks: Readonly<Record<(typeof TRANSITION_CHECK_KEYS)[number], unknown>>;
    readonly evidenceRefs: readonly string[];
    readonly stopReason?: unknown;
    readonly zeroGrant: unknown;
    readonly hardSafety: unknown;
    readonly finalEdgeEnforcement: unknown;
  };
  if (
    !MODES.includes(decision.priorMode as never) ||
    !MODES.includes(decision.requestedMode as never) ||
    !MODES.includes(decision.effectiveMode as never) ||
    decision.decision !== 'allow' ||
    decision.sessionState !== 'active' ||
    Object.prototype.hasOwnProperty.call(decision, 'stopReason') ||
    decision.zeroGrant !== true ||
    decision.hardSafety !== 'preserved' ||
    decision.finalEdgeEnforcement !== 'required'
  ) {
    throw new Error('shadow binding transition decision invalid');
  }
  const reason = valueFreeRef(decision.reason, 'transition reason');
  const policyVersion = valueFreeRef(decision.policyVersion, 'policy');
  const capabilityDecision = copyCapabilityDecision(decision.capabilityDecision);
  const budget = copyBudget(decision.budget);
  exactObject(decision.checks, TRANSITION_CHECK_KEYS);
  const checks = Object.fromEntries(
    TRANSITION_CHECK_KEYS.map(key => {
      const value = decision.checks[key];
      if (typeof value !== 'boolean') {
        throw new Error('shadow binding transition checks invalid');
      }
      return [key, value];
    }),
  ) as unknown as CopiedRuntimeTransitionDecision['checks'];
  return deepFreeze({
    priorMode: decision.priorMode as PromptRunShadowModeBindingSeed['mode'],
    requestedMode: decision.requestedMode as PromptRunShadowModeBindingSeed['mode'],
    effectiveMode: decision.effectiveMode as PromptRunShadowModeBindingSeed['mode'],
    decision: 'allow',
    reason,
    policyVersion,
    sessionState: 'active',
    capabilityDecision,
    budget,
    checks,
    evidenceRefs: copyRefs(decision.evidenceRefs),
    zeroGrant: true,
    hardSafety: 'preserved',
    finalEdgeEnforcement: 'required',
  });
}

function validateTransitionCoherence(
  currentSeed: PromptRunShadowModeBindingSeed,
  successorSeed: PromptRunShadowModeBindingSeed,
  decision: CopiedRuntimeTransitionDecision,
): void {
  if (
    decision.priorMode !== currentSeed.mode ||
    decision.requestedMode !== decision.effectiveMode ||
    decision.effectiveMode !== successorSeed.mode ||
    decision.policyVersion !== currentSeed.policyVersion ||
    decision.policyVersion !== successorSeed.policyVersion ||
    !sameCapabilityDecision(decision.capabilityDecision, successorSeed.capabilityDecision) ||
    !sameBudget(decision.budget, successorSeed.budget) ||
    decision.evidenceRefs.some(ref => !successorSeed.evidenceRefs.includes(ref))
  ) {
    throw new Error('shadow binding transition coherence invalid');
  }
}

function copyBudget(
  input: PromptRunShadowModeBindingSeed['budget'],
): PromptRunShadowModeBindingSeed['budget'] {
  exactObject(input, BUDGET_KEYS);
  const budget = Object.fromEntries(
    BUDGET_KEYS.map(key => {
      const value = input[key];
      if (!Number.isSafeInteger(value) || value < 0 || value > 1_000_000) seedInvalid();
      return [key, value];
    }),
  ) as unknown as PromptRunShadowModeBindingSeed['budget'];
  if (budget.parallelismBudget > Math.max(1, budget.workerBudget)) seedInvalid();
  return deepFreeze(budget);
}

function sameBudget(
  left: PromptRunShadowModeBindingSeed['budget'],
  right: PromptRunShadowModeBindingSeed['budget'],
): boolean {
  return BUDGET_KEYS.every(key => left[key] === right[key]);
}

function sameCapabilityDecision(
  left: PromptRunShadowModeBindingSeed['capabilityDecision'],
  right: PromptRunShadowModeBindingSeed['capabilityDecision'],
): boolean {
  return (
    left.decision === right.decision &&
    left.stopCondition === right.stopCondition &&
    left.zeroGrant === right.zeroGrant &&
    sameStringArray(left.allowedCapabilityIds, right.allowedCapabilityIds) &&
    sameStringArray(left.degradedCapabilityIds, right.degradedCapabilityIds) &&
    sameStringArray(left.deniedCapabilityIds, right.deniedCapabilityIds) &&
    sameStringArray(left.requiredActions, right.requiredActions)
  );
}

function sameStringArray(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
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
    throw new Error('shadow binding material invalid');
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
    throw new Error('shadow binding material invalid');
  }
}

function plainArray(value: unknown): asserts value is readonly unknown[] {
  if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype) {
    throw new Error('shadow binding material invalid');
  }
  const keys = Reflect.ownKeys(value);
  const descriptors = Object.getOwnPropertyDescriptors(value);
  if (
    value.length > 64 ||
    keys.length !== value.length + 1 ||
    keys.some(key => {
      if (key === 'length') return false;
      if (typeof key !== 'string' || !/^(0|[1-9][0-9]*)$/.test(key)) return true;
      const index = Number(key);
      const descriptor = descriptors[key];
      return (
        index >= value.length ||
        descriptor === undefined ||
        !('value' in descriptor) ||
        descriptor.enumerable !== true
      );
    })
  ) {
    throw new Error('shadow binding material invalid');
  }
}

function copyRefs(value: readonly string[]): readonly string[] {
  plainArray(value);
  if (value.length === 0 || new Set(value).size !== value.length) {
    throw new Error('shadow binding evidence invalid');
  }
  return Object.freeze(value.map(ref => valueFreeRef(ref, 'evidence')));
}

function stableRef(value: unknown, kind: string): string {
  if (
    typeof value !== 'string' ||
    value.length > 256 ||
    value.trim().length === 0 ||
    value.trim() !== value
  ) {
    throw new Error(`shadow binding ${kind} invalid`);
  }
  return value;
}

function valueFreeRef(value: unknown, kind: string): string {
  if (typeof value !== 'string' || !/^[a-z0-9][a-z0-9:._-]{0,159}$/i.test(value)) {
    throw new Error(`shadow binding ${kind} invalid`);
  }
  return value;
}

function requestRef(value: unknown): string {
  if (typeof value !== 'string' || !/^req-[a-z0-9][a-z0-9._-]{0,155}$/i.test(value)) {
    throw new Error('shadow binding request invalid');
  }
  return value;
}

function optionalRef(value: unknown, kind: string): string | undefined {
  return value === undefined ? undefined : valueFreeRef(value, kind);
}

function futureTime(value: unknown, now: number): number {
  if (!Number.isSafeInteger(value) || (value as number) <= now) {
    throw new Error('shadow binding expiry invalid');
  }
  return value as number;
}

function validateRevision(value: unknown): asserts value is number {
  if (!Number.isSafeInteger(value) || (value as number) < 0) {
    throw new Error('shadow binding revision invalid');
  }
}

function requireState(
  record: MutableBindingRecord,
  states: readonly PromptRunShadowModeBindingState[],
): void {
  if (!states.includes(record.state)) throw new Error('shadow binding transition invalid');
}

function seedInvalid(): never {
  throw new Error('shadow binding seed invalid');
}

function deepFreeze<T>(value: T): T {
  if (Array.isArray(value)) value.forEach(deepFreeze);
  else if (value !== null && typeof value === 'object') Object.values(value).forEach(deepFreeze);
  return Object.freeze(value);
}

const MODES = ['communication', 'single_task', 'loop', 'deep_loop'] as const;
const WORKSTREAMS = [
  'planning',
  'design',
  'implementation',
  'frontend_implementation',
  'backend_implementation',
  'review',
] as const;
const CAPABILITIES = [
  'model.generate',
  'artifact.session.write',
  'workspace.read',
  'workspace.write',
  'tool.local.read',
  'agent.reviewer.dispatch',
  'agent.worker.dispatch',
  'external.destructive',
] as const;
const DECISIONS = [
  'allow',
  'allow_degraded',
  'require_context',
  'require_approval',
  'block',
] as const;
const REQUIRED_ACTIONS = [
  'owner_approval_required',
  'workspace_read_authority_required',
  'workspace_write_authority_required',
] as const;
const STOP_CONDITIONS = [
  'before_workspace_read',
  'before_workspace_write',
  'before_external_edge',
] as const;
const WORKSPACE_STATUSES = ['not_requested', 'unavailable', 'present_untrusted'] as const;
const BUDGET_KEYS = [
  'contextTokenBudget',
  'costBudget',
  'workerBudget',
  'retryBudget',
  'loopBudget',
  'parallelismBudget',
] as const;
const TRANSITION_CHECK_KEYS = [
  'contextReevaluated',
  'capabilityReevaluated',
  'budgetReevaluated',
  'cancellationChecked',
  'freshWorkerCostBudget',
] as const;
