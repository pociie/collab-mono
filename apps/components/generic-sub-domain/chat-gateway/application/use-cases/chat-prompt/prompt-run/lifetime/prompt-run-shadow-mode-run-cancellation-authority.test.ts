import { describe, expect, it, vi } from 'vitest';
import type { OrchestratorRun, SubAgentRun } from '../../../../../domain/prompt-run/index.js';
import type {
  PromptRunShadowModeContinuationCorrelation,
  PromptRunShadowModePreparedSuccessorGeneration,
  PromptRunShadowModeRunCancellationChallenge,
} from '../../../../ports/outbound/run/prompt-run-shadow-mode-binding-registry.js';
import {
  PromptRunShadowModeRunCancellationAuthority,
  type PromptRunShadowModeCancellationRuns,
} from './prompt-run-shadow-mode-run-cancellation-authority.js';

function orchestrator(
  id: string,
  requestRefId: string,
  overrides: Partial<OrchestratorRun> = {},
): OrchestratorRun {
  return {
    id,
    requestRefId,
    userInstruction: 'instruction',
    status: 'running',
    contextRefs: [],
    subAgentRunIds: [],
    createdAt: 1,
    ...overrides,
  };
}

function subAgent(overrides: Partial<SubAgentRun> = {}): SubAgentRun {
  return {
    id: 'sub-one',
    orchestratorRunId: 'orchestrator-old',
    label: 'Worker',
    purpose: 'implementation',
    instruction: 'work',
    status: 'completed',
    contextRefs: [],
    createdAt: 2,
    ...overrides,
  };
}

function correlation(
  overrides: Partial<PromptRunShadowModeContinuationCorrelation> = {},
): PromptRunShadowModeContinuationCorrelation {
  return {
    originalRequestRefId: 'req-old',
    successorRequestRefId: 'req-successor',
    successorTaskRefId: 'task-successor',
    claimedPrincipal: {
      connectionId: 'connection-one',
      claimedTeamId: 'team-one',
      claimedUserId: 'user-one',
    },
    coordinationId: 'coordination-one',
    originalOrchestratorRunId: 'orchestrator-old',
    subAgentRunId: 'sub-one',
    ...overrides,
  };
}

function generation(): PromptRunShadowModePreparedSuccessorGeneration {
  return Object.freeze({}) as PromptRunShadowModePreparedSuccessorGeneration;
}

function setup(
  input: {
    readonly capacity?: number;
    readonly ttlMs?: number;
    readonly now?: () => number;
  } = {},
) {
  const old = orchestrator('orchestrator-old', 'req-old', { subAgentRunIds: ['sub-one'] });
  const sub = subAgent();
  const successor = orchestrator('orchestrator-successor', 'req-successor', {
    taskRef: { id: 'task-successor', label: 'Successor' },
  });
  const orchestrators = new Map<string, OrchestratorRun>([
    [old.id, old],
    [successor.id, successor],
  ]);
  const subAgents = new Map<string, SubAgentRun>([[sub.id, sub]]);
  const cancelled = new Set<OrchestratorRun | SubAgentRun>();
  const runs: PromptRunShadowModeCancellationRuns = {
    getOrchestratorRun: vi.fn(id => orchestrators.get(id)),
    getSubAgentRun: vi.fn(id => subAgents.get(id)),
    isCancelled: vi.fn(
      run => run !== undefined && (cancelled.has(run) || run.status === 'cancelled'),
    ),
  };
  const authority = new PromptRunShadowModeRunCancellationAuthority(
    runs,
    input.capacity,
    input.ttlMs,
    input.now,
  );
  return { authority, cancelled, old, orchestrators, runs, sub, subAgents, successor };
}

function issue(
  harness: ReturnType<typeof setup>,
  input: {
    readonly generation?: PromptRunShadowModePreparedSuccessorGeneration;
    readonly correlation?: PromptRunShadowModeContinuationCorrelation;
    readonly successor?: OrchestratorRun;
  } = {},
) {
  const issuedGeneration = input.generation ?? generation();
  const issuedCorrelation = input.correlation ?? correlation();
  return {
    challenge: harness.authority.issue({
      generation: issuedGeneration,
      correlation: issuedCorrelation,
      persistedSuccessor: input.successor ?? harness.successor,
    }),
    correlation: issuedCorrelation,
    generation: issuedGeneration,
  };
}

describe('PromptRunShadowModeRunCancellationAuthority', () => {
  it('issues a frozen empty challenge and evaluates only frozen owner facts', () => {
    const harness = setup();
    const issued = issue(harness);
    expect(Object.isFrozen(issued.challenge)).toBe(true);
    expect(Reflect.ownKeys(issued.challenge)).toEqual([]);
    expect(JSON.stringify(issued.challenge)).toBe('{}');

    const accept = vi.fn(facts => {
      expect(Object.isFrozen(facts)).toBe(true);
      expect(Reflect.ownKeys(facts)).toEqual(['cancellationChecked', 'successorOrchestratorRunId']);
      expect(facts).toEqual({
        cancellationChecked: true,
        successorOrchestratorRunId: 'orchestrator-successor',
      });
      return 'checked';
    });
    expect(
      harness.authority.evaluate(
        issued.challenge,
        { generation: issued.generation, correlation: issued.correlation },
        accept,
      ),
    ).toBe('checked');
    expect(accept).toHaveBeenCalledOnce();
  });

  it.each(['old', 'sub', 'successor'] as const)(
    'rejects a missing %s run before any cancellation query',
    missing => {
      const harness = setup();
      if (missing === 'old') harness.orchestrators.delete(harness.old.id);
      if (missing === 'sub') harness.subAgents.delete(harness.sub.id);
      if (missing === 'successor') harness.orchestrators.delete(harness.successor.id);

      expect(() => issue(harness)).toThrow();
      expect(harness.runs.isCancelled).not.toHaveBeenCalled();
    },
  );

  it.each([
    [
      'old request',
      (h: ReturnType<typeof setup>) =>
        ((h.old as { requestRefId: string }).requestRefId = 'req-other'),
    ],
    [
      'old membership',
      (h: ReturnType<typeof setup>) =>
        ((h.old as { subAgentRunIds: string[] }).subAgentRunIds = []),
    ],
    [
      'sub parent',
      (h: ReturnType<typeof setup>) =>
        ((h.sub as { orchestratorRunId: string }).orchestratorRunId = 'orchestrator-other'),
    ],
    [
      'successor request',
      (h: ReturnType<typeof setup>) =>
        ((h.successor as { requestRefId: string }).requestRefId = 'req-other'),
    ],
    [
      'successor task',
      (h: ReturnType<typeof setup>) =>
        ((h.successor as { taskRef?: { id: string; label: string } }).taskRef = {
          id: 'task-other',
          label: 'Other',
        }),
    ],
  ] as const)('rejects issuance on %s relationship mismatch', (_label, mutate) => {
    const harness = setup();
    mutate(harness);
    expect(() => issue(harness)).toThrow();
  });

  it('rejects a stale successor identity and the same old/successor id', () => {
    const stale = setup();
    const replacement = { ...stale.successor };
    stale.orchestrators.set(replacement.id, replacement);
    expect(() => issue(stale, { successor: stale.successor })).toThrow();

    const sameId = setup();
    sameId.orchestrators.delete(sameId.successor.id);
    expect(() =>
      sameId.authority.issue({
        generation: generation(),
        correlation: correlation({ successorRequestRefId: 'req-old' }),
        persistedSuccessor: sameId.old,
      }),
    ).toThrow();
  });

  it.each(['old', 'sub', 'successor'] as const)(
    'rejects cancellation of the %s run before issuance',
    target => {
      const harness = setup();
      harness.cancelled.add(harness[target]);
      expect(() => issue(harness)).toThrow();
    },
  );

  it.each(['old', 'sub', 'successor'] as const)(
    'rejects lifecycle cancellation of the %s run while allowing a completed predecessor',
    target => {
      const cancelled = setup();
      (cancelled[target] as { status: 'cancelled' }).status = 'cancelled';
      expect(() => issue(cancelled)).toThrow();

      const completedOld = setup();
      (completedOld.old as { status: 'completed' }).status = 'completed';
      expect(() => issue(completedOld)).not.toThrow();
    },
  );

  it('copies and freezes the complete correlation before caller mutation', () => {
    const harness = setup();
    const mutable = correlation();
    const original = correlation();
    const issued = issue(harness, { correlation: mutable });
    (mutable as { coordinationId: string }).coordinationId = 'coordination-mutated';
    (mutable.claimedPrincipal as { claimedUserId: string }).claimedUserId = 'user-mutated';

    expect(
      harness.authority.evaluate(
        issued.challenge,
        { generation: issued.generation, correlation: original },
        () => 'copied',
      ),
    ).toBe('copied');
  });

  it('rejects strict malformed issue input and optional-task presence mismatch', () => {
    const harness = setup();
    for (const invalidGeneration of [{}, Object.freeze({ extra: true }), Object.create(null)]) {
      expect(() =>
        harness.authority.issue({
          generation: invalidGeneration as PromptRunShadowModePreparedSuccessorGeneration,
          correlation: correlation(),
          persistedSuccessor: harness.successor,
        }),
      ).toThrow();
    }
    expect(() =>
      harness.authority.issue({
        generation: generation(),
        correlation: correlation(),
        persistedSuccessor: harness.successor,
        extra: true,
      } as never),
    ).toThrow();
    expect(() =>
      harness.authority.issue({
        generation: generation(),
        correlation: { ...correlation(), successorTaskRefId: undefined },
        persistedSuccessor: harness.successor,
      }),
    ).toThrow();
    const accessor = {} as Record<string, unknown>;
    Object.defineProperties(accessor, {
      generation: { get: generation, enumerable: true },
      correlation: { value: correlation(), enumerable: true },
      persistedSuccessor: { value: harness.successor, enumerable: true },
    });
    expect(() => harness.authority.issue(accessor as never)).toThrow();
    expect(() =>
      harness.authority.issue(
        Object.assign(
          {
            generation: generation(),
            correlation: correlation(),
            persistedSuccessor: harness.successor,
          },
          { [Symbol('forbidden')]: true },
        ),
      ),
    ).toThrow();
    expect(() =>
      harness.authority.issue(
        Object.assign(Object.create(null), {
          generation: generation(),
          correlation: correlation(),
          persistedSuccessor: harness.successor,
        }),
      ),
    ).toThrow();
  });

  it('rejects malformed nested correlation and principal objects', () => {
    const harness = setup();
    const malformedCorrelations: unknown[] = [
      { ...correlation(), extra: true },
      Object.assign(correlation(), { [Symbol('forbidden')]: true }),
      Object.assign(Object.create(null), correlation()),
      Object.defineProperty(correlation(), 'coordinationId', {
        get: () => 'coordination-one',
        enumerable: true,
      }),
      correlation({ coordinationId: '' }),
      correlation({ coordinationId: ' coordination-one' }),
      correlation({ coordinationId: 'coordination/one' }),
      correlation({
        claimedPrincipal: { ...correlation().claimedPrincipal, extra: true } as never,
      }),
      correlation({
        claimedPrincipal: Object.assign(correlation().claimedPrincipal, {
          [Symbol('forbidden')]: true,
        }),
      }),
      correlation({
        claimedPrincipal: Object.assign(Object.create(null), correlation().claimedPrincipal),
      }),
      correlation({
        claimedPrincipal: Object.defineProperty(
          { ...correlation().claimedPrincipal },
          'claimedUserId',
          { get: () => 'user-one', enumerable: true },
        ),
      }),
    ];

    for (const malformed of malformedCorrelations) {
      expect(() =>
        harness.authority.issue({
          generation: generation(),
          correlation: malformed as PromptRunShadowModeContinuationCorrelation,
          persistedSuccessor: harness.successor,
        }),
      ).toThrow();
    }
  });

  it('accepts a successor and exact correlation with no optional task', () => {
    const harness = setup();
    delete (harness.successor as { taskRef?: OrchestratorRun['taskRef'] }).taskRef;
    const withoutTask = correlation();
    delete (withoutTask as { successorTaskRefId?: string }).successorTaskRefId;
    const issued = issue(harness, { correlation: withoutTask });

    expect(
      harness.authority.evaluate(
        issued.challenge,
        { generation: issued.generation, correlation: withoutTask },
        facts => facts.successorOrchestratorRunId,
      ),
    ).toBe(harness.successor.id);
  });

  it('validates owned capacity, ttl, and clock bounds', () => {
    const runs = setup().runs;
    expect(() => new PromptRunShadowModeRunCancellationAuthority(runs, 0)).toThrow();
    expect(() => new PromptRunShadowModeRunCancellationAuthority(runs, 4_097)).toThrow();
    expect(() => new PromptRunShadowModeRunCancellationAuthority(runs, 1, 0)).toThrow();
    expect(() => new PromptRunShadowModeRunCancellationAuthority(runs, 1, 300_001)).toThrow();
    const unsafe = setup({ now: () => Number.MAX_SAFE_INTEGER });
    expect(() => issue(unsafe)).toThrow();
  });

  it('enforces one issue per exact generation, lazy ttl expiry, and oldest capacity eviction', () => {
    let now = 100;
    const duplicate = setup({ now: () => now });
    const sharedGeneration = generation();
    issue(duplicate, { generation: sharedGeneration });
    expect(() => issue(duplicate, { generation: sharedGeneration })).toThrow();

    const bounded = setup({ capacity: 1, ttlMs: 30_000, now: () => now });
    const first = issue(bounded);
    const second = issue(bounded);
    expect(() =>
      bounded.authority.evaluate(
        first.challenge,
        { generation: first.generation, correlation: first.correlation },
        () => undefined,
      ),
    ).toThrow();
    expect(
      bounded.authority.evaluate(
        second.challenge,
        { generation: second.generation, correlation: second.correlation },
        () => 'newest',
      ),
    ).toBe('newest');

    const expiring = setup({ ttlMs: 30_000, now: () => now });
    const expired = issue(expiring);
    now = 30_100;
    expect(() =>
      expiring.authority.evaluate(
        expired.challenge,
        { generation: expired.generation, correlation: expired.correlation },
        () => undefined,
      ),
    ).toThrow();
  });

  it('does not burn on generation or full-correlation mismatch, then burns the matched claim', () => {
    const harness = setup();
    const issued = issue(harness);
    expect(() =>
      harness.authority.evaluate(
        issued.challenge,
        { generation: generation(), correlation: issued.correlation },
        () => undefined,
      ),
    ).toThrow();
    expect(() =>
      harness.authority.evaluate(
        issued.challenge,
        {
          generation: issued.generation,
          correlation: correlation({ coordinationId: 'coordination-other' }),
        },
        () => undefined,
      ),
    ).toThrow();
    expect(
      harness.authority.evaluate(
        issued.challenge,
        { generation: issued.generation, correlation: issued.correlation },
        () => 'rightful',
      ),
    ).toBe('rightful');
    expect(() =>
      harness.authority.evaluate(
        issued.challenge,
        { generation: issued.generation, correlation: issued.correlation },
        () => 'replay',
      ),
    ).toThrow();
  });

  it('keeps both live challenges rightful after a cross-challenge mismatch', () => {
    const harness = setup();
    const first = issue(harness);
    const second = issue(harness);

    expect(() =>
      harness.authority.evaluate(
        first.challenge,
        { generation: second.generation, correlation: second.correlation },
        () => undefined,
      ),
    ).toThrow();
    expect(
      harness.authority.evaluate(
        first.challenge,
        { generation: first.generation, correlation: first.correlation },
        () => 'first',
      ),
    ).toBe('first');
    expect(
      harness.authority.evaluate(
        second.challenge,
        { generation: second.generation, correlation: second.correlation },
        () => 'second',
      ),
    ).toBe('second');
  });

  it.each([
    ['original request', () => correlation({ originalRequestRefId: 'req-other' })],
    ['successor request', () => correlation({ successorRequestRefId: 'req-other' })],
    ['successor task value', () => correlation({ successorTaskRefId: 'task-other' })],
    [
      'successor task presence',
      () => {
        const withoutTask = correlation();
        delete (withoutTask as { successorTaskRefId?: string }).successorTaskRefId;
        return withoutTask;
      },
    ],
    [
      'connection',
      () =>
        correlation({
          claimedPrincipal: {
            ...correlation().claimedPrincipal,
            connectionId: 'connection-other',
          },
        }),
    ],
    [
      'team',
      () =>
        correlation({
          claimedPrincipal: {
            ...correlation().claimedPrincipal,
            claimedTeamId: 'team-other',
          },
        }),
    ],
    [
      'user',
      () =>
        correlation({
          claimedPrincipal: {
            ...correlation().claimedPrincipal,
            claimedUserId: 'user-other',
          },
        }),
    ],
    ['coordination', () => correlation({ coordinationId: 'coordination-other' })],
    ['old orchestrator', () => correlation({ originalOrchestratorRunId: 'orchestrator-other' })],
    ['sub-agent', () => correlation({ subAgentRunId: 'sub-other' })],
  ] as const)('does not burn the rightful challenge on %s mismatch', (_label, mismatch) => {
    const harness = setup();
    const issued = issue(harness);
    expect(() =>
      harness.authority.evaluate(
        issued.challenge,
        { generation: issued.generation, correlation: mismatch() },
        () => undefined,
      ),
    ).toThrow();
    expect(
      harness.authority.evaluate(
        issued.challenge,
        { generation: issued.generation, correlation: issued.correlation },
        () => 'rightful',
      ),
    ).toBe('rightful');
  });

  it('burns callback throw and thenable results without reviving either challenge', () => {
    const thrown = setup();
    const thrownIssue = issue(thrown);
    expect(() =>
      thrown.authority.evaluate(
        thrownIssue.challenge,
        { generation: thrownIssue.generation, correlation: thrownIssue.correlation },
        () => {
          throw new Error('runtime failed');
        },
      ),
    ).toThrow('runtime failed');
    expect(() =>
      thrown.authority.evaluate(
        thrownIssue.challenge,
        { generation: thrownIssue.generation, correlation: thrownIssue.correlation },
        () => undefined,
      ),
    ).toThrow();

    const async = setup();
    const asyncIssue = issue(async);
    expect(() =>
      async.authority.evaluate(
        asyncIssue.challenge,
        { generation: asyncIssue.generation, correlation: asyncIssue.correlation },
        () => Promise.resolve('forbidden'),
      ),
    ).toThrow();
  });

  it('invalidates callback re-entry and a competing challenge for the same run tuple', () => {
    const reentrant = setup();
    const one = issue(reentrant);
    expect(() =>
      reentrant.authority.evaluate(
        one.challenge,
        { generation: one.generation, correlation: one.correlation },
        () => {
          expect(() =>
            reentrant.authority.evaluate(
              one.challenge,
              { generation: one.generation, correlation: one.correlation },
              () => undefined,
            ),
          ).toThrow();
          return 'outer';
        },
      ),
    ).toThrow();
    const afterReentry = issue(reentrant);
    expect(
      reentrant.authority.evaluate(
        afterReentry.challenge,
        { generation: afterReentry.generation, correlation: afterReentry.correlation },
        () => 'reentry guard cleared',
      ),
    ).toBe('reentry guard cleared');

    const competing = setup();
    const first = issue(competing);
    const second = issue(competing);
    expect(() =>
      competing.authority.evaluate(
        first.challenge,
        { generation: first.generation, correlation: first.correlation },
        () => {
          expect(() =>
            competing.authority.evaluate(
              second.challenge,
              { generation: second.generation, correlation: second.correlation },
              () => undefined,
            ),
          ).toThrow();
          return 'outer';
        },
      ),
    ).toThrow();
    const afterCompetition = issue(competing);
    expect(
      competing.authority.evaluate(
        afterCompetition.challenge,
        {
          generation: afterCompetition.generation,
          correlation: afterCompetition.correlation,
        },
        () => 'competition guard cleared',
      ),
    ).toBe('competition guard cleared');
  });

  it.each(['old', 'sub', 'successor'] as const)(
    'burns when %s cancellation appears before claim or during evaluation',
    target => {
      const before = setup();
      const beforeIssue = issue(before);
      before.cancelled.add(before[target]);
      expect(() =>
        before.authority.evaluate(
          beforeIssue.challenge,
          { generation: beforeIssue.generation, correlation: beforeIssue.correlation },
          () => undefined,
        ),
      ).toThrow();

      const during = setup();
      const duringIssue = issue(during);
      expect(() =>
        during.authority.evaluate(
          duringIssue.challenge,
          { generation: duringIssue.generation, correlation: duringIssue.correlation },
          () => {
            during.cancelled.add(during[target]);
            return 'must fail postcheck';
          },
        ),
      ).toThrow();
    },
  );

  it.each(['old', 'sub', 'successor'] as const)(
    'detects same-id %s replacement before and during evaluation',
    target => {
      const before = setup();
      const beforeIssue = issue(before);
      if (target === 'sub') before.subAgents.set(before.sub.id, { ...before.sub });
      else before.orchestrators.set(before[target].id, { ...before[target] });
      expect(() =>
        before.authority.evaluate(
          beforeIssue.challenge,
          { generation: beforeIssue.generation, correlation: beforeIssue.correlation },
          () => undefined,
        ),
      ).toThrow();

      const during = setup();
      const duringIssue = issue(during);
      expect(() =>
        during.authority.evaluate(
          duringIssue.challenge,
          { generation: duringIssue.generation, correlation: duringIssue.correlation },
          () => {
            if (target === 'sub') during.subAgents.set(during.sub.id, { ...during.sub });
            else during.orchestrators.set(during[target].id, { ...during[target] });
            return 'must fail postcheck';
          },
        ),
      ).toThrow();
    },
  );

  it.each(['old', 'sub', 'successor'] as const)(
    'detects a missing %s run before and during evaluation',
    target => {
      const before = setup();
      const beforeIssue = issue(before);
      if (target === 'sub') before.subAgents.delete(before.sub.id);
      else before.orchestrators.delete(before[target].id);
      expect(() =>
        before.authority.evaluate(
          beforeIssue.challenge,
          { generation: beforeIssue.generation, correlation: beforeIssue.correlation },
          () => undefined,
        ),
      ).toThrow();

      const during = setup();
      const duringIssue = issue(during);
      expect(() =>
        during.authority.evaluate(
          duringIssue.challenge,
          { generation: duringIssue.generation, correlation: duringIssue.correlation },
          () => {
            if (target === 'sub') during.subAgents.delete(during.sub.id);
            else during.orchestrators.delete(during[target].id);
            return 'must fail postcheck';
          },
        ),
      ).toThrow();
    },
  );

  it.each([
    [
      'old request',
      (h: ReturnType<typeof setup>) =>
        ((h.old as { requestRefId: string }).requestRefId = 'req-mutated'),
    ],
    [
      'old membership',
      (h: ReturnType<typeof setup>) =>
        ((h.old as { subAgentRunIds: string[] }).subAgentRunIds = []),
    ],
    [
      'sub-agent parent',
      (h: ReturnType<typeof setup>) =>
        ((h.sub as { orchestratorRunId: string }).orchestratorRunId = 'orchestrator-mutated'),
    ],
    [
      'successor request',
      (h: ReturnType<typeof setup>) =>
        ((h.successor as { requestRefId: string }).requestRefId = 'req-mutated'),
    ],
    [
      'successor task',
      (h: ReturnType<typeof setup>) =>
        ((h.successor as { taskRef?: { id: string; label: string } }).taskRef = {
          id: 'task-mutated',
          label: 'Mutated',
        }),
    ],
  ] as const)('detects in-place %s drift before and during evaluation', (_label, mutate) => {
    const before = setup();
    const beforeIssue = issue(before);
    mutate(before);
    expect(() =>
      before.authority.evaluate(
        beforeIssue.challenge,
        { generation: beforeIssue.generation, correlation: beforeIssue.correlation },
        () => undefined,
      ),
    ).toThrow();

    const during = setup();
    const duringIssue = issue(during);
    expect(() =>
      during.authority.evaluate(
        duringIssue.challenge,
        { generation: duringIssue.generation, correlation: duringIssue.correlation },
        () => {
          mutate(during);
          return 'must fail postcheck';
        },
      ),
    ).toThrow();
  });

  it('clears the active guard after failure without reviving the burned challenge', () => {
    const harness = setup();
    const first = issue(harness);
    expect(() =>
      harness.authority.evaluate(
        first.challenge,
        { generation: first.generation, correlation: first.correlation },
        () => {
          throw new Error('first failed');
        },
      ),
    ).toThrow();

    const second = issue(harness);
    expect(
      harness.authority.evaluate(
        second.challenge,
        { generation: second.generation, correlation: second.correlation },
        () => 'second succeeds',
      ),
    ).toBe('second succeeds');
    expect(() =>
      harness.authority.evaluate(
        first.challenge,
        { generation: first.generation, correlation: first.correlation },
        () => undefined,
      ),
    ).toThrow();
  });

  it.each([
    [
      'thenable result',
      (_h: ReturnType<typeof setup>) => ({
        fail: () => Promise.resolve('forbidden'),
        restore: () => undefined,
      }),
    ],
    [
      'cancellation drift',
      (h: ReturnType<typeof setup>) => ({
        fail: () => {
          h.cancelled.add(h.sub);
          return 'cancelled';
        },
        restore: () => h.cancelled.delete(h.sub),
      }),
    ],
    [
      'same-id replacement',
      (h: ReturnType<typeof setup>) => ({
        fail: () => {
          h.orchestrators.set(h.successor.id, { ...h.successor });
          return 'replaced';
        },
        restore: () => h.orchestrators.set(h.successor.id, h.successor),
      }),
    ],
    [
      'relationship drift',
      (h: ReturnType<typeof setup>) => ({
        fail: () => {
          (h.sub as { orchestratorRunId: string }).orchestratorRunId = 'orchestrator-mutated';
          return 'mutated';
        },
        restore: () => {
          (h.sub as { orchestratorRunId: string }).orchestratorRunId = h.old.id;
        },
      }),
    ],
  ] as const)('clears the active guard after %s', (_label, scenario) => {
    const harness = setup();
    const first = issue(harness);
    const { fail, restore } = scenario(harness);
    expect(() =>
      harness.authority.evaluate(
        first.challenge,
        { generation: first.generation, correlation: first.correlation },
        fail,
      ),
    ).toThrow();
    restore();

    const second = issue(harness);
    expect(
      harness.authority.evaluate(
        second.challenge,
        { generation: second.generation, correlation: second.correlation },
        () => 'guard cleared',
      ),
    ).toBe('guard cleared');
  });

  it('clears the active guard after callback-time expiry', () => {
    let now = 100;
    const harness = setup({ ttlMs: 30_000, now: () => now });
    const first = issue(harness);
    expect(() =>
      harness.authority.evaluate(
        first.challenge,
        { generation: first.generation, correlation: first.correlation },
        () => {
          now = 30_100;
          return 'expired';
        },
      ),
    ).toThrow();

    const second = issue(harness);
    expect(
      harness.authority.evaluate(
        second.challenge,
        { generation: second.generation, correlation: second.correlation },
        () => 'expiry guard cleared',
      ),
    ).toBe('expiry guard cleared');
  });

  it('does not mutate runs or use logging, publication, event, or trace collaborators', () => {
    const harness = setup();
    const before = JSON.stringify({
      old: harness.old,
      sub: harness.sub,
      successor: harness.successor,
    });
    const consoleSpies = [
      vi.spyOn(console, 'debug').mockImplementation(() => undefined),
      vi.spyOn(console, 'error').mockImplementation(() => undefined),
      vi.spyOn(console, 'info').mockImplementation(() => undefined),
      vi.spyOn(console, 'log').mockImplementation(() => undefined),
      vi.spyOn(console, 'warn').mockImplementation(() => undefined),
    ];
    try {
      const issued = issue(harness);
      expect(
        harness.authority.evaluate(
          issued.challenge,
          { generation: issued.generation, correlation: issued.correlation },
          () => 'private result',
        ),
      ).toBe('private result');
      expect(
        JSON.stringify({ old: harness.old, sub: harness.sub, successor: harness.successor }),
      ).toBe(before);
      expect(Object.keys(harness.runs)).toEqual([
        'getOrchestratorRun',
        'getSubAgentRun',
        'isCancelled',
      ]);
      for (const spy of consoleSpies) expect(spy).not.toHaveBeenCalled();
    } finally {
      for (const spy of consoleSpies) spy.mockRestore();
    }
  });

  it('rejects a foreign challenge without touching a rightful issued challenge', () => {
    const harness = setup();
    const issued = issue(harness);
    const foreign = Object.freeze({}) as PromptRunShadowModeRunCancellationChallenge;
    expect(() =>
      harness.authority.evaluate(
        foreign,
        { generation: issued.generation, correlation: issued.correlation },
        () => undefined,
      ),
    ).toThrow();
    expect(
      harness.authority.evaluate(
        issued.challenge,
        { generation: issued.generation, correlation: issued.correlation },
        () => 'still live',
      ),
    ).toBe('still live');
  });
});
