import type { ExecuteWorkflow, ExecuteWorkflowInput } from '../ports/inbound/execute-workflow.js';
import type { WorkflowExecutionEngine } from '../ports/outbound/workflow-execution-engine.js';

// ExecuteWorkflow use-case
// WorkflowExecutionEngine 포트를 통해 프레임워크(OpenAI / Strands)에 위임한다
// 관찰(WorkflowObservation) 수집은 엔진 팩토리의 onObservation 콜백이 담당하며
// composition root(engine.ts)에서 recordWorkflowObservation use-case와 연결된다
export const createExecuteWorkflowUseCase = (
  engine: WorkflowExecutionEngine,
): ExecuteWorkflow => ({
  stream({ entryInput, missionId, workAreaIds, declarationId, contextItems }: ExecuteWorkflowInput) {
    return engine.stream(entryInput, {
      missionId,
      workAreaIds,
      contextItems,
      declarationId,
    });
  },

  run({ entryInput, missionId, workAreaIds, declarationId, contextItems }: ExecuteWorkflowInput) {
    return engine.run(entryInput, {
      missionId,
      workAreaIds,
      contextItems,
      declarationId,
    });
  },
});
