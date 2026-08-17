import { describe, expect, it } from 'vitest';

import { PhaseTransitionCandidate, phaseProtocolTopology } from './phase-topology.js';
import {
  EvidenceRevision,
  PhaseGateEvidence,
  createExplicitPhaseTransitionAdmissionPolicy,
  type PhaseGateKind,
} from './phase-transition-policy.js';

const revision = new EvidenceRevision(`sha256:${'a'.repeat(64)}`);
const evidence = (overrides: Partial<Record<PhaseGateKind, boolean>> = {}) => ({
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
});

describe('phase transition admission policy', () => {
  it('accepts a legal transition only when all independent owner decisions pass', () => {
    const candidate = new PhaseTransitionCandidate('planned', 'ready');
    const admission = createExplicitPhaseTransitionAdmissionPolicy().evaluate(
      candidate,
      phaseProtocolTopology.allows(candidate.snapshot()),
      evidence(),
    );
    expect(admission.allowed).toBe(true);
    expect(admission.snapshot().failures).toEqual([]);
  });

  it.each([
    ['authority', 'authority_denied'],
    ['approval', 'approval_missing'],
    ['settlement', 'settlement_incomplete'],
    ['evidence_freshness', 'evidence_stale'],
  ] as const)('lets %s independently prevent a legal transition', (gate, failure) => {
    const candidate = new PhaseTransitionCandidate('planned', 'ready');
    const admission = createExplicitPhaseTransitionAdmissionPolicy().evaluate(
      candidate,
      true,
      evidence({ [gate]: false }),
    );
    expect(admission.snapshot().failures).toEqual([failure]);
  });

  it('fails closed on an illegal edge even when all owner decisions pass', () => {
    const candidate = new PhaseTransitionCandidate('planned', 'completed');
    const admission = createExplicitPhaseTransitionAdmissionPolicy().evaluate(
      candidate,
      phaseProtocolTopology.allows(candidate.snapshot()),
      evidence(),
    );
    expect(admission.snapshot().failures).toEqual(['illegal_topology']);
  });

  it('validates evidence revisions and returns mutation-isolated decisions', () => {
    expect(() => new EvidenceRevision('latest')).toThrow(/invalid evidence revision/u);
    const candidate = new PhaseTransitionCandidate('planned', 'ready');
    const admission = createExplicitPhaseTransitionAdmissionPolicy().evaluate(
      candidate,
      true,
      evidence(),
    );
    const snapshot = admission.snapshot();
    (snapshot.gateDecisions as unknown as { reason: string }[])[0].reason = 'mutated';
    expect(admission.snapshot().gateDecisions[0].reason).toBe('owner');
  });
});
