export type WorkspaceEditPlanningPreparationCandidate<
  TSuccess = unknown,
  TInterruption = unknown,
> =
  | ({
      readonly ok: true;
    } & TSuccess)
  | ({
      readonly ok: false;
      readonly reason: 'pre_execution_interruption';
    } & TInterruption);

export type WorkspaceEditPlanningPreparationStep<
  TPreparation extends WorkspaceEditPlanningPreparationCandidate,
> =
  | {
      readonly kind: 'review_ready';
      readonly preparation: Extract<TPreparation, { readonly ok: true }>;
    }
  | {
      readonly kind: 'interrupted';
      readonly preparation: Extract<TPreparation, { readonly ok: false }>;
    };

export class WorkspaceEditPlanningPreparationReadiness<
  TPreparation extends WorkspaceEditPlanningPreparationCandidate,
> {
  private constructor(private readonly preparation: TPreparation) {}

  static from<TPreparation extends WorkspaceEditPlanningPreparationCandidate>(
    preparation: TPreparation,
  ): WorkspaceEditPlanningPreparationReadiness<TPreparation> {
    return new WorkspaceEditPlanningPreparationReadiness(preparation);
  }

  reviewPreparation(): Extract<TPreparation, { readonly ok: true }> | undefined {
    const step = this.step();
    return step.kind === 'review_ready' ? step.preparation : undefined;
  }

  step(): WorkspaceEditPlanningPreparationStep<TPreparation> {
    if (!this.preparation.ok) {
      return {
        kind: 'interrupted',
        preparation: this.preparation as Extract<TPreparation, { readonly ok: false }>,
      };
    }

    return {
      kind: 'review_ready',
      preparation: this.preparation as Extract<TPreparation, { readonly ok: true }>,
    };
  }
}
