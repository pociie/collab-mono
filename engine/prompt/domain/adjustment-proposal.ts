import type { AdjustmentInteraction } from '../../ast/index.js';

export type AdjustmentProposal = {
  schemaVersion: 1;
  category: 'Spec' | 'Design' | 'Code' | 'QA' | 'Doc' | 'Report' | string;
  type: string;
  title: string;
  question: string;
  rationale?: string;
  blocking: boolean;
  interaction: AdjustmentInteraction;
};
