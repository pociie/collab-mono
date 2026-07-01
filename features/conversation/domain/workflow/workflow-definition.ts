import type { AgentKind } from '../execution/execution.js';

export type WorkflowStep = {
  id: string;
  agentKind: AgentKind;
  instructions: string;
  tools: string[];
  requiredApproval: boolean;
  dependsOn: string[];
};

export type WorkflowDefinition = {
  id: string;
  title: string;
  description: string;
  steps: WorkflowStep[];
};

export type WorkflowReadinessSnapshot = {
  readonly workflowId: string;
  readonly entrySteps: readonly WorkflowStep[];
  readonly approvalGateStepIds: readonly string[];
  readonly readyStepIds: readonly string[];
};

export class WorkflowReadiness {
  private constructor(private readonly snapshot: WorkflowReadinessSnapshot) {}

  static from(input: {
    readonly definition: WorkflowDefinition;
    readonly concludedStepIds: readonly string[];
  }): WorkflowReadiness {
    return new WorkflowReadiness({
      workflowId: input.definition.id,
      entrySteps: input.definition.steps
        .filter(step => step.dependsOn.length === 0)
        .map(cloneStep),
      approvalGateStepIds: input.definition.steps
        .filter(step => step.requiredApproval)
        .map(step => step.id),
      readyStepIds: input.definition.steps
        .filter(step => step.dependsOn.every(dependency => input.concludedStepIds.includes(dependency)))
        .map(step => step.id),
    });
  }

  hasApprovalGates(): boolean {
    return this.snapshot.approvalGateStepIds.length > 0;
  }

  isStepReady(stepId: string): boolean {
    return this.snapshot.readyStepIds.includes(stepId);
  }

  entrySteps(): WorkflowStep[] {
    return this.snapshot.entrySteps.map(cloneStep);
  }

  toSnapshot(): WorkflowReadinessSnapshot {
    return {
      workflowId: this.snapshot.workflowId,
      entrySteps: this.entrySteps(),
      approvalGateStepIds: [...this.snapshot.approvalGateStepIds],
      readyStepIds: [...this.snapshot.readyStepIds],
    };
  }
}

export class Workflow {
  private constructor(private readonly definition: WorkflowDefinition) {}

  static from(definition: WorkflowDefinition): Workflow {
    return new Workflow({
      ...definition,
      steps: definition.steps.map(step => ({
        ...step,
        tools: [...step.tools],
        dependsOn: [...step.dependsOn],
      })),
    });
  }

  entrySteps(): WorkflowStep[] {
    return this.definition.steps
      .filter(step => step.dependsOn.length === 0)
      .map(cloneStep);
  }

  nextStepsAfter(concludedStepId: string): WorkflowStep[] {
    return this.definition.steps
      .filter(step => step.dependsOn.includes(concludedStepId))
      .map(cloneStep);
  }

  findStep(stepId: string): WorkflowStep | undefined {
    const step = this.definition.steps.find(candidate => candidate.id === stepId);
    return step ? cloneStep(step) : undefined;
  }

  readiness(concludedStepIds: readonly string[] = []): WorkflowReadiness {
    return WorkflowReadiness.from({
      definition: this.definition,
      concludedStepIds,
    });
  }

  hasApprovalGates(): boolean {
    return this.readiness().hasApprovalGates();
  }

  isStepReady(stepId: string, concludedStepIds: readonly string[]): boolean {
    return this.readiness(concludedStepIds).isStepReady(stepId);
  }

  toSnapshot(): WorkflowDefinition {
    return {
      ...this.definition,
      steps: this.definition.steps.map(cloneStep),
    };
  }
}

/** 의존하는 단계가 없어 처음 시작할 수 있는 단계 목록 */
export const entrySteps = (definition: WorkflowDefinition): WorkflowStep[] =>
  Workflow.from(definition).entrySteps();

/** 특정 단계 완결 후 새롭게 시작 가능해지는 단계 목록 */
export const nextStepsAfter = (
  definition: WorkflowDefinition,
  concludedStepId: string,
): WorkflowStep[] =>
  Workflow.from(definition).nextStepsAfter(concludedStepId);

/** ID로 단계 조회 */
export const findStep = (
  definition: WorkflowDefinition,
  stepId: string,
): WorkflowStep | undefined =>
  Workflow.from(definition).findStep(stepId);

/**
 * @deprecated Use `Workflow.from(definition).readiness()` for domain
 * collaboration. Kept for snapshot compatibility.
 */
export const hasApprovalGates = (definition: WorkflowDefinition): boolean =>
  Workflow.from(definition).hasApprovalGates();

/**
 * @deprecated Use `Workflow.from(definition).readiness(concludedStepIds)` for
 * domain collaboration. Kept for snapshot compatibility.
 */
export const isStepReady = (
  definition: WorkflowDefinition,
  stepId: string,
  concludedStepIds: string[],
): boolean => Workflow.from(definition).isStepReady(stepId, concludedStepIds);

function cloneStep(step: WorkflowStep): WorkflowStep {
  return {
    ...step,
    tools: [...step.tools],
    dependsOn: [...step.dependsOn],
  };
}
