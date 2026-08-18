import { createMachine, initialTransition, transition } from 'xstate';

import type {
  PhaseTopologyPort,
  PhaseTopologyEvaluationRequest,
  PhaseTopologyTransitionSnapshot,
} from '../../../application/phase-topology-port.js';
import {
  PhaseTopology,
  phaseProtocolTopology,
  phaseStates,
  type PhaseState,
  type PhaseTransitionSnapshot,
} from '../../../domain/phase-topology.js';
type PhaseTopologyEventType = `TO_${PhaseState}`;

interface PhaseTopologyEvent {
  readonly type: PhaseTopologyEventType;
  readonly request: PhaseTopologyEvaluationRequest;
}

type PhaseStateConfiguration = {
  readonly on: Partial<
    Record<
      PhaseTopologyEventType,
      {
        readonly target: PhaseState;
        readonly guard: (input: { readonly event: PhaseTopologyEvent }) => boolean;
      }
    >
  >;
};

const buildStateConfiguration = (
  topology: PhaseTopology,
): Record<PhaseState, PhaseStateConfiguration> =>
  Object.fromEntries(
    phaseStates.map(from => [
      from,
      {
        on: Object.fromEntries(
          topology.outgoing(from).map(to => [
            `TO_${to}`,
            {
              target: to,
              guard: ({ event }: { readonly event: PhaseTopologyEvent }) =>
                event.request.topologicallyAllowed &&
                event.request.policyAllowed &&
                event.request.candidate.from === from &&
                event.request.candidate.to === to,
            },
          ]),
        ),
      },
    ]),
  ) as Record<PhaseState, PhaseStateConfiguration>;

export class XStatePhaseTopologyAdapter implements PhaseTopologyPort {
  readonly #topology: PhaseTopology;
  readonly #machine;

  constructor(topology: PhaseTopology = phaseProtocolTopology) {
    this.#topology = topology;
    this.#machine = createMachine({
      types: {} as {
        context: Record<string, never>;
        events: PhaseTopologyEvent;
      },
      id: 'report-only-phase-topology',
      context: {},
      initial: 'planned',
      states: buildStateConfiguration(topology),
    });
  }

  initialState(): PhaseState {
    const [snapshot, actions] = initialTransition(this.#machine);
    if (actions.length !== 0) throw new Error('phase topology initial transition emitted actions');
    return snapshot.value as PhaseState;
  }

  allows(candidate: PhaseTransitionSnapshot): boolean {
    return this.#topology.allows(candidate);
  }

  evaluate(request: PhaseTopologyEvaluationRequest): PhaseTopologyTransitionSnapshot {
    const candidate = request.candidate;
    const current = this.#machine.resolveState({ value: candidate.from, context: {} });
    const [next, actions] = transition(this.#machine, current, {
      type: `TO_${candidate.to}`,
      request,
    });
    const topologicallyAllowed = this.#topology.allows(candidate);
    const resultingState = next.value as PhaseState;
    return Object.freeze({
      candidate: Object.freeze({ ...candidate }),
      topologicallyAllowed,
      policyAllowed: request.policyAllowed,
      transitioned: resultingState === candidate.to && candidate.from !== candidate.to,
      resultingState,
      emittedActionCount: actions.length,
    });
  }

  topologySnapshot() {
    return this.#topology.snapshot();
  }
}
