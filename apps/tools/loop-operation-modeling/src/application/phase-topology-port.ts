import type { PhaseState, PhaseTransitionSnapshot } from '../domain/phase-topology.js';

export interface PhaseTopologyEvaluationRequest {
  readonly candidate: PhaseTransitionSnapshot;
  readonly topologicallyAllowed: boolean;
  readonly policyAllowed: boolean;
}

export const createPhaseTopologyEvaluationRequest = (
  candidate: PhaseTransitionSnapshot,
  topologicallyAllowed: boolean,
  policyAllowed: boolean,
): PhaseTopologyEvaluationRequest =>
  Object.freeze({
    candidate: Object.freeze({ from: candidate.from, to: candidate.to }),
    topologicallyAllowed,
    policyAllowed,
  });

export interface PhaseTopologyTransitionSnapshot {
  readonly candidate: PhaseTransitionSnapshot;
  readonly topologicallyAllowed: boolean;
  readonly policyAllowed: boolean;
  readonly transitioned: boolean;
  readonly resultingState: PhaseState;
  readonly emittedActionCount: number;
}

export interface PhaseTopologyPort {
  initialState(): PhaseState;
  allows(candidate: PhaseTransitionSnapshot): boolean;
  evaluate(request: PhaseTopologyEvaluationRequest): PhaseTopologyTransitionSnapshot;
}
