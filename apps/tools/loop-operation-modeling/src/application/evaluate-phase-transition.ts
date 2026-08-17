import { PhaseTransitionCandidate, type PhaseState } from '../domain/phase-topology.js';
import {
  type PhaseTransitionAdmissionSnapshot,
  PhaseTransitionAdmissionPolicy,
  type PhaseTransitionEvidenceSet,
} from '../domain/phase-transition-policy.js';
import type {
  PhaseTopologyPort,
  PhaseTopologyTransitionSnapshot,
} from './phase-topology-port.js';

export interface EvaluatePhaseTransitionRequest extends PhaseTransitionEvidenceSet {
  readonly from: PhaseState;
  readonly to: PhaseState;
}

export interface EvaluatePhaseTransitionResult {
  readonly admission: PhaseTransitionAdmissionSnapshot;
  readonly topology: PhaseTopologyTransitionSnapshot;
}

export class EvaluatePhaseTransition {
  constructor(
    private readonly topologyPort: PhaseTopologyPort,
    private readonly admissionPolicy: PhaseTransitionAdmissionPolicy,
  ) {}

  execute(request: EvaluatePhaseTransitionRequest): EvaluatePhaseTransitionResult {
    const candidate = new PhaseTransitionCandidate(request.from, request.to);
    const topologicallyAllowed = this.topologyPort.allows(candidate.snapshot());
    const admission = this.admissionPolicy.evaluate(candidate, topologicallyAllowed, request);
    const admissionSnapshot = admission.snapshot();
    const topology = this.topologyPort.evaluate(admissionSnapshot);
    const candidateMatches =
      topology.candidate.from === admissionSnapshot.candidate.from &&
      topology.candidate.to === admissionSnapshot.candidate.to;
    const expectedTransitioned = topologicallyAllowed && admissionSnapshot.allowed;
    const expectedResultingState = expectedTransitioned
      ? admissionSnapshot.candidate.to
      : admissionSnapshot.candidate.from;
    if (
      !candidateMatches ||
      topology.topologicallyAllowed !== topologicallyAllowed ||
      topology.policyAllowed !== admissionSnapshot.allowed ||
      topology.transitioned !== expectedTransitioned ||
      topology.resultingState !== expectedResultingState ||
      topology.emittedActionCount !== 0
    ) {
      throw new Error('phase topology provider violated the pure evaluation contract');
    }
    return Object.freeze({
      admission: admissionSnapshot,
      topology: Object.freeze({ ...topology }),
    });
  }
}
