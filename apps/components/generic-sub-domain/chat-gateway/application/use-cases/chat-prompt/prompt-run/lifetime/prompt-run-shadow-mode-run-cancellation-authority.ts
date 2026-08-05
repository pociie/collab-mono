import type { OrchestratorRun, SubAgentRun } from '../../../../../domain/prompt-run/index.js';
import type {
  IssuePromptRunShadowModeRunCancellationChallengeInput,
  PromptRunShadowModeContinuationCorrelation,
  PromptRunShadowModePreparedSuccessorGeneration,
  PromptRunShadowModeRunCancellationChallenge,
  PromptRunShadowModeRunCancellationChallengeIssuer,
  PromptRunShadowModeRunCancellationClaimant,
} from '../../../../ports/outbound/run/prompt-run-shadow-mode-binding-registry.js';

export interface PromptRunShadowModeCancellationRuns {
  getOrchestratorRun(id: string): OrchestratorRun | undefined;
  getSubAgentRun(id: string): SubAgentRun | undefined;
  isCancelled(run: OrchestratorRun | SubAgentRun | undefined): boolean;
}

interface ExactRunSet {
  readonly oldOrchestrator: OrchestratorRun;
  readonly subAgent: SubAgentRun;
  readonly successorOrchestrator: OrchestratorRun;
}

interface ChallengeRecord {
  readonly generation: PromptRunShadowModePreparedSuccessorGeneration;
  readonly correlation: PromptRunShadowModeContinuationCorrelation;
  readonly successorOrchestratorRunId: string;
  readonly oldOrchestrator: WeakRef<OrchestratorRun>;
  readonly subAgent: WeakRef<SubAgentRun>;
  readonly successorOrchestrator: WeakRef<OrchestratorRun>;
  readonly issuedAt: number;
  readonly expiresAt: number;
}

interface ActiveEvaluation {
  readonly identity: object;
  invalidated: boolean;
}

const DEFAULT_CAPACITY = 256;
const DEFAULT_TTL_MS = 30_000;
const MAX_TTL_MS = 300_000;

/** Bounded process-local proof owner. It reads run state but never mutates or owns it. */
export class PromptRunShadowModeRunCancellationAuthority
  implements
    PromptRunShadowModeRunCancellationChallengeIssuer,
    PromptRunShadowModeRunCancellationClaimant
{
  private readonly challenges = new Map<
    PromptRunShadowModeRunCancellationChallenge,
    ChallengeRecord
  >();
  private readonly issuedGenerations =
    new WeakSet<PromptRunShadowModePreparedSuccessorGeneration>();
  private readonly activeByOld = new WeakMap<
    OrchestratorRun,
    WeakMap<SubAgentRun, WeakMap<OrchestratorRun, ActiveEvaluation>>
  >();
  private readonly activeChallenges = new WeakMap<
    PromptRunShadowModeRunCancellationChallenge,
    ActiveEvaluation
  >();

  constructor(
    private readonly runs: PromptRunShadowModeCancellationRuns,
    private readonly capacity = DEFAULT_CAPACITY,
    private readonly ttlMs = DEFAULT_TTL_MS,
    private readonly now: () => number = Date.now,
  ) {
    if (!Number.isSafeInteger(capacity) || capacity <= 0 || capacity > 4_096) {
      throw new Error('shadow run cancellation capacity invalid');
    }
    if (!Number.isSafeInteger(ttlMs) || ttlMs <= 0 || ttlMs > MAX_TTL_MS) {
      throw new Error('shadow run cancellation ttl invalid');
    }
    if (typeof now !== 'function') throw new Error('shadow run cancellation clock invalid');
  }

  issue(
    input: IssuePromptRunShadowModeRunCancellationChallengeInput,
  ): PromptRunShadowModeRunCancellationChallenge {
    exactObject(input, ['generation', 'correlation', 'persistedSuccessor']);
    opaqueGeneration(input.generation);
    const correlation = copyCorrelation(input.correlation);
    const persistedSuccessor = runObject(input.persistedSuccessor, 'successor orchestrator');
    const issuedAt = this.safeNow();
    const expiresAt = issuedAt + this.ttlMs;
    safeTime(expiresAt);
    if (expiresAt <= issuedAt) throw new Error('shadow run cancellation expiry invalid');
    this.sweepExpired(issuedAt);
    if (this.issuedGenerations.has(input.generation)) {
      throw new Error('shadow run cancellation generation already issued');
    }

    const runSet = this.readExactRunSet(correlation, persistedSuccessor.id);
    if (runSet.successorOrchestrator !== persistedSuccessor) {
      throw new Error('shadow run cancellation successor identity invalid');
    }
    this.verifyRelationshipsAndCancellation(runSet, correlation);
    const competing = this.activeEvaluation(runSet);
    if (competing !== undefined) {
      competing.invalidated = true;
      throw new Error('shadow run cancellation evaluation active');
    }

    this.issuedGenerations.add(input.generation);
    while (this.challenges.size >= this.capacity) {
      const oldest = this.challenges.keys().next().value;
      if (oldest === undefined) break;
      this.challenges.delete(oldest);
    }
    const challenge = Object.freeze({}) as PromptRunShadowModeRunCancellationChallenge;
    this.challenges.set(
      challenge,
      Object.freeze({
        generation: input.generation,
        correlation,
        successorOrchestratorRunId: persistedSuccessor.id,
        oldOrchestrator: new WeakRef(runSet.oldOrchestrator),
        subAgent: new WeakRef(runSet.subAgent),
        successorOrchestrator: new WeakRef(runSet.successorOrchestrator),
        issuedAt,
        expiresAt,
      }),
    );
    return challenge;
  }

  evaluate<T>(
    challenge: PromptRunShadowModeRunCancellationChallenge,
    expected: {
      readonly generation: PromptRunShadowModePreparedSuccessorGeneration;
      readonly correlation: PromptRunShadowModeContinuationCorrelation;
    },
    accept: (facts: {
      readonly cancellationChecked: true;
      readonly successorOrchestratorRunId: string;
    }) => T,
  ): T {
    opaqueChallenge(challenge);
    exactObject(expected, ['generation', 'correlation']);
    opaqueGeneration(expected.generation);
    const expectedCorrelation = copyCorrelation(expected.correlation);
    if (typeof accept !== 'function') throw new Error('shadow run cancellation acceptor invalid');

    const activeChallenge = this.activeChallenges.get(challenge);
    if (activeChallenge !== undefined) {
      activeChallenge.invalidated = true;
      throw new Error('shadow run cancellation challenge reentered');
    }

    const now = this.safeNow();
    this.sweepExpired(now);
    const record = this.challenges.get(challenge);
    if (record === undefined) throw new Error('shadow run cancellation challenge invalid');
    if (
      record.generation !== expected.generation ||
      !sameCorrelation(record.correlation, expectedCorrelation)
    ) {
      throw new Error('shadow run cancellation expected facts mismatch');
    }

    // A matching claim is terminal even when every later private check fails.
    this.challenges.delete(challenge);
    const witnesses = this.dereferenceRunSet(record);
    const competing = this.activeEvaluation(witnesses);
    if (competing !== undefined) {
      competing.invalidated = true;
      throw new Error('shadow run cancellation evaluation active');
    }
    const prechecked = this.verifyExactRunSet(record, witnesses);
    const active = { identity: Object.freeze({}), invalidated: false };
    this.installActive(prechecked, active);
    this.activeChallenges.set(challenge, active);
    const facts = Object.freeze({
      cancellationChecked: true as const,
      successorOrchestratorRunId: record.successorOrchestratorRunId,
    });
    try {
      const value = accept(facts);
      if (isPromiseLike(value)) throw new Error('shadow run cancellation acceptor async');
      const postchecked = this.verifyExactRunSet(record, witnesses);
      const postNow = this.safeNow();
      if (record.expiresAt <= postNow) throw new Error('shadow run cancellation challenge expired');
      if (active.invalidated || this.activeEvaluation(postchecked) !== active) {
        throw new Error('shadow run cancellation evaluation invalidated');
      }
      return value;
    } finally {
      this.activeChallenges.delete(challenge);
      this.clearActive(prechecked, active);
    }
  }

  private verifyExactRunSet(record: ChallengeRecord, witnesses: ExactRunSet): ExactRunSet {
    const current = this.readExactRunSet(record.correlation, record.successorOrchestratorRunId);
    if (
      current.oldOrchestrator !== witnesses.oldOrchestrator ||
      current.subAgent !== witnesses.subAgent ||
      current.successorOrchestrator !== witnesses.successorOrchestrator
    ) {
      throw new Error('shadow run cancellation run identity changed');
    }
    this.verifyRelationshipsAndCancellation(current, record.correlation);
    return current;
  }

  private readExactRunSet(
    correlation: PromptRunShadowModeContinuationCorrelation,
    successorOrchestratorRunId: string,
  ): ExactRunSet {
    const oldOrchestrator = this.runs.getOrchestratorRun(correlation.originalOrchestratorRunId);
    const subAgent = this.runs.getSubAgentRun(correlation.subAgentRunId);
    const successorOrchestrator = this.runs.getOrchestratorRun(successorOrchestratorRunId);
    if (
      oldOrchestrator === undefined ||
      subAgent === undefined ||
      successorOrchestrator === undefined
    ) {
      throw new Error('shadow run cancellation run missing');
    }
    return { oldOrchestrator, subAgent, successorOrchestrator };
  }

  private verifyRelationshipsAndCancellation(
    runSet: ExactRunSet,
    correlation: PromptRunShadowModeContinuationCorrelation,
  ): void {
    const { oldOrchestrator, subAgent, successorOrchestrator } = runSet;
    if (
      oldOrchestrator.id === successorOrchestrator.id ||
      oldOrchestrator.id !== correlation.originalOrchestratorRunId ||
      subAgent.id !== correlation.subAgentRunId ||
      oldOrchestrator.requestRefId !== correlation.originalRequestRefId ||
      !oldOrchestrator.subAgentRunIds.includes(subAgent.id) ||
      subAgent.orchestratorRunId !== oldOrchestrator.id ||
      successorOrchestrator.requestRefId !== correlation.successorRequestRefId ||
      !sameOptionalTask(successorOrchestrator, correlation)
    ) {
      throw new Error('shadow run cancellation relationship invalid');
    }
    if (
      this.runs.isCancelled(oldOrchestrator) ||
      this.runs.isCancelled(subAgent) ||
      this.runs.isCancelled(successorOrchestrator)
    ) {
      throw new Error('shadow run cancellation state invalid');
    }
  }

  private dereferenceRunSet(record: ChallengeRecord): ExactRunSet {
    const oldOrchestrator = record.oldOrchestrator.deref();
    const subAgent = record.subAgent.deref();
    const successorOrchestrator = record.successorOrchestrator.deref();
    if (
      oldOrchestrator === undefined ||
      subAgent === undefined ||
      successorOrchestrator === undefined
    ) {
      throw new Error('shadow run cancellation identity unavailable');
    }
    return { oldOrchestrator, subAgent, successorOrchestrator };
  }

  private activeEvaluation(runSet: ExactRunSet): ActiveEvaluation | undefined {
    return this.activeByOld
      .get(runSet.oldOrchestrator)
      ?.get(runSet.subAgent)
      ?.get(runSet.successorOrchestrator);
  }

  private installActive(runSet: ExactRunSet, active: ActiveEvaluation): void {
    let bySubAgent = this.activeByOld.get(runSet.oldOrchestrator);
    if (bySubAgent === undefined) {
      bySubAgent = new WeakMap();
      this.activeByOld.set(runSet.oldOrchestrator, bySubAgent);
    }
    let bySuccessor = bySubAgent.get(runSet.subAgent);
    if (bySuccessor === undefined) {
      bySuccessor = new WeakMap();
      bySubAgent.set(runSet.subAgent, bySuccessor);
    }
    bySuccessor.set(runSet.successorOrchestrator, active);
  }

  private clearActive(runSet: ExactRunSet, active: ActiveEvaluation): void {
    const bySuccessor = this.activeByOld.get(runSet.oldOrchestrator)?.get(runSet.subAgent);
    if (bySuccessor?.get(runSet.successorOrchestrator) === active) {
      bySuccessor.delete(runSet.successorOrchestrator);
    }
  }

  private sweepExpired(now: number): void {
    for (const [challenge, record] of this.challenges) {
      if (record.expiresAt <= now) this.challenges.delete(challenge);
    }
  }

  private safeNow(): number {
    const now = this.now();
    safeTime(now);
    return now;
  }
}

function copyCorrelation(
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
  exactObject(input.claimedPrincipal, ['connectionId', 'claimedTeamId', 'claimedUserId']);
  const hasTask = Object.prototype.hasOwnProperty.call(input, 'successorTaskRefId');
  const successorTaskRefId = hasTask
    ? stableRef(input.successorTaskRefId, 'successor task')
    : undefined;
  return Object.freeze({
    originalRequestRefId: stableRef(input.originalRequestRefId, 'original request'),
    successorRequestRefId: stableRef(input.successorRequestRefId, 'successor request'),
    ...(hasTask ? { successorTaskRefId } : {}),
    claimedPrincipal: Object.freeze({
      connectionId: stableRef(input.claimedPrincipal.connectionId, 'connection'),
      claimedTeamId: stableRef(input.claimedPrincipal.claimedTeamId, 'team'),
      claimedUserId: stableRef(input.claimedPrincipal.claimedUserId, 'user'),
    }),
    coordinationId: stableRef(input.coordinationId, 'coordination'),
    originalOrchestratorRunId: stableRef(input.originalOrchestratorRunId, 'old orchestrator'),
    subAgentRunId: stableRef(input.subAgentRunId, 'sub-agent'),
  });
}

function sameCorrelation(
  left: PromptRunShadowModeContinuationCorrelation,
  right: PromptRunShadowModeContinuationCorrelation,
): boolean {
  return (
    Object.prototype.hasOwnProperty.call(left, 'successorTaskRefId') ===
      Object.prototype.hasOwnProperty.call(right, 'successorTaskRefId') &&
    left.originalRequestRefId === right.originalRequestRefId &&
    left.successorRequestRefId === right.successorRequestRefId &&
    left.successorTaskRefId === right.successorTaskRefId &&
    left.claimedPrincipal.connectionId === right.claimedPrincipal.connectionId &&
    left.claimedPrincipal.claimedTeamId === right.claimedPrincipal.claimedTeamId &&
    left.claimedPrincipal.claimedUserId === right.claimedPrincipal.claimedUserId &&
    left.coordinationId === right.coordinationId &&
    left.originalOrchestratorRunId === right.originalOrchestratorRunId &&
    left.subAgentRunId === right.subAgentRunId
  );
}

function sameOptionalTask(
  successorOrchestrator: OrchestratorRun,
  correlation: PromptRunShadowModeContinuationCorrelation,
): boolean {
  const hasExpectedTask = Object.prototype.hasOwnProperty.call(correlation, 'successorTaskRefId');
  const hasActualTask = successorOrchestrator.taskRef !== undefined;
  return (
    hasExpectedTask === hasActualTask &&
    (hasExpectedTask ? successorOrchestrator.taskRef?.id === correlation.successorTaskRefId : true)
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
    throw new Error('shadow run cancellation input invalid');
  }
  const allowed = [...required, ...optional];
  const keys = Reflect.ownKeys(value);
  const descriptors = Object.getOwnPropertyDescriptors(value);
  if (
    required.some(key => !keys.includes(key)) ||
    keys.some(key => {
      if (typeof key !== 'string' || !allowed.includes(key)) return true;
      const descriptor = descriptors[key];
      return descriptor === undefined || !('value' in descriptor) || descriptor.enumerable !== true;
    })
  ) {
    throw new Error('shadow run cancellation input invalid');
  }
}

function opaqueGeneration(
  value: unknown,
): asserts value is PromptRunShadowModePreparedSuccessorGeneration {
  if (
    value === null ||
    typeof value !== 'object' ||
    Object.getPrototypeOf(value) !== Object.prototype ||
    !Object.isFrozen(value) ||
    Reflect.ownKeys(value).length !== 0
  ) {
    throw new Error('shadow run cancellation generation invalid');
  }
}

function opaqueChallenge(
  value: unknown,
): asserts value is PromptRunShadowModeRunCancellationChallenge {
  if (
    value === null ||
    typeof value !== 'object' ||
    Object.getPrototypeOf(value) !== Object.prototype ||
    !Object.isFrozen(value) ||
    Reflect.ownKeys(value).length !== 0
  ) {
    throw new Error('shadow run cancellation challenge invalid');
  }
}

function runObject<T extends OrchestratorRun | SubAgentRun>(value: T, label: string): T {
  if (value === null || typeof value !== 'object') {
    throw new Error(`shadow run cancellation ${label} invalid`);
  }
  return value;
}

function stableRef(value: unknown, label: string): string {
  if (
    typeof value !== 'string' ||
    value.length > 160 ||
    value.trim().length === 0 ||
    value.trim() !== value ||
    !/^[a-z0-9][a-z0-9:._-]*$/i.test(value)
  ) {
    throw new Error(`shadow run cancellation ${label} invalid`);
  }
  return value;
}

function safeTime(value: unknown): asserts value is number {
  if (!Number.isSafeInteger(value) || (value as number) < 0) {
    throw new Error('shadow run cancellation time invalid');
  }
}

function isPromiseLike(value: unknown): boolean {
  if (value === null || (typeof value !== 'object' && typeof value !== 'function')) return false;
  return typeof Reflect.get(value, 'then') === 'function';
}
