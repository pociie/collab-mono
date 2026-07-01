import type {
  WorkspaceEditApprovalRequest,
} from '../../../../../domain/prompt-run/index.js';
import type {
  RunStatusSnapshot,
} from '../../../../../domain/prompt-run/index.js';

export interface PromptRunStatuses {
  statusSnapshot(pendingApprovals: readonly WorkspaceEditApprovalRequest[]): RunStatusSnapshot;
}
