import type {
  WorkspaceEditApprovalGateDecision,
} from './workspace-edit-approval-readiness-settlement.js';

export type WorkspaceEditApprovalGateOutcomeKind = 'closed_before_approval' | 'waiting_for_approval';

export type WorkspaceEditApprovalGateStep<
  TGate extends WorkspaceEditApprovalGateDecision = WorkspaceEditApprovalGateDecision,
> =
  | {
      readonly kind: 'closed_before_approval';
      readonly reason: 'stopped' | 'context_required';
      readonly gate: TGate;
    }
  | {
      readonly kind: 'waiting_for_approval';
      readonly gate: TGate;
    };

export class WorkspaceEditApprovalGateOutcome<
  TGate extends WorkspaceEditApprovalGateDecision = WorkspaceEditApprovalGateDecision,
> {
  private constructor(private readonly gate: TGate) {}

  static from<TGate extends WorkspaceEditApprovalGateDecision>(
    gate: TGate,
  ): WorkspaceEditApprovalGateOutcome<TGate> {
    return new WorkspaceEditApprovalGateOutcome(gate);
  }

  step(): WorkspaceEditApprovalGateStep<TGate> {
    if (this.gate.shouldStop) {
      return {
        kind: 'closed_before_approval',
        reason: 'stopped',
        gate: this.gate,
      };
    }

    if (this.gate.shouldRequestContext) {
      return {
        kind: 'closed_before_approval',
        reason: 'context_required',
        gate: this.gate,
      };
    }

    return {
      kind: 'waiting_for_approval',
      gate: this.gate,
    };
  }

  kind(): WorkspaceEditApprovalGateOutcomeKind {
    return this.step().kind;
  }
}
