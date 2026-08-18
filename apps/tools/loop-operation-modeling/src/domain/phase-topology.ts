export const phaseStates = [
  'planned',
  'ready',
  'executing',
  'candidate',
  'validating',
  'accepted',
  'integrated',
  'blocked_external',
  'replan_required',
  'completed',
  'superseded',
] as const;

export type PhaseState = (typeof phaseStates)[number];

export interface PhaseTransitionSnapshot {
  readonly from: PhaseState;
  readonly to: PhaseState;
}

const phaseProtocolTransitionValues = [
  { from: 'planned', to: 'ready' },
  { from: 'ready', to: 'executing' },
  { from: 'executing', to: 'candidate' },
  { from: 'executing', to: 'blocked_external' },
  { from: 'executing', to: 'replan_required' },
  { from: 'candidate', to: 'validating' },
  { from: 'validating', to: 'accepted' },
  { from: 'validating', to: 'executing' },
  { from: 'validating', to: 'blocked_external' },
  { from: 'validating', to: 'replan_required' },
  { from: 'accepted', to: 'integrated' },
  { from: 'accepted', to: 'completed' },
  { from: 'accepted', to: 'replan_required' },
  { from: 'integrated', to: 'completed' },
  { from: 'blocked_external', to: 'ready' },
  { from: 'blocked_external', to: 'executing' },
  { from: 'blocked_external', to: 'replan_required' },
  { from: 'replan_required', to: 'superseded' },
] satisfies readonly PhaseTransitionSnapshot[];

export const phaseProtocolTransitions: readonly PhaseTransitionSnapshot[] = Object.freeze(
  phaseProtocolTransitionValues.map(transition => Object.freeze(transition)),
);

export class PhaseTransitionCandidate {
  readonly from: PhaseState;
  readonly to: PhaseState;

  constructor(from: PhaseState, to: PhaseState) {
    if (!phaseStates.includes(from) || !phaseStates.includes(to)) {
      throw new Error(`unknown phase transition state: ${from} -> ${to}`);
    }
    this.from = from;
    this.to = to;
    Object.freeze(this);
  }

  snapshot(): PhaseTransitionSnapshot {
    return { from: this.from, to: this.to };
  }
}

export class PhaseTopology {
  readonly #states: readonly PhaseState[];
  readonly #transitions: readonly PhaseTransitionSnapshot[];
  readonly #edgeKeys: ReadonlySet<string>;

  constructor(states: readonly PhaseState[], transitions: readonly PhaseTransitionSnapshot[]) {
    if (states.length === 0 || new Set(states).size !== states.length) {
      throw new Error('phase topology states must be non-empty and unique');
    }
    const knownStates = new Set(states);
    const edgeKeys = new Set<string>();
    for (const transition of transitions) {
      if (!knownStates.has(transition.from) || !knownStates.has(transition.to)) {
        throw new Error(`phase topology transition contains unknown state: ${transition.from} -> ${transition.to}`);
      }
      const key = PhaseTopology.edgeKey(transition);
      if (edgeKeys.has(key)) throw new Error(`duplicate phase topology transition: ${key}`);
      edgeKeys.add(key);
    }
    this.#states = Object.freeze([...states]);
    this.#transitions = Object.freeze(
      transitions.map(transition => Object.freeze({ ...transition })),
    );
    this.#edgeKeys = edgeKeys;
    Object.freeze(this);
  }

  allows(candidate: PhaseTransitionSnapshot): boolean {
    return this.#edgeKeys.has(PhaseTopology.edgeKey(candidate));
  }

  outgoing(from: PhaseState): readonly PhaseState[] {
    return Object.freeze(
      this.#transitions.filter(transition => transition.from === from).map(item => item.to),
    );
  }

  snapshot(): { readonly states: readonly PhaseState[]; readonly transitions: readonly PhaseTransitionSnapshot[] } {
    return structuredClone({ states: this.#states, transitions: this.#transitions });
  }

  private static edgeKey(candidate: PhaseTransitionSnapshot): string {
    return `${candidate.from}->${candidate.to}`;
  }
}

export const phaseProtocolTopology = new PhaseTopology(phaseStates, phaseProtocolTransitions);
