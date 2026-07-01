import type {
  HandoffEvidenceGateInput,
  HandoffEvidenceGateReport,
  HandoffEvidenceTraceInput,
} from '../../../domain/handoff/index.js';

export type { HandoffEvidenceGateReport, HandoffEvidenceTraceInput };

export type EvaluateHandoffEvidenceGateInput = HandoffEvidenceGateInput;

export interface EvaluateHandoffEvidenceGate {
  conduct(input: EvaluateHandoffEvidenceGateInput): HandoffEvidenceGateReport;
}
