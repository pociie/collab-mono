import { describe, expect, it } from 'vitest';
import {
  derivePurposeAndWorkstreamRequirements,
  PURPOSE_DERIVATION_SIGNALS,
  PURPOSE_WORKSTREAM_MISSING_CONTEXT_KINDS,
  ROUTING_COMMON_WORKSTREAMS,
  ROUTING_EXECUTION_MODES,
  ROUTING_PATTERN_IDS,
  ROUTING_WORK_PURPOSES,
  WORKSTREAM_DERIVATION_SIGNALS,
  type PurposeWorkstreamDerivationError,
  type PurposeWorkstreamDerivationInput,
} from '../domain/execution-routing/index.js';

const PURPOSE_EXPECTATIONS = [
  ['explain_material', 'explain'],
  ['gather_fresh_evidence', 'research'],
  ['identify_root_cause', 'diagnose'],
  ['produce_plan', 'plan'],
  ['produce_design', 'design'],
  ['implement_behavior_change', 'implement'],
  ['restructure_preserving_behavior', 'refactor'],
  ['assess_against_criteria', 'validate'],
  ['combine_accepted_outputs', 'integrate'],
  ['observe_state', 'monitor'],
  ['restore_state', 'recover'],
  ['package_accepted_delivery', 'deliver'],
] as const;

const WORKSTREAM_EXPECTATIONS = [
  ['planning_responsibility', 'planning'],
  ['design_responsibility', 'design'],
  ['implementation_responsibility', 'implementation'],
  ['review_responsibility', 'review'],
  ['validation_testing_responsibility', 'validation_testing'],
  ['security_responsibility', 'security'],
  ['data_migration_responsibility', 'data_migration'],
  ['integration_responsibility', 'integration'],
  ['delivery_responsibility', 'delivery'],
  ['operations_responsibility', 'operations'],
  ['documentation_responsibility', 'documentation'],
  ['frontend_implementation_responsibility', 'frontend_implementation'],
  ['backend_implementation_responsibility', 'backend_implementation'],
  ['performance_responsibility', 'performance'],
] as const;

describe('purpose and workstream derivation policy', () => {
  it('exposes the exact frozen signal and missing-context vocabularies', () => {
    expect(PURPOSE_DERIVATION_SIGNALS).toEqual(PURPOSE_EXPECTATIONS.map(([signal]) => signal));
    expect(WORKSTREAM_DERIVATION_SIGNALS).toEqual(
      WORKSTREAM_EXPECTATIONS.map(([signal]) => signal),
    );
    expect(PURPOSE_WORKSTREAM_MISSING_CONTEXT_KINDS).toEqual([
      'bounded_outcome',
      'outcome_classification',
      'workstream_classification',
      'accepted_continuation_purpose',
      'accepted_continuation_revision',
      'qualified_workstream_registry',
      'responsibility_requirement',
    ]);
    expect(Object.isFrozen(PURPOSE_DERIVATION_SIGNALS)).toBe(true);
    expect(Object.isFrozen(WORKSTREAM_DERIVATION_SIGNALS)).toBe(true);
    expect(Object.isFrozen(PURPOSE_WORKSTREAM_MISSING_CONTEXT_KINDS)).toBe(true);
  });

  it('maps all twelve purpose signals in canonical order with item evidence', () => {
    const input = baseInput();
    input.purposeSignals = [...PURPOSE_EXPECTATIONS]
      .reverse()
      .map(([signal, purpose]) => ({ signal, evidenceRefs: [`evidence:${purpose}`] }));

    const result = derivePurposeAndWorkstreamRequirements(input);

    expect(result).toEqual({
      status: 'resolved',
      purposeCandidates: ROUTING_WORK_PURPOSES.map(purpose => ({
        purpose,
        evidenceRefs: [`evidence:${purpose}`],
      })),
      workstreamCandidates: [],
      authorityEffect: 'none',
    });
  });

  it('maps all fourteen common workstream signals independently in canonical order', () => {
    const input = baseInput();
    input.workstreamSignals = [...WORKSTREAM_EXPECTATIONS]
      .reverse()
      .map(([signal, workstreamId]) => ({
        signal,
        responsibilityRefs: [`responsibility:${workstreamId}`],
        evidenceRefs: [`evidence:${workstreamId}`],
      }));

    const result = derivePurposeAndWorkstreamRequirements(input);

    expect(result.workstreamCandidates).toEqual(
      ROUTING_COMMON_WORKSTREAMS.map(workstreamId => ({
        kind: 'common',
        workstreamId,
        responsibilityRefs: [`responsibility:${workstreamId}`],
        evidenceRefs: [`evidence:${workstreamId}`],
      })),
    );
    expect(result.purposeCandidates).toEqual([
      { purpose: 'explain', evidenceRefs: ['evidence:explain'] },
    ]);
    expect(result.authorityEffect).toBe('none');
  });

  it('deduplicates candidates and unions item evidence and responsibility refs canonically', () => {
    const input = baseInput();
    input.purposeSignals = [
      { signal: 'produce_design', evidenceRefs: ['evidence:z', 'evidence:a'] },
      { signal: 'explain_material', evidenceRefs: ['evidence:explain'] },
      { signal: 'produce_design', evidenceRefs: ['evidence:m', 'evidence:a'] },
    ];
    input.workstreamSignals = [
      {
        signal: 'design_responsibility',
        responsibilityRefs: ['responsibility:z', 'responsibility:a'],
        evidenceRefs: ['evidence:work-z'],
      },
      {
        signal: 'design_responsibility',
        responsibilityRefs: ['responsibility:m', 'responsibility:a'],
        evidenceRefs: ['evidence:work-a', 'evidence:work-z'],
      },
    ];

    expect(derivePurposeAndWorkstreamRequirements(input)).toEqual({
      status: 'resolved',
      purposeCandidates: [
        { purpose: 'explain', evidenceRefs: ['evidence:explain'] },
        {
          purpose: 'design',
          evidenceRefs: ['evidence:a', 'evidence:m', 'evidence:z'],
        },
      ],
      workstreamCandidates: [
        {
          kind: 'common',
          workstreamId: 'design',
          responsibilityRefs: ['responsibility:a', 'responsibility:m', 'responsibility:z'],
          evidenceRefs: ['evidence:work-a', 'evidence:work-z'],
        },
      ],
      authorityEffect: 'none',
    });
  });

  it('keeps qualified hints after common candidates in namespace/id order and unresolved', () => {
    const input = baseInput();
    input.workstreamSignals = [
      {
        signal: 'implementation_responsibility',
        responsibilityRefs: ['responsibility:implementation'],
        evidenceRefs: ['evidence:implementation'],
      },
    ];
    input.qualifiedWorkstreamHints = [
      {
        namespace: 'release',
        specialtyId: 'zeta',
        responsibilityRefs: ['responsibility:z'],
        evidenceRefs: ['evidence:z'],
      },
      {
        namespace: 'platform',
        specialtyId: 'api',
        responsibilityRefs: ['responsibility:m', 'responsibility:a'],
        evidenceRefs: ['evidence:m'],
      },
      {
        namespace: 'platform',
        specialtyId: 'api',
        responsibilityRefs: ['responsibility:z', 'responsibility:a'],
        evidenceRefs: ['evidence:a'],
      },
    ];

    expect(derivePurposeAndWorkstreamRequirements(input)).toMatchObject({
      status: 'unresolved',
      unresolvedOutcome: 'require_context',
      missingContextKinds: ['qualified_workstream_registry'],
      workstreamCandidates: [
        {
          kind: 'common',
          workstreamId: 'implementation',
          responsibilityRefs: ['responsibility:implementation'],
          evidenceRefs: ['evidence:implementation'],
        },
        {
          kind: 'qualified',
          namespace: 'platform',
          workstreamId: 'api',
          resolution: 'unresolved_registry',
          responsibilityRefs: ['responsibility:a', 'responsibility:m', 'responsibility:z'],
          evidenceRefs: ['evidence:a', 'evidence:m'],
        },
        {
          kind: 'qualified',
          namespace: 'release',
          workstreamId: 'zeta',
          resolution: 'unresolved_registry',
          responsibilityRefs: ['responsibility:z'],
          evidenceRefs: ['evidence:z'],
        },
      ],
      authorityEffect: 'none',
    });
  });

  it('requires missing responsibility refs without falling back to implementation', () => {
    const input = baseInput();
    input.workstreamSignals = [
      {
        signal: 'security_responsibility',
        responsibilityRefs: [],
        evidenceRefs: ['evidence:security'],
      },
    ];

    expect(derivePurposeAndWorkstreamRequirements(input)).toEqual({
      status: 'unresolved',
      purposeCandidates: [{ purpose: 'explain', evidenceRefs: ['evidence:explain'] }],
      workstreamCandidates: [
        {
          kind: 'common',
          workstreamId: 'security',
          responsibilityRefs: [],
          evidenceRefs: ['evidence:security'],
        },
      ],
      missingContextKinds: ['responsibility_requirement'],
      unresolvedOutcome: 'require_context',
      authorityEffect: 'none',
    });
  });

  it('inherits only an accepted continuation purpose and retains its provenance', () => {
    const input = baseInput();
    input.outcomeState = 'missing';
    input.purposeSignals = [];
    input.continuation = {
      kind: 'accepted',
      acceptedPurpose: 'recover',
      acceptedPurposeRef: 'purpose:accepted-recovery',
      acceptedRevision: 7,
      evidenceRefs: ['evidence:continuation'],
    };

    expect(derivePurposeAndWorkstreamRequirements(input)).toEqual({
      status: 'resolved',
      purposeCandidates: [
        {
          purpose: 'recover',
          evidenceRefs: ['evidence:continuation', 'purpose:accepted-recovery'],
        },
      ],
      workstreamCandidates: [],
      authorityEffect: 'none',
    });

    input.outcomeState = 'classified';
    input.purposeSignals = [
      { signal: 'restore_state', evidenceRefs: ['evidence:current-recovery'] },
    ];
    expect(derivePurposeAndWorkstreamRequirements(input).purposeCandidates).toEqual([
      {
        purpose: 'recover',
        evidenceRefs: [
          'evidence:continuation',
          'evidence:current-recovery',
          'purpose:accepted-recovery',
        ],
      },
    ]);
  });

  it('blocks conflicting accepted continuation and current purpose facts', () => {
    const input = baseInput();
    input.continuation = {
      kind: 'accepted',
      acceptedPurpose: 'recover',
      acceptedPurposeRef: 'purpose:accepted-recovery',
      acceptedRevision: 7,
      evidenceRefs: ['evidence:continuation'],
    };

    expect(derivePurposeAndWorkstreamRequirements(input)).toEqual({
      status: 'unresolved',
      purposeCandidates: [{ purpose: 'explain', evidenceRefs: ['evidence:explain'] }],
      workstreamCandidates: [],
      missingContextKinds: ['outcome_classification', 'accepted_continuation_purpose'],
      unresolvedOutcome: 'block',
      authorityEffect: 'none',
    });
  });

  it.each([
    ['accepted_purpose_missing', 'accepted_continuation_purpose'],
    ['accepted_purpose_stale', 'accepted_continuation_revision'],
  ] as const)('requires context for unresolved continuation reason %s', (reason, missingKind) => {
    const input = baseInput();
    input.continuation = {
      kind: 'unresolved',
      reason,
      evidenceRefs: [`evidence:${reason}`],
    };

    expect(derivePurposeAndWorkstreamRequirements(input)).toMatchObject({
      status: 'unresolved',
      unresolvedOutcome: 'require_context',
      missingContextKinds: [missingKind],
      purposeCandidates: [{ purpose: 'explain', evidenceRefs: ['evidence:explain'] }],
      authorityEffect: 'none',
    });
  });

  it.each(['mixed_requested_outcomes', 'unbounded'] as const)(
    'rescopes %s without merging any candidates',
    boundaryState => {
      const input = baseInput();
      input.boundaryState = boundaryState;
      input.workstreamSignals = [
        {
          signal: 'implementation_responsibility',
          responsibilityRefs: ['responsibility:implementation'],
          evidenceRefs: ['evidence:implementation'],
        },
      ];

      expect(derivePurposeAndWorkstreamRequirements(input)).toEqual({
        status: 'unresolved',
        purposeCandidates: [],
        workstreamCandidates: [],
        missingContextKinds: ['bounded_outcome'],
        unresolvedOutcome: 'rescope',
        authorityEffect: 'none',
      });
    },
  );

  it.each([
    ['outcome', 'ambiguous', 'outcome_classification'],
    ['specialty', 'ambiguous', 'workstream_classification'],
  ] as const)('blocks explicit %s ambiguity', (axis, state, missingKind) => {
    const input = baseInput();
    if (axis === 'outcome') input.outcomeState = state;
    else input.specialtyState = state;

    expect(derivePurposeAndWorkstreamRequirements(input)).toMatchObject({
      status: 'unresolved',
      missingContextKinds: [missingKind],
      unresolvedOutcome: 'block',
      authorityEffect: 'none',
    });
  });

  it.each([
    ['outcome', 'outcome_classification'],
    ['specialty', 'workstream_classification'],
  ] as const)('requires context for missing %s classification', (axis, missingKind) => {
    const input = baseInput();
    if (axis === 'outcome') input.outcomeState = 'missing';
    else input.specialtyState = 'missing';

    expect(derivePurposeAndWorkstreamRequirements(input)).toMatchObject({
      status: 'unresolved',
      missingContextKinds: [missingKind],
      unresolvedOutcome: 'require_context',
      authorityEffect: 'none',
    });
  });

  it('does not infer implementation from a classified outcome without a purpose signal', () => {
    const input = baseInput();
    input.purposeSignals = [];

    expect(derivePurposeAndWorkstreamRequirements(input)).toEqual({
      status: 'unresolved',
      purposeCandidates: [],
      workstreamCandidates: [],
      missingContextKinds: ['outcome_classification'],
      unresolvedOutcome: 'require_context',
      authorityEffect: 'none',
    });
  });

  it('is independent of all six modes and all six patterns in external fixtures', () => {
    const baseline = derivePurposeAndWorkstreamRequirements(baseInput());
    const externalFixtures = ROUTING_EXECUTION_MODES.flatMap(mode =>
      ROUTING_PATTERN_IDS.map(patternId => ({ mode, patternId, facts: baseInput() })),
    );

    expect(externalFixtures).toHaveLength(36);
    for (const fixture of externalFixtures) {
      expect(derivePurposeAndWorkstreamRequirements(fixture.facts)).toEqual(baseline);
    }
  });

  it('rejects mode, pattern, provider, model, capability, evidence-tier, and authority fields', () => {
    for (const [key, value] of [
      ['mode', 'single_task'],
      ['patternId', 'pipeline'],
      ['provider', 'provider:selected'],
      ['model', 'model:selected'],
      ['capability', 'workspace_write'],
      ['evidenceTier', 'E4'],
      ['authority', 'granted'],
    ]) {
      const input = baseInput() as unknown as Record<string, unknown>;
      input[key] = value;
      expectDerivationError(
        () => derivePurposeAndWorkstreamRequirements(input),
        key === 'authority' ? 'material_invalid' : 'material_invalid',
      );
    }
  });

  it('rejects unknown fields and unknown normalized ids as typed errors', () => {
    const unknown = baseInput() as unknown as Record<string, unknown>;
    unknown.extra = true;
    expectDerivationError(
      () => derivePurposeAndWorkstreamRequirements(unknown),
      'material_invalid',
    );

    const purpose = baseInput();
    purpose.purposeSignals[0]!.signal = 'write_workspace' as never;
    expectDerivationError(
      () => derivePurposeAndWorkstreamRequirements(purpose),
      'purpose_signal_invalid',
    );

    const workstream = baseInput();
    workstream.workstreamSignals = [
      {
        signal: 'generic_implementation' as never,
        responsibilityRefs: ['responsibility:unknown'],
        evidenceRefs: ['evidence:unknown'],
      },
    ];
    expectDerivationError(
      () => derivePurposeAndWorkstreamRequirements(workstream),
      'workstream_signal_invalid',
    );

    const continuation = baseInput();
    continuation.continuation = {
      kind: 'accepted',
      acceptedPurpose: 'execute' as never,
      acceptedPurposeRef: 'purpose:invalid',
      acceptedRevision: 1,
      evidenceRefs: ['evidence:invalid'],
    };
    expectDerivationError(
      () => derivePurposeAndWorkstreamRequirements(continuation),
      'continuation_invalid',
    );
  });

  it('rejects accessors without execution, symbols, and non-data descriptors', () => {
    const accessor = baseInput();
    let getterCalls = 0;
    Object.defineProperty(accessor, 'sliceRef', {
      enumerable: true,
      get() {
        getterCalls += 1;
        return 'slice:accessor';
      },
    });
    expectDerivationError(
      () => derivePurposeAndWorkstreamRequirements(accessor),
      'material_invalid',
    );
    expect(getterCalls).toBe(0);

    const setter = baseInput();
    Object.defineProperty(setter.purposeSignals[0], 'evidenceRefs', {
      enumerable: true,
      set() {},
    });
    expectDerivationError(() => derivePurposeAndWorkstreamRequirements(setter), 'material_invalid');

    const symbol = baseInput() as unknown as Record<PropertyKey, unknown>;
    symbol[Symbol('hidden')] = true;
    expectDerivationError(() => derivePurposeAndWorkstreamRequirements(symbol), 'material_invalid');
  });

  it('rejects null, custom, and polluted prototypes plus cyclic material', () => {
    const nullPrototype = Object.assign(Object.create(null), baseInput());
    expectDerivationError(
      () => derivePurposeAndWorkstreamRequirements(nullPrototype),
      'material_invalid',
    );

    const customPrototype = Object.assign(Object.create({ inherited: true }), baseInput());
    expectDerivationError(
      () => derivePurposeAndWorkstreamRequirements(customPrototype),
      'material_invalid',
    );

    const polluted = baseInput();
    Object.setPrototypeOf(polluted.purposeSignals[0]!, { polluted: true });
    expectDerivationError(
      () => derivePurposeAndWorkstreamRequirements(polluted),
      'material_invalid',
    );

    const cyclic = baseInput() as unknown as Record<string, unknown>;
    cyclic.extra = cyclic;
    expectDerivationError(() => derivePurposeAndWorkstreamRequirements(cyclic), 'material_invalid');
  });

  it('rejects sparse, noncanonical, extended, and custom-prototype arrays', () => {
    const sparse = baseInput();
    sparse.purposeSignals = new Array(1) as never;
    expectDerivationError(() => derivePurposeAndWorkstreamRequirements(sparse), 'material_invalid');

    const noncanonical = baseInput();
    const noncanonicalSignals = [...noncanonical.purposeSignals] as unknown[] & {
      '01'?: unknown;
    };
    noncanonicalSignals['01'] = noncanonicalSignals[0];
    noncanonical.purposeSignals = noncanonicalSignals as never;
    expectDerivationError(
      () => derivePurposeAndWorkstreamRequirements(noncanonical),
      'material_invalid',
    );

    const extended = baseInput();
    const evidence = extended.purposeSignals[0]!.evidenceRefs as string[] & { extra?: boolean };
    evidence.extra = true;
    expectDerivationError(
      () => derivePurposeAndWorkstreamRequirements(extended),
      'material_invalid',
    );

    const customArray = baseInput();
    Object.setPrototypeOf(customArray.workstreamSignals, Object.create(Array.prototype));
    expectDerivationError(
      () => derivePurposeAndWorkstreamRequirements(customArray),
      'material_invalid',
    );
  });

  it('rejects unsafe, duplicate, and empty refs and invalid qualified ids', () => {
    const unsafe = baseInput();
    unsafe.sliceRef = '../unsafe path';
    expectDerivationError(() => derivePurposeAndWorkstreamRequirements(unsafe), 'ref_invalid');

    const duplicate = baseInput();
    duplicate.purposeSignals[0]!.evidenceRefs = ['evidence:same', 'evidence:same'];
    expectDerivationError(() => derivePurposeAndWorkstreamRequirements(duplicate), 'duplicate_ref');

    const empty = baseInput();
    empty.purposeSignals[0]!.evidenceRefs = [];
    expectDerivationError(() => derivePurposeAndWorkstreamRequirements(empty), 'evidence_empty');

    const qualified = baseInput();
    qualified.qualifiedWorkstreamHints = [
      {
        namespace: '../registry',
        specialtyId: 'security_review',
        responsibilityRefs: ['responsibility:security'],
        evidenceRefs: ['evidence:security'],
      },
    ];
    expectDerivationError(() => derivePurposeAndWorkstreamRequirements(qualified), 'id_invalid');
  });

  it('rejects replayable authority material at any depth', () => {
    for (const key of ['authorization', 'accessToken', 'api_key', 'credentials']) {
      const input = baseInput() as unknown as Record<string, unknown>;
      const nested = input.purposeSignals as Record<string, unknown>[];
      nested[0]![key] = 'opaque-secret';
      expectDerivationError(
        () => derivePurposeAndWorkstreamRequirements(input),
        'replayable_authority_material',
      );
    }
  });

  it('rejects list, revision, depth, entry, id, and ref bounds violations', () => {
    const list = baseInput();
    list.purposeSignals = Array.from({ length: 65 }, (_, index) => ({
      signal: 'explain_material',
      evidenceRefs: [`evidence:${index}`],
    }));
    expectDerivationError(
      () => derivePurposeAndWorkstreamRequirements(list),
      'material_bounds_invalid',
    );

    const revision = baseInput();
    revision.continuation = {
      kind: 'accepted',
      acceptedPurpose: 'explain',
      acceptedPurposeRef: 'purpose:accepted',
      acceptedRevision: 2_147_483_648,
      evidenceRefs: ['evidence:accepted'],
    };
    expectDerivationError(
      () => derivePurposeAndWorkstreamRequirements(revision),
      'revision_invalid',
    );

    const longRef = baseInput();
    longRef.sliceRef = `s${'a'.repeat(256)}`;
    expectDerivationError(() => derivePurposeAndWorkstreamRequirements(longRef), 'ref_invalid');

    const longId = baseInput();
    longId.qualifiedWorkstreamHints = [
      {
        namespace: `n${'a'.repeat(128)}`,
        specialtyId: 'specialty',
        responsibilityRefs: [],
        evidenceRefs: ['evidence:specialty'],
      },
    ];
    expectDerivationError(() => derivePurposeAndWorkstreamRequirements(longId), 'id_invalid');

    const deep = baseInput() as unknown as Record<string, unknown>;
    let cursor: Record<string, unknown> = {};
    deep.extra = cursor;
    for (let index = 0; index < 65; index += 1) {
      const next: Record<string, unknown> = {};
      cursor.next = next;
      cursor = next;
    }
    expectDerivationError(
      () => derivePurposeAndWorkstreamRequirements(deep),
      'material_bounds_invalid',
    );

    const wide = baseInput() as unknown as Record<string, unknown>;
    const entries: Record<string, unknown> = {};
    for (let index = 0; index < 4_100; index += 1) entries[`item${index}`] = index;
    wide.extra = entries;
    expectDerivationError(
      () => derivePurposeAndWorkstreamRequirements(wide),
      'material_bounds_invalid',
    );
  });

  it('returns a deeply immutable repeatable result without mutating input', () => {
    const input = baseInput();
    input.purposeSignals.push({
      signal: 'produce_design',
      evidenceRefs: ['evidence:z', 'evidence:a'],
    });
    input.workstreamSignals = [
      {
        signal: 'design_responsibility',
        responsibilityRefs: ['responsibility:design'],
        evidenceRefs: ['evidence:design'],
      },
    ];
    const before = structuredClone(input);

    const first = derivePurposeAndWorkstreamRequirements(input);
    const second = derivePurposeAndWorkstreamRequirements(structuredClone(input));

    expect(input).toEqual(before);
    expect(first).toEqual(second);
    expect(Object.keys(first).sort()).toEqual(
      ['authorityEffect', 'purposeCandidates', 'status', 'workstreamCandidates'].sort(),
    );
    expect(Object.isFrozen(first)).toBe(true);
    expect(Object.isFrozen(first.purposeCandidates)).toBe(true);
    expect(Object.isFrozen(first.purposeCandidates[0])).toBe(true);
    expect(Object.isFrozen(first.purposeCandidates[0]?.evidenceRefs)).toBe(true);
    expect(Object.isFrozen(first.workstreamCandidates)).toBe(true);
    expect(Object.isFrozen(first.workstreamCandidates[0])).toBe(true);
    expect(Object.isFrozen(first.workstreamCandidates[0]?.responsibilityRefs)).toBe(true);
    expect(Object.isFrozen(first.workstreamCandidates[0]?.evidenceRefs)).toBe(true);
  });
});

function baseInput(): MutablePurposeWorkstreamInput {
  return {
    sliceRef: 'slice:phase-1c',
    boundedOutcomeRef: 'outcome:bounded',
    boundaryState: 'single_requested_outcome',
    outcomeState: 'classified',
    purposeSignals: [{ signal: 'explain_material', evidenceRefs: ['evidence:explain'] }],
    specialtyState: 'classified',
    workstreamSignals: [],
    qualifiedWorkstreamHints: [],
    continuation: { kind: 'none' },
  };
}

function expectDerivationError(
  action: () => unknown,
  reason: InstanceType<typeof PurposeWorkstreamDerivationError>['reason'],
): void {
  expect(action).toThrowError(
    expect.objectContaining({
      name: 'PurposeWorkstreamDerivationError',
      reason,
      wouldBlock: true,
    }),
  );
}

type Mutable<T> = {
  -readonly [Key in keyof T]: T[Key] extends readonly (infer Item)[]
    ? Mutable<Item>[]
    : T[Key] extends object
      ? Mutable<T[Key]>
      : T[Key];
};

type MutablePurposeWorkstreamInput = Mutable<PurposeWorkstreamDerivationInput>;
