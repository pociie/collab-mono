import type {
  SingleExecution,
  PlanExecution,
  ExecutionEvent,
} from '../../../domain/execution/index.js';
import type {
  Memory,
} from '../../../domain/memory/index.js';
import type {
  WorkflowDefinition,
} from '../../../domain/workflow/index.js';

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
