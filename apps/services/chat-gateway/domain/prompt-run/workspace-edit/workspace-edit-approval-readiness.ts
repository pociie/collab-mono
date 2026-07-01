import type {
  PromptRunTraceIntent,
} from '../lifecycle/prompt-run-start.js';

export interface WorkspaceEditApprovalReadinessContext<
  TPlan = unknown,
  TRouteExecutionAuthority = unknown,
  TConsensus = unknown,
  TGate = unknown,
> {
  readonly policyMode?: string;
  readonly plan: TPlan;
  readonly routeExecutionAuthority: TRouteExecutionAuthority;
  readonly approvalId: string;
  readonly negotiationSessionId: string;
  readonly consensus?: TConsensus;
  readonly gate: TGate;
}

export interface WorkspaceEditApprovalReadinessPatch<
  TPlan = unknown,
  TRouteExecutionAuthority = unknown,
  TConsensus = unknown,
  TGate = unknown,
> {
  readonly status: 'waiting_approval';
  readonly output: {
    readonly kind: 'structured';
    readonly summary: string;
    readonly data: WorkspaceEditApprovalReadinessContext<
      TPlan,
      TRouteExecutionAuthority,
      TConsensus,
      TGate
    >;
  };
}

export class WorkspaceEditApprovalReadinessSettlement<
  TPlan = unknown,
  TRouteExecutionAuthority = unknown,
  TConsensus = unknown,
  TGate = unknown,
> {
  private constructor(
    private readonly input: {
      readonly runId: string;
      readonly approvalFiles?: readonly unknown[];
      readonly context: WorkspaceEditApprovalReadinessContext<
        TPlan,
        TRouteExecutionAuthority,
        TConsensus,
        TGate
      >;
    },
  ) {}

  static waitingForApproval<TPlan, TRouteExecutionAuthority, TConsensus, TGate>(input: {
    readonly runId: string;
    readonly approvalFiles?: readonly unknown[];
    readonly context: WorkspaceEditApprovalReadinessContext<
      TPlan,
      TRouteExecutionAuthority,
      TConsensus,
      TGate
    >;
  }): WorkspaceEditApprovalReadinessSettlement<
    TPlan,
    TRouteExecutionAuthority,
    TConsensus,
    TGate
  > {
    return new WorkspaceEditApprovalReadinessSettlement(input);
  }

  subAgentPatch(): WorkspaceEditApprovalReadinessPatch<
    TPlan,
    TRouteExecutionAuthority,
    TConsensus,
    TGate
  > {
    return {
      status: 'waiting_approval',
      output: {
        kind: 'structured',
        summary: '워크스페이스 파일 작성 계획을 보존하고 사용자 승인/조정을 기다립니다.',
        data: this.input.context,
      },
    };
  }

  waitingTrace(): PromptRunTraceIntent {
    return {
      runId: this.input.runId,
      runKind: 'sub_agent',
      type: 'tool_call',
      status: 'running',
      summary: '워크스페이스 파일 작성 전 사용자 권한 확인을 기다리는 중입니다.',
      detail: this.input.approvalFiles,
    };
  }
}
