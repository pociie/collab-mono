import type {
  PromptRunChatMessageContextRef,
  PromptRunGitDiffContextRef,
  PromptRunMissionDocumentContextRef,
  PromptRunOrchestratorRunContextRef,
  PromptRunSubAgentRunContextRef,
  PromptRunWorkspaceContextRef,
} from './prompt-run-context-evidence-materialization-types.js';

export type {
  PromptRunGitDiffFileSummary,
} from './prompt-run-context-evidence-materialization-types.js';

export type PromptRunContextRef =
  | PromptRunChatMessageContextRef
  | PromptRunWorkspaceContextRef
  | PromptRunMissionDocumentContextRef
  | PromptRunGitDiffContextRef
  | PromptRunOrchestratorRunContextRef
  | PromptRunSubAgentRunContextRef;
