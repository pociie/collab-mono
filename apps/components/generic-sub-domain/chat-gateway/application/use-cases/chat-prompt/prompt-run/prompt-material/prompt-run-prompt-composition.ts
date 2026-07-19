import type {
  PromptRunContextRef,
  PromptRunPromptFileAttachment,
  PromptRunPromptHistoryEntry,
} from '../../../../../domain/prompt-run/index.js';
import type {
  PromptRunLookup,
} from '../../../../ports/outbound/run/prompt-run-lookup.js';
import {
  PromptRunContextPromptProjection,
  type PromptRunPublicStatusViewSnapshot,
  PromptRunStatusReport,
  PromptRunSystemPrompt,
  WorkspaceEditPlanning,
} from '../../../../../domain/prompt-run/index.js';

export function chatSystemPrompt(workspacePath: string | undefined): string {
  return PromptRunSystemPrompt.render(workspacePath);
}

export function contextRefsPrompt(
  contextRefs: readonly PromptRunContextRef[] | undefined,
  lookup: PromptRunLookup = {},
): string {
  return PromptRunContextPromptProjection.render({
    refs: contextRefs,
    lookup,
  });
}

export function withContextRefs(
  content: string,
  contextRefs: readonly PromptRunContextRef[] | undefined,
  lookup: PromptRunLookup = {},
): string {
  const context = contextRefsPrompt(contextRefs, lookup);
  return context ? `${content}\n\n${context}` : content;
}

export function workspaceEditPrompt(input: {
  content: string;
  workspacePath: string;
  history: readonly PromptRunPromptHistoryEntry[];
  contextRefs?: readonly PromptRunContextRef[];
  attachments?: readonly PromptRunPromptFileAttachment[];
  lookup?: PromptRunLookup;
}): string {
  return WorkspaceEditPlanning.instructionFor({
    content: input.content,
    workspacePath: input.workspacePath,
    history: input.history,
    renderedContext: contextRefsPrompt(input.contextRefs, input.lookup),
    attachments: input.attachments,
  });
}

export function statusReportPrompt(publicStatusView: PromptRunPublicStatusViewSnapshot): string {
  return PromptRunStatusReport.instructionFor(publicStatusView);
}
