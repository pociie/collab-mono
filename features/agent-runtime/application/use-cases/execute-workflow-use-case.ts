import type { ExecuteWorkflow, ExecuteWorkflowInput } from '../ports/inbound/execute-workflow.js';
import type {
  WorkflowExecutionContext,
  WorkflowExecutionEngine,
} from '../ports/outbound/workflow-execution-engine.js';

export class WorkflowExecutionRequestMaterial {
  private constructor(private readonly input: ExecuteWorkflowInput) {}

  static from(input: ExecuteWorkflowInput): WorkflowExecutionRequestMaterial {
    return new WorkflowExecutionRequestMaterial(input);
  }

  entryInput(): string {
    return this.input.entryInput;
  }

  executionContext(): WorkflowExecutionContext {
    return {
      missionId: this.input.missionId,
      workAreaIds: this.input.workAreaIds,
      contextItems: this.input.contextItems,
      declarationId: this.input.declarationId,
    };
  }
}

export interface WorkflowExecutionRequestMaterialAssembly {
  assemble(input: ExecuteWorkflowInput): WorkflowExecutionRequestMaterial;
}

export class DefaultWorkflowExecutionRequestMaterialAssembler
implements WorkflowExecutionRequestMaterialAssembly {
  assemble(input: ExecuteWorkflowInput): WorkflowExecutionRequestMaterial {
    return WorkflowExecutionRequestMaterial.from(input);
  }
}

export class WorkflowExecutionRunner {
  constructor(
    private readonly engine: WorkflowExecutionEngine,
    private readonly requestMaterialAssembler: WorkflowExecutionRequestMaterialAssembly =
      new DefaultWorkflowExecutionRequestMaterialAssembler(),
  ) {}

  stream(input: ExecuteWorkflowInput) {
    const material = this.requestMaterialAssembler.assemble(input);

    return this.engine.stream(material.entryInput(), material.executionContext());
  }

  run(input: ExecuteWorkflowInput) {
    const material = this.requestMaterialAssembler.assemble(input);

    return this.engine.run(material.entryInput(), material.executionContext());
  }
}

// ExecuteWorkflow use-case
// WorkflowExecutionEngine 포트를 통해 프레임워크(OpenAI / Strands)에 위임한다
// 관찰(WorkflowObservation) 수집은 엔진 팩토리의 onObservation 콜백이 담당하며
// composition root(engine.ts)에서 recordWorkflowObservation use-case와 연결된다
export const createExecuteWorkflowUseCase = (
  engine: WorkflowExecutionEngine,
  dependencies: {
    readonly requestMaterialAssembler?: WorkflowExecutionRequestMaterialAssembly;
  } = {},
): ExecuteWorkflow => {
  const runner = new WorkflowExecutionRunner(
    engine,
    dependencies.requestMaterialAssembler,
  );

  return {
    stream(input: ExecuteWorkflowInput) {
      return runner.stream(input);
    },

    run(input: ExecuteWorkflowInput) {
      return runner.run(input);
    },
  };
};
