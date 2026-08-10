import { describe, expect, it, vi } from 'vitest';
import type { PromptRunShadowModeObservation } from '../../../application/ports/outbound/run/prompt-run-shadow-mode-observation-recorder.js';
import { InMemoryPromptRunShadowModeObservationRecorder } from './in-memory-prompt-run-shadow-mode-observation-recorder.js';

function alignedComparisonAxes(): PromptRunShadowModeObservation['comparisonAxes'] {
  return [
    { axis: 'route', status: 'aligned', mismatches: [] },
    { axis: 'topology', status: 'aligned', mismatches: [] },
    { axis: 'tier', status: 'aligned', mismatches: [] },
    { axis: 'workstream_role', status: 'aligned', mismatches: [] },
    { axis: 'workspace', status: 'aligned', mismatches: [] },
    { axis: 'rejected_selection', status: 'aligned', mismatches: [] },
  ];
}

function observation(requestRefId: string): PromptRunShadowModeObservation {
  return {
    schemaVersion: 1,
    policyVersion: 'ai-execution-mode-catalog-v1',
    requestRefId,
    purpose: 'communication',
    confidenceBand: 'high',
    selectedMode: 'communication',
    selectionSource: 'conversation_purpose',
    workstreams: [],
    capabilityIds: [],
    trustedEvidenceCount: 0,
    workspaceStatus: 'not_requested',
    authorityLookupExpected: false,
    enforcementPosture: 'enforced',
    comparisonAxes: alignedComparisonAxes(),
    mismatches: ['aligned'],
    zeroGrant: true,
    hardSafety: 'preserved',
    finalEdgeEnforcement: 'required',
    rollbackOwner: 'chat-gateway-compatibility',
    rollbackDisposition: 'disable-shadow-observer',
  };
}

describe('InMemoryPromptRunShadowModeObservationRecorder', () => {
  it('keeps fixed-capacity deeply frozen value-free records', () => {
    const recorder = new InMemoryPromptRunShadowModeObservationRecorder(1);
    recorder.record(observation('req-1'));
    recorder.record(observation('req-2'));

    const records = (
      recorder as unknown as {
        records: Map<string, PromptRunShadowModeObservation>;
      }
    ).records;
    expect(records.has('req-1')).toBe(false);
    const retained = records.get('req-2');
    expect(Object.isFrozen(retained)).toBe(true);
    expect(Object.isFrozen(retained?.workstreams)).toBe(true);
    expect(Object.isFrozen(retained?.capabilityIds)).toBe(true);
    expect(Object.isFrozen(retained?.comparisonAxes)).toBe(true);
    retained?.comparisonAxes.forEach(axis => {
      expect(Object.isFrozen(axis)).toBe(true);
      expect(Object.isFrozen(axis.mismatches)).toBe(true);
    });
    expect(Object.isFrozen(retained?.mismatches)).toBe(true);
    expect(JSON.stringify(retained)).not.toMatch(
      /content|history|workspacePath|teamId|userId|providerId|modelId|authorityRef|reasoning/,
    );
  });

  it.each([
    ['taskRefId', 'customer_secret_identifier'],
    ['content', 'secret prompt'],
    ['workspacePath', '/private/workspace'],
    ['providerId', 'private-provider'],
    ['modelId', 'private-model'],
    ['authorityRef', 'authority:private'],
    ['principal', { teamId: 'team-secret', userId: 'user-secret' }],
    ['secret', { nested: ['credential-value'] }],
  ] as const)('rejects forbidden or extra own material: %s', (key, value) => {
    const recorder = new InMemoryPromptRunShadowModeObservationRecorder();
    expect(() => recorder.record({ ...observation('req-extra'), [key]: value } as never)).toThrow(
      'shadow observation material invalid',
    );
  });

  it('rejects symbols, accessors, and extra properties on nested arrays without invoking them', () => {
    const recorder = new InMemoryPromptRunShadowModeObservationRecorder();
    const withSymbol = observation('req-symbol') as PromptRunShadowModeObservation & {
      [key: symbol]: string;
    };
    withSymbol[Symbol('secret')] = 'secret';
    expect(() => recorder.record(withSymbol)).toThrow('shadow observation material invalid');

    const accessor = observation('req-accessor') as unknown as Record<string, unknown>;
    const getter = vi.fn(() => 'communication');
    Object.defineProperty(accessor, 'purpose', { enumerable: true, get: getter });
    expect(() => recorder.record(accessor as never)).toThrow('shadow observation material invalid');
    expect(getter).not.toHaveBeenCalled();

    const nested = observation('req-nested') as PromptRunShadowModeObservation & {
      workstreams: string[] & { secret?: string };
    };
    nested.workstreams.secret = 'private';
    expect(() => recorder.record(nested)).toThrow('shadow observation material invalid');
  });

  it('rejects custom observation and array prototypes before malicious inherited behavior runs', () => {
    const recorder = new InMemoryPromptRunShadowModeObservationRecorder();
    const inheritedGetter = vi.fn(() => 'secret');
    const customObservation = { ...observation('req-custom-object') };
    Object.setPrototypeOf(customObservation, {
      get content() {
        return inheritedGetter();
      },
    });
    expect(() => recorder.record(customObservation)).toThrow('shadow observation material invalid');
    expect(inheritedGetter).not.toHaveBeenCalled();

    const maliciousSome = vi.fn(() => {
      throw new Error('malicious some invoked');
    });
    class MaliciousArray extends Array<string> {}
    MaliciousArray.prototype.some = maliciousSome as never;
    const subclass = new MaliciousArray('planning');
    expect(() =>
      recorder.record({ ...observation('req-array-subclass'), workstreams: subclass } as never),
    ).toThrow('shadow observation material invalid');
    expect(maliciousSome).not.toHaveBeenCalled();

    const customPrototypeArray = ['planning'];
    Object.setPrototypeOf(customPrototypeArray, { some: maliciousSome });
    expect(() =>
      recorder.record({
        ...observation('req-array-custom-prototype'),
        workstreams: customPrototypeArray,
      } as never),
    ).toThrow('shadow observation material invalid');
    expect(maliciousSome).not.toHaveBeenCalled();
  });

  it('accepts owner-derived value-free policy versions and the unavailable sentinel', () => {
    const recorder = new InMemoryPromptRunShadowModeObservationRecorder();
    recorder.record({ ...observation('req-v2'), policyVersion: 'runtime-mode-policy-v2' });
    recorder.record({
      ...observation('req-unavailable'),
      policyVersion: 'unavailable',
      zeroGrant: 'unavailable',
      hardSafety: 'unavailable',
      finalEdgeEnforcement: 'unavailable',
    });

    const records = (
      recorder as unknown as {
        records: Map<string, PromptRunShadowModeObservation>;
      }
    ).records;
    expect(records.get('req-v2')?.policyVersion).toBe('runtime-mode-policy-v2');
    expect(records.get('req-unavailable')).toMatchObject({
      zeroGrant: 'unavailable',
      hardSafety: 'unavailable',
      finalEdgeEnforcement: 'unavailable',
    });
  });

  it('rejects value-bearing correlation and invalid safety markers', () => {
    const recorder = new InMemoryPromptRunShadowModeObservationRecorder();
    expect(() =>
      recorder.record({ ...observation('req-1'), requestRefId: '/path/to/a file' }),
    ).toThrow('shadow observation correlation invalid');
    expect(() =>
      recorder.record({ ...observation('req-1'), requestRefId: 'customer_secret_identifier' }),
    ).toThrow('shadow observation correlation invalid');
    expect(() => recorder.record({ ...observation('req-1'), zeroGrant: false } as never)).toThrow(
      'shadow observation safety marker invalid',
    );
    expect(() =>
      recorder.record({ ...observation('req-1'), zeroGrant: 'unavailable' } as never),
    ).toThrow('shadow observation safety marker invalid');
    expect(() =>
      recorder.record({ ...observation('req-1'), policyVersion: 'secret value' }),
    ).toThrow('shadow observation policy version invalid');
  });

  it('refines only the mismatch set from the actual legacy auto-route fact', () => {
    const recorder = new InMemoryPromptRunShadowModeObservationRecorder();
    recorder.record(observation('req-auto-route'));

    recorder.observe({ requestRefId: 'req-auto-route', autoRouteSelected: true });
    const records = (
      recorder as unknown as {
        records: Map<string, PromptRunShadowModeObservation>;
      }
    ).records;
    expect(records.get('req-auto-route')).toEqual({
      ...observation('req-auto-route'),
      comparisonAxes: [
        {
          axis: 'route',
          status: 'mismatch',
          mismatches: ['legacy_auto_route_without_mode_authority'],
        },
        ...alignedComparisonAxes().slice(1),
      ],
      mismatches: ['legacy_auto_route_without_mode_authority'],
    });

    recorder.observe({ requestRefId: 'req-auto-route', autoRouteSelected: false });
    expect(records.get('req-auto-route')).toEqual(observation('req-auto-route'));
    expect(() =>
      recorder.observe({
        requestRefId: 'req-auto-route',
        autoRouteSelected: true,
        content: 'forbidden',
      } as never),
    ).toThrow('legacy auto-route observation invalid');

    const nonEnumerable = { requestRefId: 'req-auto-route' };
    Object.defineProperty(nonEnumerable, 'autoRouteSelected', { value: true, enumerable: false });
    expect(() => recorder.observe(nonEnumerable as never)).toThrow(
      'legacy auto-route observation invalid',
    );

    const accessor = { requestRefId: 'req-auto-route' };
    Object.defineProperty(accessor, 'autoRouteSelected', { get: () => true, enumerable: true });
    expect(() => recorder.observe(accessor as never)).toThrow(
      'legacy auto-route observation invalid',
    );

    expect(() =>
      recorder.observe({
        requestRefId: 'req-auto-route',
        autoRouteSelected: true,
        [Symbol('forbidden')]: true,
      } as never),
    ).toThrow('legacy auto-route observation invalid');

    const customPrototype = Object.assign(Object.create({ inherited: true }), {
      requestRefId: 'req-auto-route',
      autoRouteSelected: true,
    });
    expect(() => recorder.observe(customPrototype as never)).toThrow(
      'legacy auto-route observation invalid',
    );
  });

  it('retains unknown axes without recording the comparison as aligned', () => {
    const recorder = new InMemoryPromptRunShadowModeObservationRecorder();
    const comparisonAxes = alignedComparisonAxes().map(axis =>
      axis.axis === 'tier' || axis.axis === 'rejected_selection'
        ? { ...axis, status: 'unknown' as const }
        : axis,
    );

    recorder.record({ ...observation('req-unknown'), comparisonAxes, mismatches: [] });
    expect(recorder.snapshot('req-unknown')?.comparisonAxes).toEqual(comparisonAxes);
    expect(recorder.snapshot('req-unknown')?.mismatches).toEqual([]);
    expect(() =>
      recorder.record({
        ...observation('req-unknown-aligned'),
        comparisonAxes,
        mismatches: ['aligned'],
      }),
    ).toThrow('shadow observation comparison invalid');
  });

  it('validates exact axis order, vocabulary, status, and mismatch attribution', () => {
    const recorder = new InMemoryPromptRunShadowModeObservationRecorder();
    const expectInvalid = (comparisonAxes: unknown, mismatches: unknown = ['aligned']) =>
      expect(() =>
        recorder.record({
          ...observation('req-invalid-comparison'),
          comparisonAxes,
          mismatches,
        } as never),
      ).toThrow('shadow observation comparison invalid');

    expectInvalid([...alignedComparisonAxes()].reverse());
    expectInvalid(alignedComparisonAxes().slice(0, 5));
    expectInvalid(
      alignedComparisonAxes().map(axis =>
        axis.axis === 'tier' ? { ...axis, status: 'unavailable' } : axis,
      ),
    );
    expectInvalid(
      alignedComparisonAxes().map(axis =>
        axis.axis === 'tier'
          ? {
              ...axis,
              status: 'unknown',
              mismatches: ['legacy_model_tier_differs_from_shadow_profile'],
            }
          : axis,
      ),
      ['legacy_model_tier_differs_from_shadow_profile'],
    );
    expectInvalid(
      alignedComparisonAxes().map(axis =>
        axis.axis === 'tier' ? { ...axis, status: 'mismatch' } : axis,
      ),
    );
    expectInvalid(
      alignedComparisonAxes().map(axis =>
        axis.axis === 'tier'
          ? {
              ...axis,
              status: 'mismatch',
              mismatches: ['legacy_status_planning_expansion'],
            }
          : axis,
      ),
      ['legacy_status_planning_expansion'],
    );
    const tierMismatch = alignedComparisonAxes().map(axis =>
      axis.axis === 'tier'
        ? {
            ...axis,
            status: 'mismatch',
            mismatches: ['legacy_model_tier_differs_from_shadow_profile'],
          }
        : axis,
    );
    expectInvalid(tierMismatch, []);
    expectInvalid(tierMismatch, [
      'legacy_model_tier_differs_from_shadow_profile',
      'legacy_model_tier_differs_from_shadow_profile',
    ]);
    expectInvalid(
      alignedComparisonAxes().map(axis =>
        axis.axis === 'tier' ? { ...axis, providerId: 'forbidden' } : axis,
      ),
    );
    expectInvalid(
      alignedComparisonAxes().map(axis =>
        axis.axis === 'route'
          ? {
              ...axis,
              status: 'mismatch',
              mismatches: [
                'legacy_auto_route_without_mode_authority',
                'legacy_status_planning_expansion',
              ],
            }
          : axis,
      ),
      ['legacy_auto_route_without_mode_authority', 'legacy_status_planning_expansion'],
    );
    expectInvalid(
      alignedComparisonAxes().map(axis =>
        axis.axis === 'route'
          ? axis
          : {
              ...axis,
              status: 'unknown',
            },
      ),
      ['shadow_profile_derivation_unavailable'],
    );
  });

  it('keeps legacy auto-route additive when the retained comparison is unavailable', () => {
    const recorder = new InMemoryPromptRunShadowModeObservationRecorder();
    const comparisonAxes = alignedComparisonAxes().map(axis => ({
      ...axis,
      status: 'unknown' as const,
    }));
    recorder.record({
      ...observation('req-unavailable-auto-route'),
      comparisonAxes,
      mismatches: ['shadow_profile_derivation_unavailable'],
      policyVersion: 'unavailable',
      zeroGrant: 'unavailable',
      hardSafety: 'unavailable',
      finalEdgeEnforcement: 'unavailable',
    });

    recorder.observe({ requestRefId: 'req-unavailable-auto-route', autoRouteSelected: true });
    expect(recorder.snapshot('req-unavailable-auto-route')).toMatchObject({
      comparisonAxes: [
        {
          axis: 'route',
          status: 'mismatch',
          mismatches: ['legacy_auto_route_without_mode_authority'],
        },
        ...comparisonAxes.slice(1),
      ],
      mismatches: [
        'legacy_auto_route_without_mode_authority',
        'shadow_profile_derivation_unavailable',
      ],
    });

    recorder.observe({ requestRefId: 'req-unavailable-auto-route', autoRouteSelected: false });
    expect(recorder.snapshot('req-unavailable-auto-route')).toMatchObject({
      comparisonAxes,
      mismatches: ['shadow_profile_derivation_unavailable'],
    });
  });
});
