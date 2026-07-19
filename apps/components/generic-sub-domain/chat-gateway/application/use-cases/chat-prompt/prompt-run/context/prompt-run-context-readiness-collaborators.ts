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
import {
  type PromptRunExecutionContextReadinessInput,
  type PromptRunExecutionContextReadinessSnapshot,
  PromptRunExecutionContextReadiness,
} from './prompt-run-execution-context-readiness.js';

export interface PromptRunExecutionContextPreparer {
  prepare(input: PromptRunExecutionContextReadinessInput): Promise<PromptRunExecutionContextReadinessSnapshot>;
}

export interface PromptRunContextReadinessContext {
  readonly executionContextReadiness: PromptRunExecutionContextPreparer;
}

export interface PromptRunContextReadinessContextInput {
  readonly sessionPersistenceResolver: SessionPersistenceResolver;
  readonly handoffReloadRequests: HandoffReloadRequestStore;
  readonly documentReader: WorkspaceDocumentReader;
  readonly workspaceEditApplier: WorkspaceEditApplier;
  readonly workspaceContextLoader?: WorkspaceContextLoader;
  readonly hotCache: PromptRunPresenceLookup;
  readonly executionContextReadiness?: PromptRunExecutionContextPreparer;
}

export const createPromptRunContextReadinessContext = (
  input: PromptRunContextReadinessContextInput,
): PromptRunContextReadinessContext => ({
  executionContextReadiness: input.executionContextReadiness ?? PromptRunExecutionContextReadiness.from({
    sessionPersistenceResolver: input.sessionPersistenceResolver,
    handoffReloadRequests: input.handoffReloadRequests,
    documentReader: input.documentReader,
    workspaceEditApplier: input.workspaceEditApplier,
    workspaceContextLoader: input.workspaceContextLoader,
    hotCache: input.hotCache,
  }),
});
