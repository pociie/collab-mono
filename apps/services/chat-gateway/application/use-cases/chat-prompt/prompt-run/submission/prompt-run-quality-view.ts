import type {
  RunQualityProjectedSnapshot,
} from '../../../../../domain/run-quality/index.js';
import type {
  ApprovalQueue,
} from '../collaboration/prompt-run-approval-collaborations.js';
import type {
  PromptRunStatuses,
} from '../collaboration/prompt-run-status-collaborations.js';

export interface PromptRunQualityViewInput {
  readonly approvals: ApprovalQueue;
  readonly runs: PromptRunStatuses;
}

export class PromptRunQualityView {
  private constructor(private readonly input: PromptRunQualityViewInput) {}

  static from(input: PromptRunQualityViewInput): PromptRunQualityView {
    return new PromptRunQualityView(input);
  }

  current(): RunQualityProjectedSnapshot | undefined {
    return this.input.runs.statusSnapshot(
      this.input.approvals.pendingApprovals(),
    ).quality;
  }
}
