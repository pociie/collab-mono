import { describe, expect, it } from 'vitest';

import type { PhaseTransitionSnapshot } from '../domain/phase-topology.js';
import {
  EvidenceRevision,
  PhaseGateEvidence,
  createExplicitPhaseTransitionAdmissionPolicy,
  type PhaseGateKind,
  type PhaseTransitionAdmissionSnapshot,
} from '../domain/phase-transition-policy.js';
import { EvaluatePhaseTransition } from './evaluate-phase-transition.js';
import type {
  PhaseTopologyPort,
  PhaseTopologyTransitionSnapshot,
} from './phase-topology-port.js';

class InMemoryPhaseTopologyPort implements PhaseTopologyPort {
  readonly evaluatedAdmissions: PhaseTransitionAdmissionSnapshot[] = [];

  constructor(
    private readonly mutate: (
      result: PhaseTopologyTransitionSnapshot,
    ) => PhaseTopologyTransitionSnapshot = result => result,
  ) {}

  initialState() {
    return 'planned' as const;
  }

  allows(candidate: PhaseTransitionSnapshot): boolean {
    return candidate.from === 'planned' && candidate.to === 'ready';
  }

  evaluate(admission: PhaseTransitionAdmissionSnapshot): PhaseTopologyTransitionSnapshot {
    this.evaluatedAdmissions.push(structuredClone(admission));
    const topologicallyAllowed = this.allows(admission.candidate);
    return this.mutate({
      candidate: admission.candidate,
      topologicallyAllowed,
      policyAllowed: admission.allowed,
      transitioned: topologicallyAllowed && admission.allowed,
      resultingState: topologicallyAllowed && admission.allowed ? admission.candidate.to : admission.candidate.from,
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
    expect(topology.evaluatedAdmissions).toHaveLength(1);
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
});
