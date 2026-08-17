import type { PhaseState, PhaseTransitionSnapshot } from '../domain/phase-topology.js';
import type { PhaseTransitionAdmissionSnapshot } from '../domain/phase-transition-policy.js';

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
  evaluate(admission: PhaseTransitionAdmissionSnapshot): PhaseTopologyTransitionSnapshot;
}
