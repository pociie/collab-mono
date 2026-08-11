import { describe, expect, it } from 'vitest';
import {
  CAPABILITY_REQUEST_DERIVATION_SIGNALS,
  deriveCapabilityRequests,
  ROUTING_CAPABILITY_IDS,
  ROUTING_EXECUTION_MODES,
  ROUTING_PATTERN_IDS,
  ROUTING_STANDARD_EFFECT_IDS,
  type CapabilityRequestDerivationErrorReason,
  type CapabilityRequestDerivationInput,
  type CapabilityRequestSignalFact,
  type RoutingCapabilityId,
  type RoutingStandardEffectId,
} from '../domain/execution-routing/index.js';

const EFFECT_CASES = [
  ['workspace_read', 'workspace_read'],
  ['artifact_write', 'artifact_write'],
  ['mutation', 'workspace_write'],
  ['command_execution', 'command_execute'],
  ['external_action', 'external_action'],
  ['dispatch', 'agent_dispatch'],
  ['commit', 'commit_create'],
  ['completion', null],
  ['session_observation', 'session_observe'],
  ['session_control', 'session_control'],
] as const satisfies readonly (readonly [RoutingStandardEffectId, RoutingCapabilityId | null])[];

describe('capability-request derivation policy', () => {
  it('exposes only the exact frozen signal vocabulary', () => {
    expect(CAPABILITY_REQUEST_DERIVATION_SIGNALS).toEqual([
      'requested_effect',
      'explicit_capability',
    ]);
    expect(Object.isFrozen(CAPABILITY_REQUEST_DERIVATION_SIGNALS)).toBe(true);
  });

  it.each(EFFECT_CASES)('maps requested effect %s to %s', (effectId, capabilityId) => {
    const result = deriveCapabilityRequests(
      input([requestedEffect('signal:effect', effectId, [`evidence:${effectId}`])]),
    );

    expect(result).toEqual({
      sliceRef: 'slice:phase-1e',
      boundedOutcomeRef: 'outcome:phase-1e',
      status: 'resolved',
      capabilityRequests: capabilityId
        ? [
            {
              capabilityId,
              requirement: 'required',
              evidenceRefs: [`evidence:${effectId}`, 'evidence:slice'].sort(),
            },
          ]
        : [],
      selectionEvidenceRefs: [`evidence:${effectId}`, 'evidence:slice'].sort(),
      authorityEffect: 'none',
    });
  });

  it('keeps completion as an effect-decision-only signal with no invented capability', () => {
    const result = deriveCapabilityRequests(
      input([requestedEffect('signal:completion', 'completion', ['evidence:completion'])]),
    );

    expect(result.status).toBe('resolved');
    expect(result.capabilityRequests).toEqual([]);
    expect(result.selectionEvidenceRefs).toEqual(['evidence:completion', 'evidence:slice']);
    expect(result.authorityEffect).toBe('none');
  });

  it('accepts all 16 capabilities only through explicit required or optional facts', () => {
    expect(ROUTING_CAPABILITY_IDS).toHaveLength(16);
    const signals = [...ROUTING_CAPABILITY_IDS]
      .reverse()
      .map((capabilityId, index) =>
        explicitCapability(
          `signal:${index}`,
          capabilityId,
          index % 2 === 0 ? 'required' : 'optional',
          [`evidence:${capabilityId}`],
        ),
      );

    const result = deriveCapabilityRequests(input(signals));

    expect(result.status).toBe('resolved');
    expect(result.capabilityRequests.map(request => request.capabilityId)).toEqual(
      ROUTING_CAPABILITY_IDS,
    );
    expect(result.capabilityRequests.map(request => request.requirement)).toEqual(
      ROUTING_CAPABILITY_IDS.map(capabilityId => {
        const signal = signals.find(
          candidate =>
            candidate.signal === 'explicit_capability' && candidate.capabilityId === capabilityId,
        );
        return signal?.signal === 'explicit_capability' ? signal.requirement : undefined;
      }),
    );
    for (const request of result.capabilityRequests) {
      expect(request.evidenceRefs).toContain(`evidence:${request.capabilityId}`);
      expect(request.evidenceRefs).toContain('evidence:slice');
    }
  });

  it('merges duplicate requests with required dominance, canonical order, and evidence union', () => {
    const facts = input([
      explicitCapability('signal:external', 'external_action', 'optional', [
        'evidence:external',
        'evidence:shared',
      ]),
      explicitCapability('signal:write-optional', 'workspace_write', 'optional', ['evidence:z']),
      requestedEffect('signal:mutation', 'mutation', ['evidence:a', 'evidence:shared']),
      explicitCapability('signal:model', 'model_inference', 'optional', ['evidence:model']),
      requestedEffect('signal:completion', 'completion', ['evidence:completion']),
    ]);
    facts.evidenceRefs = ['evidence:slice-z', 'evidence:shared', 'evidence:slice-a'];

    const result = deriveCapabilityRequests(facts);

    expect(result).toEqual({
      sliceRef: facts.sliceRef,
      boundedOutcomeRef: facts.boundedOutcomeRef,
      status: 'resolved',
      capabilityRequests: [
        {
          capabilityId: 'model_inference',
          requirement: 'optional',
          evidenceRefs: [
            'evidence:model',
            'evidence:shared',
            'evidence:slice-a',
            'evidence:slice-z',
          ],
        },
        {
          capabilityId: 'workspace_write',
          requirement: 'required',
          evidenceRefs: [
            'evidence:a',
            'evidence:shared',
            'evidence:slice-a',
            'evidence:slice-z',
            'evidence:z',
          ],
        },
        {
          capabilityId: 'external_action',
          requirement: 'optional',
          evidenceRefs: [
            'evidence:external',
            'evidence:shared',
            'evidence:slice-a',
            'evidence:slice-z',
          ],
        },
      ],
      selectionEvidenceRefs: [
        'evidence:a',
        'evidence:completion',
        'evidence:external',
        'evidence:model',
        'evidence:shared',
        'evidence:slice-a',
        'evidence:slice-z',
        'evidence:z',
      ],
      authorityEffect: 'none',
    });
  });

  it('returns an atomic require-context result when capability-request signals are empty', () => {
    expect(deriveCapabilityRequests(input([]))).toEqual({
      sliceRef: 'slice:phase-1e',
      boundedOutcomeRef: 'outcome:phase-1e',
      status: 'unresolved',
      capabilityRequests: [],
      selectionEvidenceRefs: ['evidence:slice'],
      missingContextKinds: ['capability_request_signals'],
      unresolvedOutcome: 'require_context',
      authorityEffect: 'none',
    });
  });

  it('throws the exact typed fail-closed errors with zero authority effect', () => {
    const cases: readonly [unknown, CapabilityRequestDerivationErrorReason][] = [
      [null, 'material_invalid'],
      [{}, 'material_invalid'],
      [
        input([
          {
            ...requestedEffect('signal:bad-effect', 'workspace_read'),
            effectId: 'filesystem_read',
          } as never,
        ]),
        'effect_invalid',
      ],
      [
        input([
          {
            ...explicitCapability('signal:bad-capability', 'workspace_read'),
            capabilityId: 'filesystem_read',
          } as never,
        ]),
        'capability_invalid',
      ],
      [
        input([
          {
            ...explicitCapability('signal:bad-requirement', 'workspace_read'),
            requirement: 'preferred',
          } as never,
        ]),
        'capability_invalid',
      ],
    ];

    for (const [value, reason] of cases) {
      expectDerivationError(() => deriveCapabilityRequests(value), reason);
    }
  });

  it('rejects duplicate signal and evidence refs without collapsing input facts', () => {
    const duplicateSignals = input([
      requestedEffect('signal:same', 'workspace_read'),
      requestedEffect('signal:same', 'completion'),
    ]);
    expectDerivationError(() => deriveCapabilityRequests(duplicateSignals), 'duplicate_ref');

    const duplicateSliceEvidence = input();
    duplicateSliceEvidence.evidenceRefs = ['evidence:same', 'evidence:same'];
    expectDerivationError(() => deriveCapabilityRequests(duplicateSliceEvidence), 'duplicate_ref');

    const duplicateSignalEvidence = input();
    duplicateSignalEvidence.signals[0]!.evidenceRefs = ['evidence:same', 'evidence:same'];
    expectDerivationError(() => deriveCapabilityRequests(duplicateSignalEvidence), 'duplicate_ref');
  });

  it('rejects empty slice-level or fact-level evidence atomically', () => {
    const emptySliceEvidence = input();
    emptySliceEvidence.evidenceRefs = [];
    expectDerivationError(() => deriveCapabilityRequests(emptySliceEvidence), 'evidence_empty');

    const emptyFactEvidence = input();
    emptyFactEvidence.signals[0]!.evidenceRefs = [];
    expectDerivationError(() => deriveCapabilityRequests(emptyFactEvidence), 'evidence_empty');
  });

  it('rejects discriminator-inapplicable, missing, extra, and authority-adjacent fields', () => {
    const malformedSignals: unknown[] = [
      { signalRef: 'signal:x', signal: 'requested_effect', evidenceRefs: ['evidence:x'] },
      {
        ...requestedEffect('signal:x', 'workspace_read'),
        capabilityId: 'workspace_read',
      },
      {
        ...explicitCapability('signal:x', 'workspace_read'),
        effectId: 'workspace_read',
      },
      {
        ...requestedEffect('signal:x', 'workspace_read'),
        signal: 'candidate_capability',
      },
    ];
    for (const signal of malformedSignals) {
      expectDerivationError(
        () => deriveCapabilityRequests({ ...input(), signals: [signal] }),
        'material_invalid',
      );
    }

    for (const [key, value] of [
      ['mode', 'single_task'],
      ['purpose', 'implement'],
      ['workstream', 'implementation'],
      ['patternId', 'pipeline'],
      ['provider', 'provider:selected'],
      ['model', 'model:selected'],
      ['supportedCapabilities', ['workspace_write']],
      ['candidateCapabilities', ['workspace_write']],
      ['ownerDecision', 'allowed'],
      ['evidenceTier', 'E4'],
      ['effectiveEnvelope', {}],
      ['rawPrompt', 'write the file'],
      ['claimRef', 'claim:write'],
      ['authorityEffect', 'grant'],
    ] as const) {
      const material = input() as unknown as Record<string, unknown>;
      material[key] = value;
      expectDerivationError(() => deriveCapabilityRequests(material), 'material_invalid');
    }
  });

  it('rejects accessors without executing them, symbols, unsafe prototypes, and cycles', () => {
    const accessor = input();
    let getterCalls = 0;
    Object.defineProperty(accessor, 'sliceRef', {
      enumerable: true,
      get() {
        getterCalls += 1;
        return 'slice:accessor';
      },
    });
    expectDerivationError(() => deriveCapabilityRequests(accessor), 'material_invalid');
    expect(getterCalls).toBe(0);

    const nestedAccessor = input();
    Object.defineProperty(nestedAccessor.signals[0], 'effectId', {
      enumerable: true,
      get() {
        getterCalls += 1;
        return 'workspace_read';
      },
    });
    expectDerivationError(() => deriveCapabilityRequests(nestedAccessor), 'material_invalid');
    expect(getterCalls).toBe(0);

    const symbol = input() as unknown as Record<PropertyKey, unknown>;
    symbol[Symbol('hidden')] = true;
    expectDerivationError(() => deriveCapabilityRequests(symbol), 'material_invalid');

    expectDerivationError(
      () => deriveCapabilityRequests(Object.assign(Object.create(null), input())),
      'material_invalid',
    );
    expectDerivationError(
      () => deriveCapabilityRequests(Object.assign(Object.create({ polluted: true }), input())),
      'material_invalid',
    );

    const cyclic = input() as unknown as Record<string, unknown>;
    cyclic.extra = cyclic;
    expectDerivationError(() => deriveCapabilityRequests(cyclic), 'material_invalid');
  });

  it('rejects sparse, extended, non-canonical, and custom-prototype arrays', () => {
    const sparseSignals = input();
    sparseSignals.signals = new Array(1) as MutableSignal[];
    expectDerivationError(() => deriveCapabilityRequests(sparseSignals), 'material_invalid');

    const sparseEvidence = input();
    sparseEvidence.signals[0]!.evidenceRefs = new Array(1) as string[];
    expectDerivationError(() => deriveCapabilityRequests(sparseEvidence), 'material_invalid');

    const extended = input();
    (extended.evidenceRefs as string[] & { extra?: boolean }).extra = true;
    expectDerivationError(() => deriveCapabilityRequests(extended), 'material_invalid');

    const noncanonical = input();
    (noncanonical.signals as MutableSignal[] & { '01'?: MutableSignal })['01'] =
      noncanonical.signals[0];
    expectDerivationError(() => deriveCapabilityRequests(noncanonical), 'material_invalid');

    const customArray = input();
    Object.setPrototypeOf(customArray.signals, Object.create(Array.prototype));
    expectDerivationError(() => deriveCapabilityRequests(customArray), 'material_invalid');
  });

  it('rejects replayable authority material at any depth before shape parsing', () => {
    for (const key of [
      'authorization',
      'accessToken',
      'api_key',
      'refresh-token',
      'credentials',
      'replayableAuthority',
    ]) {
      const material = input() as unknown as Record<string, unknown>;
      (material.signals as Record<string, unknown>[])[0]![key] = 'opaque-secret';
      expectDerivationError(
        () => deriveCapabilityRequests(material),
        'replayable_authority_material',
      );
    }
  });

  it('enforces value-safe 256-character refs and rejects unsafe reference material', () => {
    const maximum = input();
    maximum.sliceRef = `s${'a'.repeat(255)}`;
    expect(deriveCapabilityRequests(maximum).sliceRef).toHaveLength(256);

    for (const mutate of [
      (material: MutableInput) => (material.sliceRef = `s${'a'.repeat(256)}`),
      (material: MutableInput) => (material.boundedOutcomeRef = ''),
      (material: MutableInput) => (material.signals[0]!.signalRef = '../unsafe path'),
      (material: MutableInput) => (material.evidenceRefs[0] = 'evidence with space'),
    ]) {
      const material = input();
      mutate(material);
      expectDerivationError(() => deriveCapabilityRequests(material), 'ref_invalid');
    }
  });

  it('enforces 64-item array, depth-32, and 4,096-entry whole-material bounds', () => {
    const maximumSignals = input(
      Array.from({ length: 64 }, (_, index) =>
        requestedEffect(`signal:${index}`, 'completion', [`evidence:${index}`]),
      ),
    );
    expect(deriveCapabilityRequests(maximumSignals).status).toBe('resolved');

    const tooManySignals = input([
      ...maximumSignals.signals,
      requestedEffect('signal:64', 'completion', ['evidence:64']),
    ]);
    expectDerivationError(() => deriveCapabilityRequests(tooManySignals), 'material_invalid');

    const tooManyRefs = input();
    tooManyRefs.evidenceRefs = Array.from({ length: 65 }, (_, index) => `evidence:${index}`);
    expectDerivationError(() => deriveCapabilityRequests(tooManyRefs), 'material_invalid');

    const deep = input() as unknown as Record<string, unknown>;
    let cursor: Record<string, unknown> = {};
    deep.extra = cursor;
    for (let index = 0; index < 33; index += 1) {
      const next: Record<string, unknown> = {};
      cursor.next = next;
      cursor = next;
    }
    expectDerivationError(() => deriveCapabilityRequests(deep), 'material_invalid');

    const wide = input() as unknown as Record<string, unknown>;
    const entries: Record<string, number> = {};
    for (let index = 0; index < 4_100; index += 1) entries[`item${index}`] = index;
    wide.extra = entries;
    expectDerivationError(() => deriveCapabilityRequests(wide), 'material_invalid');
  });

  it('fails atomically when any non-empty signal set contains an invalid fact', () => {
    const material = input([
      requestedEffect('signal:valid', 'workspace_read'),
      {
        ...requestedEffect('signal:invalid', 'completion'),
        effectId: 'unknown_effect',
      } as never,
    ]);

    expectDerivationError(() => deriveCapabilityRequests(material), 'effect_invalid');
  });

  it('is independent from all six modes and all six patterns', () => {
    expect(ROUTING_EXECUTION_MODES).toHaveLength(6);
    expect(ROUTING_PATTERN_IDS).toHaveLength(6);
    const baseline = deriveCapabilityRequests(input());
    const externalFixtures = ROUTING_EXECUTION_MODES.flatMap(mode =>
      ROUTING_PATTERN_IDS.map(patternId => ({ mode, patternId, facts: input() })),
    );

    expect(externalFixtures).toHaveLength(36);
    for (const fixture of externalFixtures) {
      expect(deriveCapabilityRequests(fixture.facts)).toEqual(baseline);
    }
  });

  it('covers the complete frozen 10-effect mapping and no additional effect ids', () => {
    expect(ROUTING_STANDARD_EFFECT_IDS).toEqual(EFFECT_CASES.map(([effectId]) => effectId));
    expect(ROUTING_STANDARD_EFFECT_IDS).toHaveLength(10);
  });

  it('is repeatable, input-order independent, non-mutating, and deeply immutable', () => {
    const material = input([
      explicitCapability('signal:optional', 'workspace_write', 'optional', ['evidence:z']),
      requestedEffect('signal:required', 'mutation', ['evidence:a']),
      explicitCapability('signal:mcp', 'mcp_use', 'optional', ['evidence:mcp']),
    ]);
    material.evidenceRefs = ['evidence:slice-z', 'evidence:slice-a'];
    const before = structuredClone(material);

    const first = deriveCapabilityRequests(material);
    const second = deriveCapabilityRequests(structuredClone(material));
    const reordered = deriveCapabilityRequests({
      ...structuredClone(material),
      signals: [...structuredClone(material.signals)].reverse(),
    });

    expect(material).toEqual(before);
    expect(first).toEqual(second);
    expect(first).toEqual(reordered);
    expect(Object.keys(first).sort()).toEqual(
      [
        'authorityEffect',
        'boundedOutcomeRef',
        'capabilityRequests',
        'selectionEvidenceRefs',
        'sliceRef',
        'status',
      ].sort(),
    );
    expectDeeplyFrozen(first);
  });
});

function input(
  signals: MutableSignal[] = [requestedEffect('signal:workspace-read', 'workspace_read')],
): MutableInput {
  return {
    sliceRef: 'slice:phase-1e',
    boundedOutcomeRef: 'outcome:phase-1e',
    signals,
    evidenceRefs: ['evidence:slice'],
  };
}

function requestedEffect(
  signalRef: string,
  effectId: RoutingStandardEffectId,
  evidenceRefs: string[] = [`evidence:${signalRef.replace(':', '-')}`],
): MutableSignal {
  return { signalRef, signal: 'requested_effect', effectId, evidenceRefs };
}

function explicitCapability(
  signalRef: string,
  capabilityId: RoutingCapabilityId,
  requirement: 'required' | 'optional' = 'required',
  evidenceRefs: string[] = [`evidence:${signalRef.replace(':', '-')}`],
): MutableSignal {
  return { signalRef, signal: 'explicit_capability', capabilityId, requirement, evidenceRefs };
}

function expectDerivationError(
  action: () => unknown,
  reason: CapabilityRequestDerivationErrorReason,
): void {
  expect(action).toThrowError(
    expect.objectContaining({
      name: 'CapabilityRequestDerivationError',
      reason,
      wouldBlock: true,
      authorityEffect: 'none',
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

type MutableInput = Mutable<CapabilityRequestDerivationInput>;
type MutableSignal = Mutable<CapabilityRequestSignalFact>;
