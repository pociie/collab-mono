import { describe, expect, it } from 'vitest';

import {
  PhaseTopology,
  phaseProtocolTopology,
  type PhaseState,
  type PhaseTransitionSnapshot,
} from './phase-topology.js';

describe('phase topology domain', () => {
  it('rejects duplicate states, duplicate edges, and unknown transition states', () => {
    expect(() => new PhaseTopology(['planned', 'planned'], [])).toThrow(/states.*unique/u);
    expect(
      () =>
        new PhaseTopology(['planned', 'ready'], [
          { from: 'planned', to: 'ready' },
          { from: 'planned', to: 'ready' },
        ]),
    ).toThrow(/duplicate phase topology transition/u);
    expect(
      () =>
        new PhaseTopology(['planned'], [
          { from: 'planned', to: 'ready' },
        ]),
    ).toThrow(/unknown state/u);
  });

  it('isolates source and returned collections', () => {
    const states: PhaseState[] = ['planned', 'ready'];
    const transitions: PhaseTransitionSnapshot[] = [{ from: 'planned', to: 'ready' }];
    const topology = new PhaseTopology(states, transitions);
    states.push('executing');
    (transitions[0] as unknown as { to: PhaseState }).to = 'completed';
    const snapshot = topology.snapshot();
    (snapshot.states as PhaseState[]).push('completed');
    expect(topology.snapshot()).toEqual({
      states: ['planned', 'ready'],
      transitions: [{ from: 'planned', to: 'ready' }],
    });
  });

  it('returns defensive outgoing-state collections', () => {
    const outgoing = phaseProtocolTopology.outgoing('executing');
    expect(outgoing).toEqual(['candidate', 'blocked_external', 'replan_required']);
    expect(Object.isFrozen(outgoing)).toBe(true);
  });
});
