import type {
  ApprovalQueue,
} from '../prompt-run/collaboration/prompt-run-approval-collaborations.js';
import type {
  RunStatusReporter,
} from '../../../ports/outbound/run/run-state-collaboration.js';
import type {
  PromptRunPublicStatusViewSnapshot,
} from '../../../../domain/prompt-run/index.js';

export class StatusReportPublicStatusView {
  private constructor(private readonly context: {
    readonly approvals: ApprovalQueue;
    readonly runs: RunStatusReporter;
  }) {}

  static from(input: {
    readonly approvals: ApprovalQueue;
    readonly runs: RunStatusReporter;
  }): StatusReportPublicStatusView {
    return new StatusReportPublicStatusView(input);
  }

  current(): PromptRunPublicStatusViewSnapshot {
    return this.context.runs.publicStatusView(
      this.context.runs.statusSnapshot(this.context.approvals.pendingApprovals()),
    );
  }
}
