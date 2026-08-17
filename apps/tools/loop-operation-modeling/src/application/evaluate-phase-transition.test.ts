import { describe, expect, it } from 'vitest';

import type { PhaseTransitionSnapshot } from '../domain/phase-topology.js';
import {
  EvidenceRevision,
  PhaseGateEvidence,
  createExplicitPhaseTransitionAdmissionPolicy,
  type PhaseTransitionAdmissionSnapshot,
} from '../domain/phase-transition-policy.js';
import { EvaluatePhaseTransition } from './evaluate-phase-transition.js';
import type {
  PhaseTopologyPort,
  PhaseTopologyTransitionSnapshot,
} from './phase-topology-port.js';

class InMemoryPhaseTopologyPort implements PhaseTopologyPort {
  readonly evaluatedAdmissions: PhaseTransitionAdmissionSnapshot[] = [];

  initialState() {
    return 'planned' as const;
  }

  allows(candidate: PhaseTransitionSnapshot): boolean {
    return candidate.from === 'planned' && candidate.to === 'ready';
  }

  evaluate(admission: PhaseTransitionAdmissionSnapshot): PhaseTopologyTransitionSnapshot {
    this.evaluatedAdmissions.push(structuredClone(admission));
    const topologicallyAllowed = this.allows(admission.candidate);
    return {
      candidate: admission.candidate,
      topologicallyAllowed,
      policyAllowed: admission.allowed,
      transitioned: topologicallyAllowed && admission.allowed,
      resultingState: topologicallyAllowed && admission.allowed ? admission.candidate.to : admission.candidate.from,
      emittedActionCount: 0,
    };
  }
}

const request = (authority = true) => {
  const revision = new EvidenceRevision(`sha256:${'b'.repeat(64)}`);
  return {
    from: 'planned' as const,
    to: 'ready' as const,
    authority: new PhaseGateEvidence('authority', authority, revision, 'owner'),
    approval: new PhaseGateEvidence('approval', true, revision, 'decision'),
    settlement: new PhaseGateEvidence('settlement', true, revision, 'resources'),
    evidenceFreshness: new PhaseGateEvidence('evidence_freshness', true, revision, 'digest'),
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
    ).execute(request(false));
    expect(result.admission.failures).toEqual(['authority_denied']);
    expect(result.topology).toMatchObject({ transitioned: false, resultingState: 'planned' });
  });
});
