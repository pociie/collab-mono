import type { Execution, ExecutionStatus, AgentKind } from './execution.js';

export type StepCoordination = {
  adjustmentId: string;
  requestedAt: Date;
  resolvedAt?: Date;
};

export type ExecutionStep = {
  id: string;
  label: string;
  agent: AgentKind;
  complexity: 1 | 2 | 3 | 4;
  status: ExecutionStatus;
  requiredApproval: boolean;
  dependsOn: string[];
  coordination?: StepCoordination;
};

export type PlanExecution = {
  kind: 'plan';
  id: string;
  channelId: string;
  exchangeId: string;
  title: string;
  description: string;
  status: ExecutionStatus;
  steps: ExecutionStep[];
  progress: { concluded: number; total: number };
  approvedBy?: string;
  workflowRef?: string;
  riskNote?: string;
  conductedAt: Date;
};

export type PlanDraft = {
  title: string;
  description: string;
  steps: ExecutionStep[];
  riskNote?: string;
};

const cloneStep = (step: ExecutionStep): ExecutionStep => ({
  ...step,
  dependsOn: [...step.dependsOn],
  ...(step.coordination
    ? {
        coordination: {
          adjustmentId: step.coordination.adjustmentId,
          requestedAt: new Date(step.coordination.requestedAt),
          resolvedAt: step.coordination.resolvedAt
            ? new Date(step.coordination.resolvedAt)
            : undefined,
        },
      }
    : {}),
});

const clonePlan = (execution: PlanExecution): PlanExecution => ({
  ...execution,
  steps: execution.steps.map(cloneStep),
  progress: { ...execution.progress },
  conductedAt: new Date(execution.conductedAt),
});

const startedPlan = (
  id: string,
  channelId: string,
  exchangeId: string,
  options?: { workflowRef?: string },
): PlanExecution => ({
  kind: 'plan',
  id,
  channelId,
  exchangeId,
  title: '',
  description: '',
  status: 'pending',
  steps: [],
  progress: { concluded: 0, total: 0 },
  workflowRef: options?.workflowRef,
  conductedAt: new Date(),
});

export type ExecutionPlanReadinessSnapshot = {
  readonly executionId: string;
  readonly status: ExecutionStatus;
  readonly progress: { readonly concluded: number; readonly total: number };
  readonly pendingAdjustments: readonly ExecutionStep[];
  readonly readySteps: readonly ExecutionStep[];
  readonly awaitingStep?: ExecutionStep;
};

export class ExecutionPlanReadiness {
  private constructor(private readonly snapshot: ExecutionPlanReadinessSnapshot) {}

  static from(execution: PlanExecution): ExecutionPlanReadiness {
    const concludedStepIds = new Set(
      execution.steps
        .filter(step => step.status === 'concluded')
        .map(step => step.id),
    );
    const pendingAdjustments = execution.steps
      .filter(step => step.status === 'awaiting-approval')
      .map(cloneStep);
    const readySteps = execution.steps
      .filter(step => Step.fromSnapshot(step).isReadyAfter(concludedStepIds))
      .map(cloneStep);
    const awaitingStep = pendingAdjustments[0];

    return new ExecutionPlanReadiness({
      executionId: execution.id,
      status: execution.status,
      progress: {
        concluded: concludedStepIds.size,
        total: execution.steps.length,
      },
      pendingAdjustments,
      readySteps,
      awaitingStep: awaitingStep ? cloneStep(awaitingStep) : undefined,
    });
  }

  progress(): { concluded: number; total: number } {
    return { ...this.snapshot.progress };
  }

  pendingAdjustments(): ExecutionStep[] {
    return this.snapshot.pendingAdjustments.map(cloneStep);
  }

  readySteps(): ExecutionStep[] {
    return this.snapshot.readySteps.map(cloneStep);
  }

  awaitingStep(): ExecutionStep | undefined {
    return this.snapshot.awaitingStep ? cloneStep(this.snapshot.awaitingStep) : undefined;
  }

  toSnapshot(): ExecutionPlanReadinessSnapshot {
    return {
      executionId: this.snapshot.executionId,
      status: this.snapshot.status,
      progress: this.progress(),
      pendingAdjustments: this.pendingAdjustments(),
      readySteps: this.readySteps(),
      awaitingStep: this.awaitingStep(),
    };
  }
}

export class Step {
  private constructor(private readonly snapshot: ExecutionStep) {}

  static fromSnapshot(step: ExecutionStep): Step {
    return new Step(cloneStep(step));
  }

  get id(): string {
    return this.snapshot.id;
  }

  isAwaitingCoordination(): boolean {
    return this.snapshot.status === 'awaiting-approval';
  }

  isAwaitingAdjustment(adjustmentId: string): boolean {
    return this.isAwaitingCoordination() &&
      this.snapshot.coordination?.adjustmentId === adjustmentId;
  }

  requestCoordination(adjustmentId: string, requestedAt = new Date()): Step {
    return new Step({
      ...this.snapshot,
      status: 'awaiting-approval',
      coordination: {
        adjustmentId,
        requestedAt,
      },
    });
  }

  resolveCoordination(adjustmentId: string, resolvedAt = new Date()): Step {
    if (!this.isAwaitingAdjustment(adjustmentId)) return this;
    return new Step({
      ...this.snapshot,
      status: 'conducting',
      coordination: this.snapshot.coordination
        ? {
            ...this.snapshot.coordination,
            resolvedAt,
          }
        : undefined,
    });
  }

  continueAfterCoordination(): Step {
    if (!this.isAwaitingCoordination()) return this;
    return new Step({
      ...this.snapshot,
      status: 'conducting',
    });
  }

  conclude(): Step {
    return new Step({
      ...this.snapshot,
      status: 'concluded',
    });
  }

  isReadyAfter(concludedStepIds: ReadonlySet<string>): boolean {
    return this.snapshot.status === 'pending' &&
      this.snapshot.dependsOn.every(dep => concludedStepIds.has(dep));
  }

  toSnapshot(): ExecutionStep {
    return cloneStep(this.snapshot);
  }
}

export class Plan {
  private constructor(private readonly snapshot: PlanExecution) {}

  static start(
    id: string,
    channelId: string,
    exchangeId: string,
    options?: { workflowRef?: string },
  ): Plan {
    return new Plan(startedPlan(id, channelId, exchangeId, options));
  }

  static fromSnapshot(execution: PlanExecution): Plan {
    return new Plan(clonePlan(execution));
  }

  static requireSnapshot(
    execution: Execution | undefined,
    executionId: string,
  ): PlanExecution {
    if (!execution || execution.kind !== 'plan') {
      throw new Error(`PlanExecution not found: ${executionId}`);
    }
    return clonePlan(execution);
  }

  propose(draft: PlanDraft): Plan {
    if (this.snapshot.status !== 'pending') return this;
    return new Plan({
      ...this.snapshot,
      title: draft.title,
      description: draft.description,
      steps: draft.steps.map(cloneStep),
      riskNote: draft.riskNote,
      status: 'awaiting-approval',
      progress: { concluded: 0, total: draft.steps.length },
    });
  }

  confirm(approverId: string): Plan {
    if (this.snapshot.status !== 'awaiting-approval') return this;
    return new Plan({
      ...this.snapshot,
      status: 'conducting',
      approvedBy: approverId,
    });
  }

  requestCoordination(stepId: string): Plan {
    return this.updateStepStatus(stepId, 'awaiting-approval');
  }

  requestStepCoordination(stepId: string, adjustmentId: string, requestedAt = new Date()): Plan {
    return new Plan({
      ...this.snapshot,
      steps: this.snapshot.steps.map(step =>
        step.id === stepId
          ? Step.fromSnapshot(step).requestCoordination(adjustmentId, requestedAt).toSnapshot()
          : cloneStep(step),
      ),
    });
  }

  resolveCoordination(stepId: string): Plan {
    return this.updateStepStatus(stepId, 'conducting');
  }

  resolveStepCoordination(adjustmentId: string, resolvedAt = new Date()): Plan {
    return new Plan({
      ...this.snapshot,
      steps: this.snapshot.steps.map(step =>
        Step.fromSnapshot(step).resolveCoordination(adjustmentId, resolvedAt).toSnapshot(),
      ),
    });
  }

  concludeStep(stepId: string): Plan {
    const steps = this.snapshot.steps.map(step =>
      step.id === stepId
        ? Step.fromSnapshot(step).conclude().toSnapshot()
        : cloneStep(step),
    );
    const concluded = steps.filter(step => step.status === 'concluded').length;
    const allDone = concluded === steps.length;
    return new Plan({
      ...this.snapshot,
      steps,
      progress: { concluded, total: steps.length },
      status: allDone ? 'concluded' : this.snapshot.status,
    });
  }

  readiness(): ExecutionPlanReadiness {
    return ExecutionPlanReadiness.from(this.snapshot);
  }

  progress(): { concluded: number; total: number } {
    return this.readiness().progress();
  }

  pendingAdjustments(): ExecutionStep[] {
    return this.readiness().pendingAdjustments();
  }

  readySteps(): ExecutionStep[] {
    return this.readiness().readySteps();
  }

  stepAwaitingCoordination(): ExecutionStep | undefined {
    return this.readiness().awaitingStep();
  }

  stepAwaitingAdjustment(adjustmentId: string): ExecutionStep | undefined {
    const step = this.snapshot.steps.find(candidate =>
      Step.fromSnapshot(candidate).isAwaitingAdjustment(adjustmentId)
    );
    return step ? cloneStep(step) : undefined;
  }

  toSnapshot(): PlanExecution {
    return clonePlan(this.snapshot);
  }

  private updateStepStatus(stepId: string, status: ExecutionStatus): Plan {
    return new Plan({
      ...this.snapshot,
      steps: this.snapshot.steps.map((step) => {
        const snapshot = cloneStep(step);
        return snapshot.id === stepId ? { ...snapshot, status } : snapshot;
      }),
    });
  }
}

export const createPlanExecution = (
  id: string,
  channelId: string,
  exchangeId: string,
  options?: { workflowRef?: string },
): PlanExecution => Plan.start(id, channelId, exchangeId, options).toSnapshot();

/** AI가 계획 초안을 제시함 — 불변식: pending 상태여야 함 */
export const planProposed = (
  execution: PlanExecution,
  draft: PlanDraft,
): PlanExecution => Plan.fromSnapshot(execution).propose(draft).toSnapshot();

export const planProposedFromExecution = (
  current: Execution | undefined,
  fallback: PlanExecution,
  draft: PlanDraft,
): PlanExecution => {
  const source = current?.kind === 'plan' ? current : fallback;
  return Plan.fromSnapshot(source).propose(draft).toSnapshot();
};

/** 사용자가 계획을 승인함 — 불변식: awaiting-approval 상태여야 함 */
export const planConfirmed = (
  execution: PlanExecution,
  approverId: string,
): PlanExecution => Plan.fromSnapshot(execution).confirm(approverId).toSnapshot();

/** 에이전트가 이 단계에서 조정을 요청함 */
export const coordinationRequested = (
  execution: PlanExecution,
  stepId: string,
): PlanExecution => Plan.fromSnapshot(execution).requestCoordination(stepId).toSnapshot();

/** 조정이 해결되어 단계가 재개됨 */
export const coordinationResolvedAt = (
  execution: PlanExecution,
  stepId: string,
): PlanExecution => Plan.fromSnapshot(execution).resolveCoordination(stepId).toSnapshot();

/** 단계가 완결됨 */
export const stepConcluded = (
  execution: PlanExecution,
  stepId: string,
): PlanExecution => Plan.fromSnapshot(execution).concludeStep(stepId).toSnapshot();

export const stepCoordinationRequestedFromExecution = (
  execution: Execution | undefined,
  stepId: string,
  adjustmentId: string,
): PlanExecution | undefined => execution?.kind === 'plan'
  ? Plan.fromSnapshot(execution).requestStepCoordination(stepId, adjustmentId).toSnapshot()
  : undefined;

export const stepConcludedFromExecution = (
  execution: Execution | undefined,
  stepId: string,
): PlanExecution | undefined => execution?.kind === 'plan'
  ? Plan.fromSnapshot(execution).concludeStep(stepId).toSnapshot()
  : undefined;

/** 현재 진행률 계산 */
export const progressOf = (
  execution: PlanExecution,
): { concluded: number; total: number } => Plan.fromSnapshot(execution).readiness().progress();

/** 현재 조정 대기 중인 단계 목록 */
export const pendingAdjustments = (execution: PlanExecution): ExecutionStep[] =>
  Plan.fromSnapshot(execution).readiness().pendingAdjustments();

/** dependsOn 조건이 충족되어 지금 시작할 수 있는 단계 목록 */
export const readySteps = (execution: PlanExecution): ExecutionStep[] =>
  Plan.fromSnapshot(execution).readiness().readySteps();
