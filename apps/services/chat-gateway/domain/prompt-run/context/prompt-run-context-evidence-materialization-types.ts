import type {
  PromptRunPromptFileAttachment,
} from '../support/prompt-run-prompt-material.js';

export type PromptRunContextEvidenceSourceKind =
  | 'workspace_setting'
  | 'workspace_file'
  | 'workspace_directory'
  | 'attached_file'
  | 'runtime_inspection'
  | 'runtime_manifest'
  | 'trace_event'
  | 'quality_profile'
  | 'metric_report'
  | 'routing_knowledge'
  | 'coordination_response';

export interface PromptRunContextEvidenceSource {
  readonly kind: PromptRunContextEvidenceSourceKind;
  readonly label: string;
  readonly path?: string;
  readonly sourceRef?: string;
  readonly collection?: string;
  readonly confidence?: number;
  readonly policyStatus?: 'allowed' | 'needs_approval' | 'blocked';
  readonly budgetStatus?: 'within_budget' | 'compact_required' | 'over_budget';
}

export interface PromptRunContextEvidenceAttachment extends PromptRunPromptFileAttachment {}

export interface PromptRunRoutingKnowledgeDocument {
  readonly id: string;
  readonly kind: string;
  readonly sourcePath: string;
  readonly title: string;
  readonly tags: readonly string[];
  readonly policyHints: readonly string[];
  readonly excerpt: string;
}

export interface PromptRunRoutingKnowledgeContext {
  readonly documents: readonly PromptRunRoutingKnowledgeDocument[];
}

export interface PromptRunGitDiffFileSummary {
  readonly path: string;
  readonly additions?: number;
  readonly deletions?: number;
  readonly binary?: boolean;
  readonly status?: string;
  readonly patch?: string;
}

export interface PromptRunChatMessageContextRef {
  readonly kind: 'chat_message';
  readonly id: string;
  readonly label: string;
  readonly excerpt: string;
  readonly content: string;
}

export interface PromptRunWorkspaceFileContextRef {
  readonly kind: 'workspace_file';
  readonly path: string;
  readonly name: string;
  readonly content?: string;
  readonly truncated?: boolean;
}

export interface PromptRunWorkspaceDirectoryContextFile {
  readonly name: string;
  readonly path: string;
  readonly content: string;
  readonly truncated: boolean;
}

export interface PromptRunWorkspaceDirectoryContextRef {
  readonly kind: 'workspace_directory';
  readonly path: string;
  readonly name: string;
  readonly role?: 'target' | 'context';
  readonly tree?: string;
  readonly fileCount?: number;
  readonly contextFiles?: readonly PromptRunWorkspaceDirectoryContextFile[];
}

export type PromptRunWorkspaceContextRef =
  | PromptRunWorkspaceFileContextRef
  | PromptRunWorkspaceDirectoryContextRef;

export interface PromptRunMissionDocumentContextRef {
  readonly kind: 'mission_doc';
  readonly id: string;
  readonly label: string;
  readonly excerpt?: string;
  readonly body?: string;
}

export interface PromptRunGitDiffContextRef {
  readonly kind: 'git_diff';
  readonly id: string;
  readonly label: string;
  readonly excerpt?: string;
  readonly summary?: string;
  readonly files?: readonly PromptRunGitDiffFileSummary[];
}

export interface PromptRunOrchestratorRunContextRef {
  readonly kind: 'orchestrator_run';
  readonly runId: string;
  readonly label: string;
  readonly excerpt?: string;
  readonly userInstruction?: string;
  readonly finalAnswer?: string;
  readonly recalled?: boolean;
}

export interface PromptRunSubAgentRunContextRef {
  readonly kind: 'sub_agent_run';
  readonly runId: string;
  readonly label: string;
  readonly excerpt?: string;
  readonly instruction?: string;
  readonly outputContent?: string;
  readonly recalled?: boolean;
}

export type PromptRunMaterializedContextRef =
  | PromptRunChatMessageContextRef
  | PromptRunWorkspaceContextRef
  | PromptRunMissionDocumentContextRef
  | PromptRunGitDiffContextRef
  | PromptRunOrchestratorRunContextRef
  | PromptRunSubAgentRunContextRef;

export type PromptRunContextEvidenceMaterializationStatus = 'loaded' | 'skipped';

export interface PromptRunContextEvidenceMaterializationDecision {
  readonly requirementKind: string;
  readonly sourceKind: PromptRunContextEvidenceSourceKind;
  readonly label: string;
  readonly status: PromptRunContextEvidenceMaterializationStatus;
  readonly reason: string;
  readonly contextRefKind?: PromptRunMaterializedContextRef['kind'];
  readonly path?: string;
  readonly sourceRef?: string;
}

export interface PromptRunContextEvidenceMaterializationSnapshot {
  readonly refs: readonly PromptRunMaterializedContextRef[];
  readonly decisions: readonly PromptRunContextEvidenceMaterializationDecision[];
}
