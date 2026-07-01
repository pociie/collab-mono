export interface WorkspaceEditPlanningReviewPreparationContext<
  TPlan = unknown,
  TRouteExecutionAuthority = unknown,
> {
  readonly policyMode?: string;
  readonly plan: TPlan;
  readonly routeExecutionAuthority: TRouteExecutionAuthority;
}

export interface WorkspaceEditPlanningReviewPreparationPatch<
  TPlan = unknown,
  TRouteExecutionAuthority = unknown,
> {
  readonly output: {
    readonly kind: 'structured';
    readonly summary: string;
    readonly data: WorkspaceEditPlanningReviewPreparationContext<
      TPlan,
      TRouteExecutionAuthority
    >;
  };
}

export class WorkspaceEditPlanningReviewPreparation<
  TPlan = unknown,
  TRouteExecutionAuthority = unknown,
> {
  private constructor(
    private readonly context: WorkspaceEditPlanningReviewPreparationContext<
      TPlan,
      TRouteExecutionAuthority
    >,
  ) {}

  static from<TPlan, TRouteExecutionAuthority>(input: WorkspaceEditPlanningReviewPreparationContext<
    TPlan,
    TRouteExecutionAuthority
  >): WorkspaceEditPlanningReviewPreparation<TPlan, TRouteExecutionAuthority> {
    return new WorkspaceEditPlanningReviewPreparation(input);
  }

  subAgentPatch(): WorkspaceEditPlanningReviewPreparationPatch<
    TPlan,
    TRouteExecutionAuthority
  > {
    return {
      output: {
        kind: 'structured',
        summary: '워크스페이스 파일 작성 계획을 생성하고 동적 워크플로 검토를 준비했습니다.',
        data: this.context,
      },
    };
  }
}
