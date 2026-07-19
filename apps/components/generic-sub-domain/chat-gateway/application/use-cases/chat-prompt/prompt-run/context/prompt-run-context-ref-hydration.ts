import type { WorkspaceContextLoader } from '../../../../ports/outbound/context/workspace-context-loader.js';
import type { WorkspaceDocumentReader } from '../../../../ports/outbound/workspace/workspace-document-reader.js';
import type { WorkspaceEditApplier } from '../../../../ports/outbound/workspace/workspace-edit-applier.js';
import type { ChatSessionRecallStore } from '../../../../ports/outbound/session/session-persistence.js';
import type { PromptRunPresenceLookup } from '../../../../ports/outbound/run/prompt-run-presence-lookup.js';
import {
  PromptRunContextHydrationPlan,
  PromptRunContextRefHydration,
  PromptRunWorkspaceRoot,
} from '../../../../../domain/prompt-run/index.js';
import type { PromptRunContextRef } from '../../../../../domain/prompt-run/index.js';

async function recallRunRef(
  ref: PromptRunContextRef,
  store: ChatSessionRecallStore | undefined,
  hotCache: PromptRunPresenceLookup,
): Promise<PromptRunContextRef> {
  const hydration = PromptRunContextRefHydration.from(ref);
  const recallRequest = hydration.runRecallRequest({
    recallStoreAvailable: Boolean(store),
    orchestratorRunLoaded: runId => hotCache.hasOrchestratorRun(runId),
    subAgentRunLoaded: runId => hotCache.hasSubAgentRun(runId),
  });
  if (!recallRequest || !store) return ref;
  const snapshot = await store.getRunRecall(recallRequest.runId).catch(() => null);
  return hydration.withRunRecall(snapshot ?? undefined);
}

async function enrichMissionDoc(
  ref: PromptRunContextRef,
  teamId: string | undefined,
  documentReader: WorkspaceDocumentReader | undefined,
): Promise<PromptRunContextRef> {
  const hydration = PromptRunContextRefHydration.from(ref);
  const documentId = hydration.missionDocumentId({
    teamAvailable: Boolean(teamId),
    documentReaderAvailable: Boolean(documentReader),
  });
  if (!documentId || !teamId || !documentReader) return ref;
  const summary = await documentReader.readDocumentBody(teamId, documentId).catch(() => null);
  return hydration.withMissionDocumentBody(summary?.body);
}

async function enrichGitDiffRef(
  ref: PromptRunContextRef,
  workspaceRoot: PromptRunWorkspaceRoot,
  workspaceEditApplier: WorkspaceEditApplier | undefined,
): Promise<PromptRunContextRef> {
  const hydration = PromptRunContextRefHydration.from(ref);
  const workspacePath = workspaceRoot.path();
  const requiresGitDiff = hydration.state().requiresGitDiffHydration({
    workspaceAvailable: Boolean(workspacePath && workspaceEditApplier),
  });
  if (!requiresGitDiff || !workspacePath || !workspaceEditApplier) return ref;
  const diff = await workspaceEditApplier.summarizeDiff(workspacePath, []).catch(() => null);
  return hydration.withGitDiffSummary(diff ?? undefined);
}

export async function hydratePromptRunContextRefs(input: {
  refs: readonly PromptRunContextRef[] | undefined;
  workspacePath: string | undefined;
  store?: ChatSessionRecallStore;
  teamId?: string;
  hotCache: PromptRunPresenceLookup;
  documentReader?: WorkspaceDocumentReader;
  workspaceEditApplier?: WorkspaceEditApplier;
  workspaceContextLoader?: WorkspaceContextLoader;
}): Promise<readonly PromptRunContextRef[]> {
  const {
    refs,
    workspacePath,
    store,
    teamId,
    hotCache,
    documentReader,
    workspaceEditApplier,
    workspaceContextLoader,
  } = input;
  const inputPlan = PromptRunContextHydrationPlan.fromRefs(refs ?? []);
  if (!inputPlan.hasRefs()) return [];
  const workspaceRoot = PromptRunWorkspaceRoot.from(workspacePath);

  const recalled = await Promise.all(
    (refs ?? []).map(async ref => enrichMissionDoc(await recallRunRef(ref, store, hotCache), teamId, documentReader)),
  );

  const workspaceRootPath = workspaceRoot.path();
  if (!workspaceRootPath) return recalled;

  const withDiff = await Promise.all(
    recalled.map(ref => enrichGitDiffRef(ref, workspaceRoot, workspaceEditApplier)),
  );

  const hydrationPlan = PromptRunContextHydrationPlan.fromRefs(withDiff);
  const workspaceRefs = hydrationPlan.workspaceRefsForHydration({
    workspaceContextLoaderAvailable: Boolean(workspaceContextLoader),
  });
  if (!workspaceRefs.length || !workspaceContextLoader) return withDiff;

  const hydrated = await workspaceContextLoader.hydrateWorkspaceRefs({
    refs: workspaceRefs,
    workspacePath: workspaceRootPath,
  });
  return hydrationPlan.mergeWorkspaceHydration(hydrated) as readonly PromptRunContextRef[];
}
