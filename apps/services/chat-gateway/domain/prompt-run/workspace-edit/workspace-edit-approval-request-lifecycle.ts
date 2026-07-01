export type WorkspaceEditApprovalRequestStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

export interface WorkspaceEditApprovalRequestRecord {
  readonly id: string;
  readonly orchestratorRunId: string;
  readonly subAgentRunId: string;
  readonly status: WorkspaceEditApprovalRequestStatus;
  readonly resolvedAt?: number;
}

export interface PendingWorkspaceEditApprovalRequest<
  TApproval extends WorkspaceEditApprovalRequestRecord,
> {
  readonly approval: TApproval;
}

export type WorkspaceEditApprovalRequestResolution<
  TApproval extends WorkspaceEditApprovalRequestRecord,
  TPending extends PendingWorkspaceEditApprovalRequest<TApproval>,
> =
  | { readonly outcome: 'missing' }
  | { readonly outcome: 'accepted'; readonly approval: TApproval; readonly pending: TPending }
  | { readonly outcome: 'rejected'; readonly approval: TApproval; readonly pending: TPending };

export type WorkspaceEditApprovalRequestResolutionStep<
  TApproval extends WorkspaceEditApprovalRequestRecord,
> =
  | { readonly kind: 'accepted'; readonly approval: TApproval }
  | { readonly kind: 'rejected'; readonly approval: TApproval }
  | { readonly kind: 'closed'; readonly status: WorkspaceEditApprovalRequestStatus };

export type WorkspaceEditApprovalRequestCancellationStep<
  TApproval extends WorkspaceEditApprovalRequestRecord,
> =
  | { readonly kind: 'cancelled'; readonly approval: TApproval }
  | { readonly kind: 'skipped'; readonly reason: 'closed' | 'outside_run' };

export type WorkspaceEditApprovalResolutionWindow =
  | {
      readonly kind: 'pending';
    }
  | {
      readonly kind: 'closed';
      readonly status: WorkspaceEditApprovalRequestStatus;
    };

export type WorkspaceEditApprovalRunScope =
  | {
      readonly kind: 'belongs_to_run';
      readonly runId: string;
    }
  | {
      readonly kind: 'outside_run';
      readonly runId: string;
    };

export class WorkspaceEditApprovalRequestState {
  private constructor(private readonly approval: WorkspaceEditApprovalRequestRecord) {}

  static from(approval: WorkspaceEditApprovalRequestRecord): WorkspaceEditApprovalRequestState {
    return new WorkspaceEditApprovalRequestState(approval);
  }

  resolutionWindow(): WorkspaceEditApprovalResolutionWindow {
    return this.approval.status === 'pending'
      ? { kind: 'pending' }
      : { kind: 'closed', status: this.approval.status };
  }

  runScope(runId: string): WorkspaceEditApprovalRunScope {
    return this.approval.orchestratorRunId === runId || this.approval.subAgentRunId === runId
      ? { kind: 'belongs_to_run', runId }
      : { kind: 'outside_run', runId };
  }
}

export class WorkspaceEditApprovalRequestLifecycle<
  TApproval extends WorkspaceEditApprovalRequestRecord,
> {
  private constructor(private readonly approval: TApproval) {}

  static from<TApproval extends WorkspaceEditApprovalRequestRecord>(
    approval: TApproval,
  ): WorkspaceEditApprovalRequestLifecycle<TApproval> {
    return new WorkspaceEditApprovalRequestLifecycle(approval);
  }

  static resolvePending<
    TApproval extends WorkspaceEditApprovalRequestRecord,
    TPending extends PendingWorkspaceEditApprovalRequest<TApproval>,
  >(input: {
    readonly pending?: TPending;
    readonly approval?: TApproval;
    readonly approved: boolean;
    readonly resolvedAt: number;
  }): WorkspaceEditApprovalRequestResolution<TApproval, TPending> {
    if (!input.pending || !input.approval) return { outcome: 'missing' };

    const resolved = WorkspaceEditApprovalRequestLifecycle
      .from(input.approval)
      .resolveStep({
        approved: input.approved,
        resolvedAt: input.resolvedAt,
      });
    if (resolved.kind === 'closed') return { outcome: 'missing' };

    const pending = { ...input.pending, approval: resolved.approval } as TPending;
    return resolved.kind === 'accepted'
      ? { outcome: 'accepted', approval: resolved.approval, pending }
      : { outcome: 'rejected', approval: resolved.approval, pending };
  }

  state(): WorkspaceEditApprovalRequestState {
    return WorkspaceEditApprovalRequestState.from(this.approval);
  }

  resolveStep(input: {
    readonly approved: boolean;
    readonly resolvedAt: number;
  }): WorkspaceEditApprovalRequestResolutionStep<TApproval> {
    const resolutionWindow = this.state().resolutionWindow();
    if (resolutionWindow.kind !== 'pending') {
      return {
        kind: 'closed',
        status: resolutionWindow.status,
      };
    }

    const approval = {
      ...this.approval,
      status: input.approved ? 'approved' : 'rejected',
      resolvedAt: input.resolvedAt,
    } as TApproval;

    return input.approved
      ? { kind: 'accepted', approval }
      : { kind: 'rejected', approval };
  }

  cancellationStep(input: {
    readonly runId: string;
    readonly resolvedAt: number;
  }): WorkspaceEditApprovalRequestCancellationStep<TApproval> {
    const state = this.state();
    if (state.resolutionWindow().kind !== 'pending') return { kind: 'skipped', reason: 'closed' };
    if (state.runScope(input.runId).kind !== 'belongs_to_run') return { kind: 'skipped', reason: 'outside_run' };
    return {
      kind: 'cancelled',
      approval: {
        ...this.approval,
        status: 'cancelled',
        resolvedAt: input.resolvedAt,
      } as TApproval,
    };
  }

  cancelledApproval(input: {
    readonly runId: string;
    readonly resolvedAt: number;
  }): TApproval | undefined {
    const step = this.cancellationStep(input);
    return step.kind === 'cancelled' ? step.approval : undefined;
  }
}
