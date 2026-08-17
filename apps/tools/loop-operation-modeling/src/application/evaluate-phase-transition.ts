import { PhaseTransitionCandidate, type PhaseState } from '../domain/phase-topology.js';
import {
  type PhaseTransitionAdmissionSnapshot,
  PhaseTransitionAdmissionPolicy,
  type PhaseTransitionEvidenceSet,
} from '../domain/phase-transition-policy.js';
import {
  createPhaseTopologyEvaluationRequest,
  type PhaseTopologyPort,
  type PhaseTopologyTransitionSnapshot,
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
    const trustedCandidate = Object.freeze({ ...candidate.snapshot() });
    const trustedFrom = trustedCandidate.from;
    const trustedTo = trustedCandidate.to;
    const topologicallyAllowed = this.topologyPort.allows(
      Object.freeze({ from: trustedFrom, to: trustedTo }),
    );
    const admission = this.admissionPolicy.evaluate(candidate, topologicallyAllowed, request);
    const policyAllowed = admission.allowed;
    const topology = this.topologyPort.evaluate(
      createPhaseTopologyEvaluationRequest(trustedCandidate, topologicallyAllowed, policyAllowed),
    );
    const candidateMatches =
      topology.candidate.from === trustedFrom && topology.candidate.to === trustedTo;
    const expectedTransitioned = topologicallyAllowed && policyAllowed;
    const expectedResultingState = expectedTransitioned ? trustedTo : trustedFrom;
    if (
      !candidateMatches ||
      topology.topologicallyAllowed !== topologicallyAllowed ||
      topology.policyAllowed !== policyAllowed ||
      topology.transitioned !== expectedTransitioned ||
      topology.resultingState !== expectedResultingState ||
      topology.emittedActionCount !== 0
    ) {
      throw new Error('phase topology provider violated the pure evaluation contract');
    }
    return Object.freeze({
      admission: freezeAdmissionSnapshot(admission.snapshot()),
      topology: Object.freeze({
        candidate: Object.freeze({ from: topology.candidate.from, to: topology.candidate.to }),
        topologicallyAllowed: topology.topologicallyAllowed,
        policyAllowed: topology.policyAllowed,
        transitioned: topology.transitioned,
        resultingState: topology.resultingState,
        emittedActionCount: topology.emittedActionCount,
      }),
    });
  }
}

const freezeAdmissionSnapshot = (
  snapshot: PhaseTransitionAdmissionSnapshot,
): PhaseTransitionAdmissionSnapshot =>
  Object.freeze({
    candidate: Object.freeze({ from: snapshot.candidate.from, to: snapshot.candidate.to }),
    allowed: snapshot.allowed,
    failures: Object.freeze([...snapshot.failures]),
    gateDecisions: Object.freeze(
      snapshot.gateDecisions.map(decision => Object.freeze({ ...decision })),
    ),
  });
