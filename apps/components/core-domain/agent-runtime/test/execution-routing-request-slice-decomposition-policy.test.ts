import { describe, expect, it } from 'vitest';
import {
  decomposeRequestSlices,
  derivePurposeAndWorkstreamRequirements,
  REQUEST_SLICE_BOUNDARY_STATES,
  REQUEST_SLICE_DEPENDENCY_STATES,
  REQUEST_SLICE_MISSING_CONTEXT_KINDS,
  ROUTING_EXECUTION_MODES,
  ROUTING_PATTERN_IDS,
  type RequestSliceDecompositionErrorReason,
  type RequestSliceDecompositionInput,
  type RequestSliceOutcomeFact,
} from '../domain/execution-routing/index.js';

describe('request-slice decomposition policy', () => {
  it('exposes only the exact frozen boundary, dependency, and missing-context vocabularies', () => {
    expect(REQUEST_SLICE_BOUNDARY_STATES).toEqual([
      'single_requested_outcome',
      'mixed_bounded_outcomes',
      'unbounded',
    ]);
    expect(REQUEST_SLICE_DEPENDENCY_STATES).toEqual(['root', 'resolved', 'unknown']);
    expect(REQUEST_SLICE_MISSING_CONTEXT_KINDS).toEqual(['bounded_outcomes', 'dependency_shape']);
    expect(Object.isFrozen(REQUEST_SLICE_BOUNDARY_STATES)).toBe(true);
    expect(Object.isFrozen(REQUEST_SLICE_DEPENDENCY_STATES)).toBe(true);
    expect(Object.isFrozen(REQUEST_SLICE_MISSING_CONTEXT_KINDS)).toBe(true);
  });

  it('decomposes one bounded root into the exact authority-neutral candidate shape', () => {
    expect(decomposeRequestSlices(singleInput())).toEqual({
      planRef: 'plan:phase-1d',
      requestRef: 'request:phase-1d',
      status: 'resolved',
      slices: [
        {
          sliceRef: 'slice:alpha',
          boundedOutcomeRef: 'outcome:alpha',
          boundaryState: 'single_requested_outcome',
          dependsOnSliceRefs: [],
          alternativeSliceRefs: [],
          evidenceRefs: ['evidence:outcome-alpha', 'evidence:request'],
          evidenceAttribution: {
            requestEvidenceRefs: ['evidence:request'],
            outcomeEvidenceRefs: ['evidence:outcome-alpha'],
          },
          state: 'candidate',
          authorityEffect: 'none',
        },
      ],
      authorityEffect: 'none',
    });
  });

  it('topologically orders mixed roots and dependencies with the ASCII slice-ref tie-break', () => {
    const input = mixedInput([
      outcome('slice:z', 'outcome:z', 'resolved', ['outcome:a', 'outcome:b']),
      outcome('slice:b', 'outcome:b'),
      outcome('slice:a', 'outcome:a'),
      outcome('slice:aa', 'outcome:aa', 'resolved', ['outcome:a']),
    ]);

    const result = decomposeRequestSlices(input);

    expect(result.status).toBe('resolved');
    expect(result.slices.map(slice => slice.sliceRef)).toEqual([
      'slice:a',
      'slice:aa',
      'slice:b',
      'slice:z',
    ]);
    expect(result.slices.at(-1)?.dependsOnSliceRefs).toEqual(['slice:a', 'slice:b']);
    for (const [index, slice] of result.slices.entries()) {
      for (const dependencyRef of slice.dependsOnSliceRefs) {
        expect(
          result.slices.findIndex(candidate => candidate.sliceRef === dependencyRef),
        ).toBeLessThan(index);
      }
    }
  });

  it('retains alternatives without activating them and preserves evidence attribution', () => {
    const input = mixedInput([
      outcome('slice:primary', 'outcome:primary'),
      {
        ...outcome('slice:follow-up', 'outcome:follow-up', 'resolved', ['outcome:primary']),
        alternativeOutcomeRefs: ['outcome:alternative'],
        evidenceRefs: ['evidence:z', 'evidence:shared', 'evidence:a'],
      },
      outcome('slice:alternative', 'outcome:alternative'),
    ]);
    input.evidenceRefs = ['evidence:request-z', 'evidence:shared', 'evidence:request-a'];

    const result = decomposeRequestSlices(input);
    const followUp = result.slices.find(slice => slice.sliceRef === 'slice:follow-up');

    expect(followUp).toEqual({
      sliceRef: 'slice:follow-up',
      boundedOutcomeRef: 'outcome:follow-up',
      boundaryState: 'single_requested_outcome',
      dependsOnSliceRefs: ['slice:primary'],
      alternativeSliceRefs: ['slice:alternative'],
      evidenceRefs: [
        'evidence:a',
        'evidence:request-a',
        'evidence:request-z',
        'evidence:shared',
        'evidence:z',
      ],
      evidenceAttribution: {
        requestEvidenceRefs: ['evidence:request-a', 'evidence:request-z', 'evidence:shared'],
        outcomeEvidenceRefs: ['evidence:a', 'evidence:shared', 'evidence:z'],
      },
      state: 'candidate',
      authorityEffect: 'none',
    });
    expect(followUp?.dependsOnSliceRefs).not.toContain('slice:alternative');
  });

  it('bridges every emitted slice directly into the completed Phase 1C per-slice boundary', () => {
    const result = decomposeRequestSlices(
      mixedInput([outcome('slice:b', 'outcome:b'), outcome('slice:a', 'outcome:a')]),
    );

    expect(result.status).toBe('resolved');
    for (const slice of result.slices) {
      expect(
        derivePurposeAndWorkstreamRequirements({
          sliceRef: slice.sliceRef,
          boundedOutcomeRef: slice.boundedOutcomeRef,
          boundaryState: slice.boundaryState,
          outcomeState: 'classified',
          purposeSignals: [
            { signal: 'implement_behavior_change', evidenceRefs: slice.evidenceRefs },
          ],
          specialtyState: 'classified',
          workstreamSignals: [],
          qualifiedWorkstreamHints: [],
          continuation: { kind: 'none' },
        }),
      ).toMatchObject({ status: 'resolved', authorityEffect: 'none' });
    }
  });

  it('atomically rescopes unbounded material without guessing a boundary', () => {
    expect(
      decomposeRequestSlices({
        requestRef: 'request:unbounded',
        planRef: 'plan:unbounded',
        boundaryState: 'unbounded',
        outcomes: [],
        evidenceRefs: ['evidence:unbounded'],
      }),
    ).toEqual({
      planRef: 'plan:unbounded',
      requestRef: 'request:unbounded',
      status: 'unresolved',
      slices: [],
      missingContextKinds: ['bounded_outcomes'],
      unresolvedOutcome: 'rescope',
      authorityEffect: 'none',
    });
  });

  it('atomically requires context for any unknown dependency shape', () => {
    const input = mixedInput([
      outcome('slice:known', 'outcome:known'),
      outcome('slice:unknown', 'outcome:unknown', 'unknown'),
    ]);

    expect(decomposeRequestSlices(input)).toEqual({
      planRef: input.planRef,
      requestRef: input.requestRef,
      status: 'unresolved',
      slices: [],
      missingContextKinds: ['dependency_shape'],
      unresolvedOutcome: 'require_context',
      authorityEffect: 'none',
    });
  });

  it('atomically blocks a dependency/alternative contradiction', () => {
    const contradictory = outcome('slice:dependent', 'outcome:dependent', 'resolved', [
      'outcome:root',
    ]);
    contradictory.alternativeOutcomeRefs = ['outcome:root'];
    const input = mixedInput([contradictory, outcome('slice:root', 'outcome:root')]);

    expect(decomposeRequestSlices(input)).toEqual({
      planRef: input.planRef,
      requestRef: input.requestRef,
      status: 'unresolved',
      slices: [],
      unresolvedOutcome: 'block',
      authorityEffect: 'none',
    });
  });

  it.each(['dependency', 'alternative'] as const)(
    'throws dependency_missing for an unresolved %s outcome ref',
    relationship => {
      const target = outcome(
        'slice:dependent',
        'outcome:dependent',
        relationship === 'dependency' ? 'resolved' : 'root',
        relationship === 'dependency' ? ['outcome:missing'] : [],
      );
      if (relationship === 'alternative') target.alternativeOutcomeRefs = ['outcome:missing'];
      expectDecompositionError(
        () => decomposeRequestSlices(mixedInput([target, outcome('slice:root', 'outcome:root')])),
        'dependency_missing',
      );
    },
  );

  it('throws dependency_cycle for self-dependencies and multi-node cycles', () => {
    expectDecompositionError(
      () =>
        decomposeRequestSlices(
          mixedInput([
            outcome('slice:self', 'outcome:self', 'resolved', ['outcome:self']),
            outcome('slice:root', 'outcome:root'),
          ]),
        ),
      'dependency_cycle',
    );

    expectDecompositionError(
      () =>
        decomposeRequestSlices(
          mixedInput([
            outcome('slice:a', 'outcome:a', 'resolved', ['outcome:b']),
            outcome('slice:b', 'outcome:b', 'resolved', ['outcome:a']),
          ]),
        ),
      'dependency_cycle',
    );
  });

  it('throws duplicate_ref for either identity namespace and every duplicate ref array', () => {
    const duplicateSlice = mixedInput([
      outcome('slice:same', 'outcome:a'),
      outcome('slice:same', 'outcome:b'),
    ]);
    expectDecompositionError(() => decomposeRequestSlices(duplicateSlice), 'duplicate_ref');

    const duplicateOutcome = mixedInput([
      outcome('slice:a', 'outcome:same'),
      outcome('slice:b', 'outcome:same'),
    ]);
    expectDecompositionError(() => decomposeRequestSlices(duplicateOutcome), 'duplicate_ref');

    for (const field of [
      'dependsOnOutcomeRefs',
      'alternativeOutcomeRefs',
      'evidenceRefs',
    ] as const) {
      const duplicate = mixedInput([
        outcome('slice:root', 'outcome:root'),
        outcome('slice:dependent', 'outcome:dependent', 'resolved', ['outcome:root']),
      ]);
      const target = duplicate.outcomes[1]!;
      if (field === 'evidenceRefs') target[field] = ['evidence:same', 'evidence:same'];
      else target[field] = ['outcome:root', 'outcome:root'];
      expectDecompositionError(() => decomposeRequestSlices(duplicate), 'duplicate_ref');
    }

    const requestEvidence = singleInput();
    requestEvidence.evidenceRefs = ['evidence:same', 'evidence:same'];
    expectDecompositionError(() => decomposeRequestSlices(requestEvidence), 'duplicate_ref');
  });

  it('enforces exact boundary cardinality and dependency-state consistency', () => {
    const cases: unknown[] = [
      { ...singleInput(), outcomes: [] },
      {
        ...singleInput(),
        outcomes: [outcome('slice:a', 'outcome:a'), outcome('slice:b', 'outcome:b')],
      },
      {
        ...mixedInput([outcome('slice:a', 'outcome:a'), outcome('slice:b', 'outcome:b')]),
        outcomes: [outcome('slice:a', 'outcome:a')],
      },
      { ...singleInput(), boundaryState: 'unbounded', outcomes: [outcome('slice:a', 'outcome:a')] },
      mixedInput([
        outcome('slice:a', 'outcome:a'),
        outcome('slice:b', 'outcome:b', 'resolved', []),
      ]),
      mixedInput([
        outcome('slice:a', 'outcome:a'),
        outcome('slice:b', 'outcome:b', 'unknown', ['outcome:a']),
      ]),
      { ...singleInput(), evidenceRefs: [] },
      { ...singleInput(), outcomes: [{ ...outcome('slice:a', 'outcome:a'), evidenceRefs: [] }] },
    ];

    for (const value of cases) {
      expectDecompositionError(() => decomposeRequestSlices(value), 'material_invalid');
    }
  });

  it('rejects unknown fields, mode/pattern/effect axes, and invalid normalized values', () => {
    for (const [key, value] of [
      ['extra', true],
      ['mode', 'single_task'],
      ['patternId', 'pipeline'],
      ['purpose', 'implement'],
      ['workstream', 'implementation'],
      ['capability', 'workspace_write'],
      ['provider', 'provider:selected'],
      ['model', 'model:selected'],
      ['executionSurface', 'surface:terminal'],
      ['budget', 1],
      ['assignmentRef', 'assignment:owner'],
      ['claimRef', 'claim:write'],
      ['authorityEffect', 'grant'],
    ] as const) {
      const input = singleInput() as unknown as Record<string, unknown>;
      input[key] = value;
      expectDecompositionError(() => decomposeRequestSlices(input), 'material_invalid');
    }

    const boundary = singleInput() as unknown as Record<string, unknown>;
    boundary.boundaryState = 'mixed_requested_outcomes';
    expectDecompositionError(() => decomposeRequestSlices(boundary), 'material_invalid');

    const dependency = singleInput();
    dependency.outcomes[0]!.dependencyState = 'inferred' as never;
    expectDecompositionError(() => decomposeRequestSlices(dependency), 'material_invalid');
  });

  it('rejects accessors without execution, symbols, unsafe prototypes, cycles, and bad arrays', () => {
    const accessor = singleInput();
    let getterCalls = 0;
    Object.defineProperty(accessor, 'requestRef', {
      enumerable: true,
      get() {
        getterCalls += 1;
        return 'request:accessor';
      },
    });
    expectDecompositionError(() => decomposeRequestSlices(accessor), 'material_invalid');
    expect(getterCalls).toBe(0);

    const setter = singleInput();
    Object.defineProperty(setter.outcomes[0], 'evidenceRefs', { enumerable: true, set() {} });
    expectDecompositionError(() => decomposeRequestSlices(setter), 'material_invalid');

    const symbol = singleInput() as unknown as Record<PropertyKey, unknown>;
    symbol[Symbol('hidden')] = true;
    expectDecompositionError(() => decomposeRequestSlices(symbol), 'material_invalid');

    expectDecompositionError(
      () => decomposeRequestSlices(Object.assign(Object.create(null), singleInput())),
      'material_invalid',
    );
    expectDecompositionError(
      () => decomposeRequestSlices(Object.assign(Object.create({ polluted: true }), singleInput())),
      'material_invalid',
    );

    const polluted = singleInput();
    Object.setPrototypeOf(polluted.outcomes[0]!, { polluted: true });
    expectDecompositionError(() => decomposeRequestSlices(polluted), 'material_invalid');

    const cyclic = singleInput() as unknown as Record<string, unknown>;
    cyclic.extra = cyclic;
    expectDecompositionError(() => decomposeRequestSlices(cyclic), 'material_invalid');

    const sparse = singleInput();
    sparse.outcomes[0]!.evidenceRefs = new Array(1) as string[];
    expectDecompositionError(() => decomposeRequestSlices(sparse), 'material_invalid');

    const extended = singleInput();
    (extended.evidenceRefs as string[] & { extra?: boolean }).extra = true;
    expectDecompositionError(() => decomposeRequestSlices(extended), 'material_invalid');

    const noncanonical = singleInput();
    (noncanonical.outcomes as MutableOutcome[] & { '01'?: MutableOutcome })['01'] =
      noncanonical.outcomes[0];
    expectDecompositionError(() => decomposeRequestSlices(noncanonical), 'material_invalid');

    const customArray = singleInput();
    Object.setPrototypeOf(customArray.outcomes, Object.create(Array.prototype));
    expectDecompositionError(() => decomposeRequestSlices(customArray), 'material_invalid');
  });

  it('rejects unsafe refs and replayable authority material at any depth', () => {
    for (const mutate of [
      (input: MutableInput) => (input.requestRef = '../unsafe path'),
      (input: MutableInput) => (input.planRef = ''),
      (input: MutableInput) => (input.outcomes[0]!.sliceRef = 'slice with space'),
      (input: MutableInput) => (input.outcomes[0]!.boundedOutcomeRef = `o${'a'.repeat(256)}`),
    ]) {
      const input = singleInput();
      mutate(input);
      expectDecompositionError(() => decomposeRequestSlices(input), 'ref_invalid');
    }

    for (const key of ['authorization', 'accessToken', 'api_key', 'refresh-token']) {
      const input = singleInput() as unknown as Record<string, unknown>;
      const outcomes = input.outcomes as Record<string, unknown>[];
      outcomes[0]![key] = 'opaque-secret';
      expectDecompositionError(
        () => decomposeRequestSlices(input),
        'replayable_authority_material',
      );
    }
  });

  it('enforces outcome, ref-array, depth, and whole-scan entry bounds', () => {
    const tooManyOutcomes = mixedInput(
      Array.from({ length: 33 }, (_, index) => outcome(`slice:${index}`, `outcome:${index}`)),
    );
    expectDecompositionError(() => decomposeRequestSlices(tooManyOutcomes), 'material_invalid');

    const tooManyRefs = singleInput();
    tooManyRefs.evidenceRefs = Array.from({ length: 65 }, (_, index) => `evidence:${index}`);
    expectDecompositionError(() => decomposeRequestSlices(tooManyRefs), 'material_invalid');

    const deep = singleInput() as unknown as Record<string, unknown>;
    let cursor: Record<string, unknown> = {};
    deep.extra = cursor;
    for (let index = 0; index < 33; index += 1) {
      const next: Record<string, unknown> = {};
      cursor.next = next;
      cursor = next;
    }
    expectDecompositionError(() => decomposeRequestSlices(deep), 'material_invalid');

    const wide = singleInput() as unknown as Record<string, unknown>;
    const entries: Record<string, number> = {};
    for (let index = 0; index < 4_100; index += 1) entries[`item${index}`] = index;
    wide.extra = entries;
    expectDecompositionError(() => decomposeRequestSlices(wide), 'material_invalid');
  });

  it('is independent from all six modes and patterns and rejects their inclusion in input', () => {
    const baseline = decomposeRequestSlices(singleInput());
    const externalFixtures = ROUTING_EXECUTION_MODES.flatMap(mode =>
      ROUTING_PATTERN_IDS.map(patternId => ({ mode, patternId, facts: singleInput() })),
    );

    expect(externalFixtures).toHaveLength(36);
    for (const fixture of externalFixtures) {
      expect(decomposeRequestSlices(fixture.facts)).toEqual(baseline);
    }
  });

  it('is repeatable, does not mutate input, and returns only deeply immutable output', () => {
    const input = mixedInput([
      {
        ...outcome('slice:z', 'outcome:z', 'resolved', ['outcome:a']),
        alternativeOutcomeRefs: ['outcome:b'],
        evidenceRefs: ['evidence:z', 'evidence:shared'],
      },
      outcome('slice:b', 'outcome:b'),
      outcome('slice:a', 'outcome:a'),
    ]);
    input.evidenceRefs = ['evidence:request-z', 'evidence:shared'];
    const before = structuredClone(input);

    const first = decomposeRequestSlices(input);
    const second = decomposeRequestSlices(structuredClone(input));
    const reordered = decomposeRequestSlices({
      ...structuredClone(input),
      outcomes: [...structuredClone(input.outcomes)].reverse(),
    });

    expect(input).toEqual(before);
    expect(first).toEqual(second);
    expect(first).toEqual(reordered);
    expect(Object.keys(first).sort()).toEqual(
      ['authorityEffect', 'planRef', 'requestRef', 'slices', 'status'].sort(),
    );
    expectDeeplyFrozen(first);
  });
});

function singleInput(): MutableInput {
  return {
    requestRef: 'request:phase-1d',
    planRef: 'plan:phase-1d',
    boundaryState: 'single_requested_outcome',
    outcomes: [outcome('slice:alpha', 'outcome:alpha')],
    evidenceRefs: ['evidence:request'],
  };
}

function mixedInput(outcomes: MutableOutcome[]): MutableInput {
  return {
    requestRef: 'request:mixed',
    planRef: 'plan:mixed',
    boundaryState: 'mixed_bounded_outcomes',
    outcomes,
    evidenceRefs: ['evidence:request'],
  };
}

function outcome(
  sliceRef: string,
  boundedOutcomeRef: string,
  dependencyState: MutableOutcome['dependencyState'] = 'root',
  dependsOnOutcomeRefs: string[] = [],
): MutableOutcome {
  return {
    sliceRef,
    boundedOutcomeRef,
    dependencyState,
    dependsOnOutcomeRefs,
    alternativeOutcomeRefs: [],
    evidenceRefs: [`evidence:${boundedOutcomeRef.replace(':', '-')}`],
  };
}

function expectDecompositionError(
  action: () => unknown,
  reason: RequestSliceDecompositionErrorReason,
): void {
  expect(action).toThrowError(
    expect.objectContaining({
      name: 'RequestSliceDecompositionError',
      reason,
      wouldBlock: true,
    }),
  );
}

function expectDeeplyFrozen(value: unknown): void {
  if (typeof value !== 'object' || value === null) return;
  expect(Object.isFrozen(value)).toBe(true);
  for (const key of Reflect.ownKeys(value)) {
    const descriptor = Reflect.getOwnPropertyDescriptor(value, key);
    if (descriptor && 'value' in descriptor) expectDeeplyFrozen(descriptor.value);
  }
}

type Mutable<T> = {
  -readonly [Key in keyof T]: T[Key] extends readonly (infer Item)[]
    ? Mutable<Item>[]
    : T[Key] extends object
      ? Mutable<T[Key]>
      : T[Key];
};

type MutableInput = Mutable<RequestSliceDecompositionInput>;
type MutableOutcome = Mutable<RequestSliceOutcomeFact>;
