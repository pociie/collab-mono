import type { WorkflowExecutionEvent, WorkflowRunResult } from '../outbound/workflow-execution-engine.js';

export type ExecuteWorkflowInput = {
  entryInput: string;
  missionId: string;
  workAreaIds: string[];
  declarationId?: string;
  contextItems?: Array<{ missionId: string; name: string; detail: string; use: string; prior: boolean }>;
};

export type ExecuteWorkflowOutcome = WorkflowRunResult;

export interface ExecuteWorkflow {
  stream(input: ExecuteWorkflowInput): AsyncIterable<WorkflowExecutionEvent>;
  run(input: ExecuteWorkflowInput): Promise<ExecuteWorkflowOutcome>;
}
