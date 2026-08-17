import { describe, expect, it } from 'vitest';

import { createPhaseTopologyEvaluationRequest } from '../../../application/phase-topology-port.js';
import { phaseProtocolTopology, phaseStates } from '../../../domain/phase-topology.js';
import { XStatePhaseTopologyAdapter } from './xstate-phase-topology-adapter.js';

const evaluationRequest = (
  from: (typeof phaseStates)[number],
  to: (typeof phaseStates)[number],
  allowed: boolean,
) =>
  createPhaseTopologyEvaluationRequest(
    { from, to },
    phaseProtocolTopology.allows({ from, to }),
    allowed,
  );

describe('XState phase topology adapter', () => {
  it('has the protocol initial state and emits no action', () => {
    expect(new XStatePhaseTopologyAdapter().initialState()).toBe('planned');
  });

  it('represents every protocol state and transition exactly once', () => {
    const snapshot = new XStatePhaseTopologyAdapter().topologySnapshot();
    expect(snapshot.states).toEqual(phaseStates);
    expect(snapshot.transitions).toHaveLength(18);
    expect(new Set(snapshot.transitions.map(item => `${item.from}->${item.to}`))).toHaveLength(18);
  });

  it('purely transitions every allowed edge when the domain admission allows it', () => {
    const adapter = new XStatePhaseTopologyAdapter();
    for (const candidate of phaseProtocolTopology.snapshot().transitions) {
      expect(adapter.evaluate(evaluationRequest(candidate.from, candidate.to, true))).toMatchObject(
        {
          topologicallyAllowed: true,
          policyAllowed: true,
          transitioned: true,
          resultingState: candidate.to,
          emittedActionCount: 0,
        },
      );
    }
  });

  it('lets a domain-policy denial guard a topologically legal edge', () => {
    expect(
      new XStatePhaseTopologyAdapter().evaluate(evaluationRequest('planned', 'ready', false)),
    ).toMatchObject({
      topologicallyAllowed: true,
      policyAllowed: false,
      transitioned: false,
      resultingState: 'planned',
      emittedActionCount: 0,
    });
  });

  it('fails closed for every disallowed state pair', () => {
    const adapter = new XStatePhaseTopologyAdapter();
    for (const from of phaseStates) {
      for (const to of phaseStates) {
        if (phaseProtocolTopology.allows({ from, to })) continue;
        expect(adapter.evaluate(evaluationRequest(from, to, false))).toMatchObject({
          topologicallyAllowed: false,
          transitioned: false,
          resultingState: from,
          emittedActionCount: 0,
        });
      }
    }
  });

  it('reaches every protocol state through paths generated from the domain topology', () => {
    const reachable = new Set<(typeof phaseStates)[number]>(['planned']);
    let expanded = true;
    while (expanded) {
      expanded = false;
      for (const from of [...reachable]) {
        for (const to of phaseProtocolTopology.outgoing(from)) {
          if (!reachable.has(to)) {
            reachable.add(to);
            expanded = true;
          }
        }
      }
    }
    expect([...reachable].sort()).toEqual([...phaseStates].sort());
  });
});
