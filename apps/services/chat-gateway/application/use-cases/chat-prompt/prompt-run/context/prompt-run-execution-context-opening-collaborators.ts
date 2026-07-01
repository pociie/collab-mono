import type {
  WorkspaceContextLoader,
} from '../../../../ports/outbound/context/workspace-context-loader.js';
import type {
  HandoffReloadRequestStore,
} from '../../../../ports/outbound/session/handoff-reload-request-store.js';
import type {
  SessionPersistenceResolver,
} from '../../../../ports/outbound/session/session-persistence.js';
import type {
  WorkspaceDocumentReader,
} from '../../../../ports/outbound/workspace/workspace-document-reader.js';
import type {
  WorkspaceEditApplier,
} from '../../../../ports/outbound/workspace/workspace-edit-applier.js';
import type {
  PromptRunPresenceLookup,
} from '../../../../ports/outbound/run/prompt-run-presence-lookup.js';
import type {
  RunOpeningCollaboration,
} from '../../../../ports/outbound/run/run-state-collaboration.js';
import {
  type PromptRunContextReadinessInput,
  type PromptRunContextReadinessSnapshot,
  PromptRunContextReadiness,
} from './prompt-run-context-readiness.js';
import {
  type PromptRunOrchestratorRunOpeningInput,
  type PromptRunOrchestratorRunOpeningSnapshot,
  PromptRunOrchestratorRunOpening,
} from '../orchestrator/prompt-run-orchestrator-run-opening.js';

export interface PromptRunContextPreparer {
  prepare(input: PromptRunContextReadinessInput): Promise<PromptRunContextReadinessSnapshot>;
}

export interface PromptRunOrchestratorOpener {
  open(input: PromptRunOrchestratorRunOpeningInput): PromptRunOrchestratorRunOpeningSnapshot;
}

export interface PromptRunExecutionContextOpeningContext {
  readonly contextReadiness: PromptRunContextPreparer;
  readonly orchestratorOpening: PromptRunOrchestratorOpener;
}

export interface PromptRunExecutionContextOpeningContextInput {
  readonly sessionPersistenceResolver: SessionPersistenceResolver;
  readonly handoffReloadRequests: HandoffReloadRequestStore;
  readonly documentReader: WorkspaceDocumentReader;
  readonly workspaceEditApplier: WorkspaceEditApplier;
  readonly workspaceContextLoader?: WorkspaceContextLoader;
  readonly hotCache: PromptRunPresenceLookup;
  readonly runs: RunOpeningCollaboration;
  readonly contextReadiness?: PromptRunContextPreparer;
  readonly orchestratorOpening?: PromptRunOrchestratorOpener;
}

export const createPromptRunExecutionContextOpeningContext = (
  input: PromptRunExecutionContextOpeningContextInput,
): PromptRunExecutionContextOpeningContext => ({
  contextReadiness: input.contextReadiness ?? PromptRunContextReadiness.from({
    sessionPersistenceResolver: input.sessionPersistenceResolver,
    handoffReloadRequests: input.handoffReloadRequests,
    documentReader: input.documentReader,
    workspaceEditApplier: input.workspaceEditApplier,
    workspaceContextLoader: input.workspaceContextLoader,
    hotCache: input.hotCache,
  }),
  orchestratorOpening: input.orchestratorOpening ?? PromptRunOrchestratorRunOpening.from({
    runs: input.runs,
  }),
});
