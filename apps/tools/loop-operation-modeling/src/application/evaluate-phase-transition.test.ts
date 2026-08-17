import { describe, expect, it } from 'vitest';

import type { PhaseTransitionSnapshot } from '../domain/phase-topology.js';
import {
  EvidenceRevision,
  PhaseGateEvidence,
  createExplicitPhaseTransitionAdmissionPolicy,
  type PhaseGateKind,
} from '../domain/phase-transition-policy.js';
import { EvaluatePhaseTransition } from './evaluate-phase-transition.js';
import type {
  PhaseTopologyEvaluationRequest,
  PhaseTopologyPort,
  PhaseTopologyTransitionSnapshot,
} from './phase-topology-port.js';

class InMemoryPhaseTopologyPort implements PhaseTopologyPort {
  readonly evaluatedRequests: PhaseTopologyEvaluationRequest[] = [];

  constructor(
    private readonly mutate: (
      result: PhaseTopologyTransitionSnapshot,
    ) => PhaseTopologyTransitionSnapshot = result => result,
    private readonly observeRequest: (request: PhaseTopologyEvaluationRequest) => void = () => {},
    private readonly observeCandidate: (candidate: PhaseTransitionSnapshot) => void = () => {},
  ) {}

  initialState() {
    return 'planned' as const;
  }

  allows(candidate: PhaseTransitionSnapshot): boolean {
    this.observeCandidate(candidate);
    return candidate.from === 'planned' && candidate.to === 'ready';
  }

  evaluate(request: PhaseTopologyEvaluationRequest): PhaseTopologyTransitionSnapshot {
    this.observeRequest(request);
    this.evaluatedRequests.push(structuredClone(request));
    const topologicallyAllowed = this.allows(request.candidate);
    return this.mutate({
      candidate: request.candidate,
      topologicallyAllowed,
      policyAllowed: request.policyAllowed,
      transitioned: topologicallyAllowed && request.policyAllowed,
      resultingState:
        topologicallyAllowed && request.policyAllowed
          ? request.candidate.to
          : request.candidate.from,
      emittedActionCount: 0,
    });
  }
}

const request = (overrides: Partial<Record<PhaseGateKind, boolean>> = {}) => {
  const revision = new EvidenceRevision(`sha256:${'b'.repeat(64)}`);
  return {
    from: 'planned' as const,
    to: 'ready' as const,
    authority: new PhaseGateEvidence('authority', overrides.authority ?? true, revision, 'owner'),
    approval: new PhaseGateEvidence('approval', overrides.approval ?? true, revision, 'decision'),
    settlement: new PhaseGateEvidence(
      'settlement',
      overrides.settlement ?? true,
      revision,
      'resources',
    ),
    evidenceFreshness: new PhaseGateEvidence(
      'evidence_freshness',
      overrides.evidence_freshness ?? true,
      revision,
      'digest',
    ),
  };
};

describe('EvaluatePhaseTransition', () => {
  it('composes a domain admission before asking the topology provider to transition', () => {
    const topology = new InMemoryPhaseTopologyPort();
    const result = new EvaluatePhaseTransition(
      topology,
      createExplicitPhaseTransitionAdmissionPolicy(),
    ).execute(request());
    expect(result.admission.allowed).toBe(true);
    expect(result.topology.transitioned).toBe(true);
    expect(topology.evaluatedRequests).toHaveLength(1);
    expect(topology.evaluatedRequests[0]).toEqual({
      candidate: { from: 'planned', to: 'ready' },
      topologicallyAllowed: true,
      policyAllowed: true,
    });
  });

  it('keeps a legal edge in place when the independent authority policy denies it', () => {
    const result = new EvaluatePhaseTransition(
      new InMemoryPhaseTopologyPort(),
      createExplicitPhaseTransitionAdmissionPolicy(),
    ).execute(request({ authority: false }));
    expect(result.admission.failures).toEqual(['authority_denied']);
    expect(result.topology).toMatchObject({ transitioned: false, resultingState: 'planned' });
  });

  it.each(['authority', 'approval', 'settlement', 'evidence_freshness'] as const)(
    'does not transition after a %s denial',
    gate => {
      const result = new EvaluatePhaseTransition(
        new InMemoryPhaseTopologyPort(),
        createExplicitPhaseTransitionAdmissionPolicy(),
      ).execute(request({ [gate]: false }));
      expect(result.topology).toMatchObject({ transitioned: false, resultingState: 'planned' });
    },
  );

  it.each([
    [
      'candidate substitution',
      (result: PhaseTopologyTransitionSnapshot) => ({
        ...result,
        candidate: { from: 'accepted' as const, to: 'completed' as const },
      }),
    ],
    [
      'false transition result',
      (result: PhaseTopologyTransitionSnapshot) => ({
        ...result,
        transitioned: false,
        resultingState: 'planned' as const,
      }),
    ],
    [
      'wrong resulting state',
      (result: PhaseTopologyTransitionSnapshot) => ({
        ...result,
        resultingState: 'executing' as const,
      }),
    ],
    [
      'topology mismatch',
      (result: PhaseTopologyTransitionSnapshot) => ({
        ...result,
        topologicallyAllowed: false,
      }),
    ],
    [
      'policy mismatch',
      (result: PhaseTopologyTransitionSnapshot) => ({ ...result, policyAllowed: false }),
    ],
    [
      'emitted action',
      (result: PhaseTopologyTransitionSnapshot) => ({ ...result, emittedActionCount: 1 }),
    ],
  ] as const)('rejects provider %s', (_name, mutate) => {
    expect(() =>
      new EvaluatePhaseTransition(
        new InMemoryPhaseTopologyPort(mutate),
        createExplicitPhaseTransitionAdmissionPolicy(),
      ).execute(request()),
    ).toThrow(/provider violated/u);
  });

  it('rejects a provider that claims transition after a domain denial', () => {
    const provider = new InMemoryPhaseTopologyPort(result => ({
      ...result,
      transitioned: true,
      resultingState: 'ready',
    }));
    expect(() =>
      new EvaluatePhaseTransition(provider, createExplicitPhaseTransitionAdmissionPolicy()).execute(
        request({ authority: false }),
      ),
    ).toThrow(/provider violated/u);
  });

  it.each([
    'candidate',
    'topologicallyAllowed',
    'policyAllowed',
    'transitioned',
    'resultingState',
    'emittedActionCount',
  ] as const)('rejects an accessor-backed provider %s field before it can change', field => {
    const provider = new InMemoryPhaseTopologyPort(result => {
      let reads = 0;
      return Object.defineProperty({ ...result }, field, {
        enumerable: true,
        get: () => {
          reads += 1;
          if (reads === 1) return result[field];
          if (field === 'candidate') return { from: 'accepted', to: 'completed' };
          if (field === 'resultingState') return 'executing';
          if (field === 'emittedActionCount') return 7;
          return false;
        },
      }) as PhaseTopologyTransitionSnapshot;
    });
    expect(() =>
      new EvaluatePhaseTransition(provider, createExplicitPhaseTransitionAdmissionPolicy()).execute(
        request(),
      ),
    ).toThrow(/accessor/u);
  });

  it.each(['from', 'to'] as const)(
    'rejects an accessor-backed provider candidate %s field',
    field => {
      const provider = new InMemoryPhaseTopologyPort(result => ({
        ...result,
        candidate: Object.defineProperty({ ...result.candidate }, field, {
          enumerable: true,
          get: () => result.candidate[field],
        }) as PhaseTransitionSnapshot,
      }));
      expect(() =>
        new EvaluatePhaseTransition(
          provider,
          createExplicitPhaseTransitionAdmissionPolicy(),
        ).execute(request()),
      ).toThrow(/accessor/u);
    },
  );

  it('snapshots a data-descriptor proxy once and returns only trusted primitives', () => {
    let descriptorReads = 0;
    const provider = new InMemoryPhaseTopologyPort(result =>
      new Proxy(result, {
        getOwnPropertyDescriptor(target, key) {
          descriptorReads += 1;
          return Reflect.getOwnPropertyDescriptor(target, key);
        },
      }),
    );
    const result = new EvaluatePhaseTransition(
      provider,
      createExplicitPhaseTransitionAdmissionPolicy(),
    ).execute(request());
    expect(result.topology).toEqual({
      candidate: { from: 'planned', to: 'ready' },
      topologicallyAllowed: true,
      policyAllowed: true,
      transitioned: true,
      resultingState: 'ready',
      emittedActionCount: 0,
    });
    expect(descriptorReads).toBe(6);
  });

  it('passes a minimal deeply frozen provider request with no gate evidence', () => {
    const observed: PhaseTopologyEvaluationRequest[] = [];
    const provider = new InMemoryPhaseTopologyPort(
      result => result,
      value => observed.push(value),
    );
    new EvaluatePhaseTransition(provider, createExplicitPhaseTransitionAdmissionPolicy()).execute(
      request(),
    );

    expect(Object.keys(observed[0]).sort()).toEqual([
      'candidate',
      'policyAllowed',
      'topologicallyAllowed',
    ]);
    expect(Object.isFrozen(observed[0])).toBe(true);
    expect(Object.isFrozen(observed[0].candidate)).toBe(true);
    expect('gateDecisions' in observed[0]).toBe(false);
    expect('failures' in observed[0]).toBe(false);
  });

  it('protects the candidate passed to the provider topology query', () => {
    const observed: PhaseTransitionSnapshot[] = [];
    const provider = new InMemoryPhaseTopologyPort(
      result => result,
      () => {},
      candidate => observed.push(candidate),
    );
    new EvaluatePhaseTransition(provider, createExplicitPhaseTransitionAdmissionPolicy()).execute(
      request(),
    );

    expect(Object.isFrozen(observed[0])).toBe(true);
    expect(() => {
      (observed[0] as { from: 'accepted' }).from = 'accepted';
    }).toThrow(TypeError);
  });

  it.each(['authority', 'approval', 'settlement', 'evidence_freshness'] as const)(
    'prevents in-place request mutation after a %s denial',
    gate => {
      const provider = new InMemoryPhaseTopologyPort(
        result => result,
        value => {
          expect(() => {
            (value as { policyAllowed: boolean }).policyAllowed = true;
          }).toThrow(TypeError);
          expect(() => {
            (value.candidate as { from: 'accepted' }).from = 'accepted';
          }).toThrow(TypeError);
        },
      );
      const result = new EvaluatePhaseTransition(
        provider,
        createExplicitPhaseTransitionAdmissionPolicy(),
      ).execute(request({ [gate]: false }));
      expect(result.admission.allowed).toBe(false);
      expect(result.topology).toMatchObject({ transitioned: false, resultingState: 'planned' });
    },
  );

  it('isolates and freezes returned admission and topology snapshots', () => {
    let providerResult: PhaseTopologyTransitionSnapshot | undefined;
    const provider = new InMemoryPhaseTopologyPort(result => {
      providerResult = result;
      return result;
    });
    const result = new EvaluatePhaseTransition(
      provider,
      createExplicitPhaseTransitionAdmissionPolicy(),
    ).execute(request());

    expect(Object.isFrozen(result.admission)).toBe(true);
    expect(Object.isFrozen(result.admission.candidate)).toBe(true);
    expect(Object.isFrozen(result.admission.failures)).toBe(true);
    expect(Object.isFrozen(result.admission.gateDecisions)).toBe(true);
    expect(result.admission.gateDecisions.every(Object.isFrozen)).toBe(true);
    expect(Object.isFrozen(result.topology)).toBe(true);
    expect(Object.isFrozen(result.topology.candidate)).toBe(true);
    expect(result.topology).not.toBe(providerResult);
    expect(result.topology.candidate).not.toBe(providerResult?.candidate);
  });
});
