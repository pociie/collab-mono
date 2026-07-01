import type {
  PromptRunContextRef,
} from '../../../../../domain/prompt-run/index.js';
import type {
  PromptRunPresenceLookup,
} from '../../../../ports/outbound/run/prompt-run-presence-lookup.js';
import type {
  WorkspaceContextLoader,
} from '../../../../ports/outbound/context/workspace-context-loader.js';
import type {
  HandoffReloadRequestStore,
} from '../../../../ports/outbound/session/handoff-reload-request-store.js';
import type {
  SessionPersistence,
  SessionPersistenceResolver,
} from '../../../../ports/outbound/session/session-persistence.js';
import type {
  WorkspaceDocumentReader,
} from '../../../../ports/outbound/workspace/workspace-document-reader.js';
import type {
  WorkspaceEditApplier,
} from '../../../../ports/outbound/workspace/workspace-edit-applier.js';
import {
  type PromptRunContextHydrationSnapshot,
  PromptRunContextHydration,
} from './prompt-run-context-hydration.js';

export interface PromptRunContextHydrator {
  hydrate(input: {
    readonly refs?: readonly PromptRunContextRef[];
    readonly workspacePath?: string;
    readonly teamId?: string;
    readonly persist?: SessionPersistence;
  }): Promise<PromptRunContextHydrationSnapshot>;
}

export interface PromptRunExecutionContextReadinessContext {
  readonly sessionPersistenceResolver: SessionPersistenceResolver;
  readonly handoffReloadRequests?: HandoffReloadRequestStore;
  readonly contextHydration: PromptRunContextHydrator;
}

export interface PromptRunExecutionContextReadinessContextInput {
  readonly sessionPersistenceResolver: SessionPersistenceResolver;
  readonly handoffReloadRequests?: HandoffReloadRequestStore;
  readonly documentReader?: WorkspaceDocumentReader;
  readonly workspaceEditApplier?: WorkspaceEditApplier;
  readonly workspaceContextLoader?: WorkspaceContextLoader;
  readonly hotCache: PromptRunPresenceLookup;
  readonly contextHydration?: PromptRunContextHydrator;
}

export const createPromptRunExecutionContextReadinessContext = (
  input: PromptRunExecutionContextReadinessContextInput,
): PromptRunExecutionContextReadinessContext => ({
  sessionPersistenceResolver: input.sessionPersistenceResolver,
  handoffReloadRequests: input.handoffReloadRequests,
  contextHydration: input.contextHydration ?? PromptRunContextHydration.from({
    documentReader: input.documentReader,
    workspaceEditApplier: input.workspaceEditApplier,
    workspaceContextLoader: input.workspaceContextLoader,
    hotCache: input.hotCache,
  }),
});
