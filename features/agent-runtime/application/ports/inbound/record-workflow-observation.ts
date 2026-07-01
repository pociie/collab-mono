import type { WorkflowObservation } from '../../../domain/quality/index.js';

export interface RecordWorkflowObservation {
  conduct(input: {
    declarationId: string;
    observation: WorkflowObservation;
  }): void;
}
