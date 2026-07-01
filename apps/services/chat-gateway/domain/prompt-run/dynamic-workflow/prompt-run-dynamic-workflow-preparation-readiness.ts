import type {
  PromptRunDynamicWorkflowHandoffPackage,
  PromptRunDynamicWorkflowPreparation,
  PromptRunDynamicWorkflowPreparationAttempt,
} from './prompt-run-dynamic-workflow-companion-types.js';

export type PromptRunDynamicWorkflowPreparationStep<
  THandoffPackage extends PromptRunDynamicWorkflowHandoffPackage = PromptRunDynamicWorkflowHandoffPackage,
> =
  | {
      readonly kind: 'prepared';
      readonly preparation: PromptRunDynamicWorkflowPreparation<THandoffPackage>;
    }
  | {
      readonly kind: 'skipped';
      readonly status: PromptRunDynamicWorkflowPreparationAttempt<THandoffPackage>['status'];
    };

export class PromptRunDynamicWorkflowPreparationReadiness<
  THandoffPackage extends PromptRunDynamicWorkflowHandoffPackage = PromptRunDynamicWorkflowHandoffPackage,
> {
  private constructor(
    private readonly attempt: PromptRunDynamicWorkflowPreparationAttempt<THandoffPackage>,
  ) {}

  static from<THandoffPackage extends PromptRunDynamicWorkflowHandoffPackage>(
    preparation: PromptRunDynamicWorkflowPreparationAttempt<THandoffPackage>,
  ): PromptRunDynamicWorkflowPreparationReadiness<THandoffPackage> {
    return new PromptRunDynamicWorkflowPreparationReadiness(preparation);
  }

  preparationStep(): PromptRunDynamicWorkflowPreparationStep<THandoffPackage> {
    if (this.attempt.status !== 'prepared') {
      return {
        kind: 'skipped',
        status: this.attempt.status,
      };
    }
    return {
      kind: 'prepared',
      preparation: {
        id: this.attempt.id,
        workflowPlanId: this.attempt.workflowPlanId,
        materializedWorkflowId: this.attempt.materializedWorkflowId,
        companionRunPlans: this.attempt.companionRunPlans,
      },
    };
  }

  preparedWorkflow(): PromptRunDynamicWorkflowPreparation<THandoffPackage> | undefined {
    const step = this.preparationStep();
    return step.kind === 'prepared' ? step.preparation : undefined;
  }
}
