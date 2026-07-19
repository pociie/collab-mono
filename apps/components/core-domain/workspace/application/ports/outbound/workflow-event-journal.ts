import type { AdjustmentSettledPayload } from '../inbound/workflow-event-listener.js';

export interface WorkflowEventJournal {
  append(entry: AdjustmentSettledPayload): void;
  getAll(workflowId?: string): readonly AdjustmentSettledPayload[];
  flush(workflowId?: string): AdjustmentSettledPayload[];
}
