import type {
  PromptRunGitDiffFileSummary,
  PromptRunWorkspaceContextRef,
  PromptRunWorkspaceDirectoryContextFile,
  PromptRunWorkspaceDirectoryContextRef,
  PromptRunWorkspaceFileContextRef,
} from './prompt-run-context-evidence-materialization.js';

export type {
  PromptRunWorkspaceContextRef,
} from './prompt-run-context-evidence-materialization.js';

export type PromptRunWorkspaceDirectoryContextFiles = readonly PromptRunWorkspaceDirectoryContextFile[];

export interface PromptRunHydratedWorkspaceFileContextRef extends PromptRunWorkspaceFileContextRef {
  readonly content?: string;
  readonly truncated?: boolean;
}

export interface PromptRunHydratedWorkspaceDirectoryContextRef extends PromptRunWorkspaceDirectoryContextRef {
  readonly tree?: string;
  readonly fileCount?: number;
  readonly contextFiles?: PromptRunWorkspaceDirectoryContextFiles;
}

export type PromptRunHydratedWorkspaceContextRef =
  | PromptRunHydratedWorkspaceFileContextRef
  | PromptRunHydratedWorkspaceDirectoryContextRef;

export interface PromptRunWorkspaceDirectoryContextSnapshot {
  readonly tree: string;
  readonly fileCount: number;
  readonly contextFiles?: PromptRunWorkspaceDirectoryContextFiles;
}

export interface PromptRunOrchestratorRecallSnapshot {
  readonly userInstruction?: string;
  readonly finalAnswer?: string;
}

export interface PromptRunSubAgentRecallSnapshot {
  readonly instruction?: string;
  readonly outputContent?: string;
  readonly outputSummary?: string;
}

export interface PromptRunRecallSnapshot
  extends PromptRunOrchestratorRecallSnapshot, PromptRunSubAgentRecallSnapshot {}

export interface PromptRunRecallRequest {
  readonly kind: 'orchestrator_run' | 'sub_agent_run';
  readonly runId: string;
}

export interface PromptRunGitDiffSummarySnapshot {
  readonly summary: string;
  readonly files?: readonly PromptRunGitDiffFileSummary[];
}
