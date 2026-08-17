import {
  PhaseTransitionCandidate,
  phaseStates,
  type PhaseState,
} from '../domain/phase-topology.js';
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
    const topology = snapshotTopologyProviderResult(
      this.topologyPort.evaluate(
        createPhaseTopologyEvaluationRequest(trustedCandidate, topologicallyAllowed, policyAllowed),
      ),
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
        candidate: trustedCandidate,
        topologicallyAllowed,
        policyAllowed,
        transitioned: expectedTransitioned,
        resultingState: expectedResultingState,
        emittedActionCount: 0,
      }),
    });
  }
}

const knownPhaseStates: ReadonlySet<string> = new Set(phaseStates);

const ownDataProperty = (value: object, key: PropertyKey): unknown => {
  const descriptor = Object.getOwnPropertyDescriptor(value, key);
  if (descriptor === undefined || !('value' in descriptor)) {
    throw new Error('phase topology provider returned an accessor or missing field');
  }
  return descriptor.value;
};

const snapshotTopologyProviderResult = (
  value: PhaseTopologyTransitionSnapshot,
): PhaseTopologyTransitionSnapshot => {
  if (typeof value !== 'object' || value === null) {
    throw new Error('phase topology provider returned an invalid result');
  }
  const candidateValue = ownDataProperty(value, 'candidate');
  if (typeof candidateValue !== 'object' || candidateValue === null) {
    throw new Error('phase topology provider returned an invalid candidate');
  }
  const from = ownDataProperty(candidateValue, 'from');
  const to = ownDataProperty(candidateValue, 'to');
  const topologicallyAllowed = ownDataProperty(value, 'topologicallyAllowed');
  const policyAllowed = ownDataProperty(value, 'policyAllowed');
  const transitioned = ownDataProperty(value, 'transitioned');
  const resultingState = ownDataProperty(value, 'resultingState');
  const emittedActionCount = ownDataProperty(value, 'emittedActionCount');
  if (
    typeof from !== 'string' ||
    !knownPhaseStates.has(from) ||
    typeof to !== 'string' ||
    !knownPhaseStates.has(to) ||
    typeof topologicallyAllowed !== 'boolean' ||
    typeof policyAllowed !== 'boolean' ||
    typeof transitioned !== 'boolean' ||
    typeof resultingState !== 'string' ||
    !knownPhaseStates.has(resultingState) ||
    typeof emittedActionCount !== 'number' ||
    !Number.isSafeInteger(emittedActionCount) ||
    emittedActionCount < 0
  ) {
    throw new Error('phase topology provider returned invalid field values');
  }
  return Object.freeze({
    candidate: Object.freeze({ from: from as PhaseState, to: to as PhaseState }),
    topologicallyAllowed,
    policyAllowed,
    transitioned,
    resultingState: resultingState as PhaseState,
    emittedActionCount,
  });
};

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
