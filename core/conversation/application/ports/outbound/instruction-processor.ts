import type {
  SingleExecution, PlanExecution, Memory,
  WorkflowDefinition, ExecutionEvent,
} from '../../../domain/index.js';

export interface InstructionProcessor {
  conductSingle(
    execution: SingleExecution,
    memory: Memory,
    handle: (event: ExecutionEvent) => void,
  ): void;
  conductPlan(
    execution: PlanExecution,
    recipe: WorkflowDefinition | undefined,
    memory: Memory,
    handle: (event: ExecutionEvent) => void,
  ): void;
  halt(executionId: string): void;
}
