import type { WorkflowObservation } from '../../../domain/index.js';

export interface RecordWorkflowObservation {
  conduct(input: {
    declarationId: string;
    observation: WorkflowObservation;
  }): void;
}
