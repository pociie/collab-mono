import type { HarnessMetricId } from '../preset/harness-metric-config.js';
import type { QualityGate } from './quality-gate.js';
import type { QualitySignal } from './quality-signal.js';

export type ImprovementTarget =
  | {
      kind: 'workflow_spec';
      declarationId: string;
      field: 'trigger' | 'context' | 'autoRoute';
      current: string;
      suggested: string;
      rationale: string;
    }
  | {
      kind: 'execution_policy';
      declarationId: string;
      field: 'maxCoordination' | 'maxSessionWait';
      current: string;
      suggested: string;
      rationale: string;
    }
  | {
      kind: 'agent_instruction';
      agentId: string;
      appendix: string;
      rationale: string;
    }
  | {
      kind: 'quality_gate';
      agentId: string;
      gate: QualityGate;
      rationale: string;
    };

export type ImprovementProposal = {
  id: string;
  signalIds: HarnessMetricId[];
  target: ImprovementTarget;
  confidence: number;
  status: 'pending' | 'accepted' | 'rejected';
};

export class ImprovementAlreadySettledError extends Error {
  constructor() { super('ImprovementAlreadySettledError'); }
}

export const improvementProposed = (
  id: string,
  signals: QualitySignal[],
  target: ImprovementTarget,
  confidence: number,
): ImprovementProposal => ({
  id,
  signalIds: signals.map(s => s.metricId),
  target,
  confidence,
  status: 'pending',
});

export const improvementAccepted = (proposal: ImprovementProposal): ImprovementProposal => {
  if (proposal.status !== 'pending') throw new ImprovementAlreadySettledError();
  return { ...proposal, status: 'accepted' };
};

export const improvementRejected = (proposal: ImprovementProposal): ImprovementProposal => {
  if (proposal.status !== 'pending') throw new ImprovementAlreadySettledError();
  return { ...proposal, status: 'rejected' };
};
