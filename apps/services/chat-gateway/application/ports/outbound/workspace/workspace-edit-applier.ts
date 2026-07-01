import type {
  WorkspaceEditApplicationResult,
  WorkspaceEditDiffSummary,
  WorkspaceEditPlan,
} from '../../../../domain/prompt-run/index.js';

export const WORKSPACE_EDIT_APPLIER = Symbol('WORKSPACE_EDIT_APPLIER');

export interface WorkspaceEditApplier {
  applyPlan(root: string, plan: WorkspaceEditPlan): Promise<WorkspaceEditApplicationResult>;
  summarizeDiff(root: string, relativePaths: readonly string[]): Promise<WorkspaceEditDiffSummary>;
}
