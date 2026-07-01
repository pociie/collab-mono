import type { SessionRecallPort } from '@collab/feature-agent-runtime';
import {
  nodeWorkspaceContextHydrator,
  type HydratedWorkspaceRef,
} from '@collab/feature-agent-runtime/model-execution';
import type { WorkspaceDocumentReader } from '../../ports/outbound/chat-prompt-ports.js';
import type { ChatContextRefDto } from '../types.js';
import { summarizeGitDiff } from '../workspace-edit/workspace-edit-application.js';

export type ChatRunHotCache = {
  hasOrchestratorRun(runId: string): boolean;
  hasSubAgentRun(runId: string): boolean;
};

async function recallRunRef(
  ref: ChatContextRefDto,
  store: SessionRecallPort | undefined,
  hotCache: ChatRunHotCache,
): Promise<ChatContextRefDto> {
  if (ref.kind === 'orchestrator_run') {
    if (hotCache.hasOrchestratorRun(ref.runId) || !store) return ref;
    const snapshot = await store.getRunRecall(ref.runId).catch(() => null);
    if (!snapshot) return ref;
    return {
      ...ref,
      userInstruction: snapshot.userInstruction,
      finalAnswer: snapshot.finalAnswer,
      recalled: true,
    };
  }
  if (ref.kind === 'sub_agent_run') {
    if (hotCache.hasSubAgentRun(ref.runId) || !store) return ref;
    const snapshot = await store.getRunRecall(ref.runId).catch(() => null);
    if (!snapshot) return ref;
    return {
      ...ref,
      instruction: snapshot.instruction,
      outputContent: snapshot.outputContent ?? snapshot.outputSummary,
      recalled: true,
    };
  }
  return ref;
}

async function enrichMissionDoc(
  ref: ChatContextRefDto,
  teamId: string | undefined,
  documentReader: WorkspaceDocumentReader | undefined,
): Promise<ChatContextRefDto> {
  if (ref.kind !== 'mission_doc' || !teamId || !documentReader) return ref;
  const summary = await documentReader.readDocumentBody(teamId, ref.id).catch(() => null);
  return summary?.body ? { ...ref, body: summary.body } : ref;
}

async function enrichGitDiffRef(
  ref: ChatContextRefDto,
  workspacePath: string | undefined,
): Promise<ChatContextRefDto> {
  if (ref.kind !== 'git_diff' || !workspacePath?.trim()) return ref;
  const diff = await summarizeGitDiff(workspacePath, []).catch(() => null);
  return diff ? {
    ...ref,
    summary: diff.summary,
    files: diff.files,
    excerpt: diff.summary,
  } : ref;
}

export async function hydrateChatContextRefs(input: {
  refs: readonly ChatContextRefDto[] | undefined;
  workspacePath: string | undefined;
  store?: SessionRecallPort;
  teamId?: string;
  hotCache: ChatRunHotCache;
  documentReader?: WorkspaceDocumentReader;
}): Promise<readonly ChatContextRefDto[]> {
  const { refs, workspacePath, store, teamId, hotCache, documentReader } = input;
  if (!refs || refs.length === 0) return refs ?? [];

  const recalled = await Promise.all(
    refs.map(async ref => enrichMissionDoc(await recallRunRef(ref, store, hotCache), teamId, documentReader)),
  );

  if (!workspacePath?.trim()) return recalled;

  const withDiff = await Promise.all(
    recalled.map(ref => enrichGitDiffRef(ref, workspacePath)),
  );

  const workspaceRefs = withDiff.filter(
    (ref): ref is Extract<ChatContextRefDto, { kind: 'workspace_file' | 'workspace_directory' }> =>
      (ref.kind === 'workspace_file' && !ref.content) ||
      ref.kind === 'workspace_directory',
  );
  if (workspaceRefs.length === 0) return withDiff;

  const hydrated = await nodeWorkspaceContextHydrator.hydrate(workspaceRefs, workspacePath);
  const hydratedByPath = new Map<string, HydratedWorkspaceRef>(
    hydrated.map((h: HydratedWorkspaceRef) => [h.path, h]),
  );

  return withDiff.map(ref => {
    if (ref.kind !== 'workspace_file' && ref.kind !== 'workspace_directory') return ref;
    const h = hydratedByPath.get(ref.path);
    if (!h) return ref;
    return h as ChatContextRefDto;
  });
}
