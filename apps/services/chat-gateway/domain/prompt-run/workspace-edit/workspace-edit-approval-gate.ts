export interface WorkspaceEditApprovalGateDecision {
  readonly shouldStop?: boolean;
  readonly shouldRequestContext?: boolean;
  readonly summary: string;
}

export interface WorkspaceEditApprovalGateContext<
  TPlan = unknown,
  TRouteExecutionAuthority = unknown,
  TConsensus = unknown,
  TGate extends WorkspaceEditApprovalGateDecision = WorkspaceEditApprovalGateDecision,
> {
  readonly policyMode?: string;
  readonly plan: TPlan;
  readonly routeExecutionAuthority: TRouteExecutionAuthority;
  readonly consensus?: TConsensus;
  readonly gate: TGate;
  readonly negotiationSessionId: string;
}

export interface WorkspaceEditApprovalGatePatch<
  TPlan = unknown,
  TRouteExecutionAuthority = unknown,
  TConsensus = unknown,
  TGate extends WorkspaceEditApprovalGateDecision = WorkspaceEditApprovalGateDecision,
> {
  readonly status: 'completed' | 'failed';
  readonly completedAt: number;
  readonly output: {
    readonly kind: 'text' | 'error';
    readonly summary: string;
    readonly content: string;
    readonly data: WorkspaceEditApprovalGateContext<
      TPlan,
      TRouteExecutionAuthority,
      TConsensus,
      TGate
    >;
  };
}
