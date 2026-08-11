import type { ChatPromptClientConnectionPort } from '../../../../ports/client/chat-client-port.js';
import type { WorkspaceContextLoader } from '../../../../ports/outbound/context/workspace-context-loader.js';
import type { RuntimeExecutionEnvironment } from '../../../../ports/outbound/runtime/runtime-execution-environment.js';
import type { RuntimeContextDisclosureShadowObserver } from '../../../../ports/outbound/runtime/runtime-context-disclosure-shadow-observer.js';
import type { HandoffReloadRequestStore } from '../../../../ports/outbound/session/handoff-reload-request-store.js';
import type { SessionPersistenceResolver } from '../../../../ports/outbound/session/session-persistence.js';
import type { WorkspaceDocumentReader } from '../../../../ports/outbound/workspace/workspace-document-reader.js';
import type { WorkspaceEditApplier } from '../../../../ports/outbound/workspace/workspace-edit-applier.js';
import type { PromptRunPresenceLookup } from '../../../../ports/outbound/run/prompt-run-presence-lookup.js';

import type { PromptRunRouteExecutionRunAccess } from '../../../../ports/outbound/run/run-state-collaboration.js';
import type { PromptRunLookup } from '../../../../ports/outbound/run/prompt-run-lookup.js';
import {
  type PromptRunExecutionContextOpeningInput,
  type PromptRunExecutionContextOpeningSnapshot,
  PromptRunExecutionContextOpening,
} from '../context/prompt-run-execution-context-opening.js';
import {
  type PromptRunRuntimeClaimSelectionInput,
  type RuntimeClaimSelectionResult,
  PromptRunRuntimeClaimSelection,
} from '../runtime/prompt-run-runtime-claim-selection.js';
import type { PromptRunRouteExecutionHandoff } from './prompt-run-route-execution-handoff.js';
import {
  type PromptRunRouteExecutionReadinessInput,
  PromptRunRouteExecutionReadiness,
} from './prompt-run-route-execution-readiness.js';

export interface PromptRunExecutionContextOpener {
  open(
    input: PromptRunExecutionContextOpeningInput,
  ): Promise<PromptRunExecutionContextOpeningSnapshot>;
}

export interface PromptRunRuntimeClaimSelector {
  select(input: PromptRunRuntimeClaimSelectionInput): RuntimeClaimSelectionResult;
}

export interface PromptRunRouteExecutionReadinessPreparer {
  prepare(input: PromptRunRouteExecutionReadinessInput): PromptRunRouteExecutionHandoff;
}

export interface PromptRunRouteExecutionPreparationContext {
  readonly executionContextOpening: PromptRunExecutionContextOpener;
  readonly runtimeClaimSelection: PromptRunRuntimeClaimSelector;
  readonly routeExecutionReadiness: PromptRunRouteExecutionReadinessPreparer;
  readonly promptRunLookup: () => PromptRunLookup;
  readonly runtimeContextDisclosureShadowObserver?: RuntimeContextDisclosureShadowObserver;
}

export interface PromptRunRouteExecutionPreparationContextInput {
  readonly sessionPersistenceResolver: SessionPersistenceResolver;
  readonly handoffReloadRequests: HandoffReloadRequestStore;
  readonly documentReader: WorkspaceDocumentReader;
  readonly workspaceEditApplier: WorkspaceEditApplier;
  readonly workspaceContextLoader?: WorkspaceContextLoader;
  readonly hotCache: PromptRunPresenceLookup;
  readonly runs: PromptRunRouteExecutionRunAccess;
  readonly client: ChatPromptClientConnectionPort;
  readonly runtimeExecutionEnvironment: RuntimeExecutionEnvironment;
  readonly executionContextOpening?: PromptRunExecutionContextOpener;
  readonly runtimeClaimSelection?: PromptRunRuntimeClaimSelector;
  readonly routeExecutionReadiness?: PromptRunRouteExecutionReadinessPreparer;
  readonly promptRunLookup?: () => PromptRunLookup;
  readonly runtimeContextDisclosureShadowObserver?: RuntimeContextDisclosureShadowObserver;
}

export const createPromptRunRouteExecutionPreparationContext = (
  input: PromptRunRouteExecutionPreparationContextInput,
): PromptRunRouteExecutionPreparationContext => ({
  executionContextOpening:
    input.executionContextOpening ??
    PromptRunExecutionContextOpening.from({
      sessionPersistenceResolver: input.sessionPersistenceResolver,
      handoffReloadRequests: input.handoffReloadRequests,
      documentReader: input.documentReader,
      workspaceEditApplier: input.workspaceEditApplier,
      workspaceContextLoader: input.workspaceContextLoader,
      hotCache: input.hotCache,
      runs: input.runs,
    }),
  runtimeClaimSelection:
    input.runtimeClaimSelection ??
    PromptRunRuntimeClaimSelection.from({
      client: input.client,
      runs: input.runs,
    }),
  routeExecutionReadiness:
    input.routeExecutionReadiness ??
    PromptRunRouteExecutionReadiness.from({
      runtimeExecutionEnvironment: input.runtimeExecutionEnvironment,
    }),
  promptRunLookup: input.promptRunLookup ?? (() => input.runs.promptRunLookup()),
  ...(input.runtimeContextDisclosureShadowObserver === undefined
    ? {}
    : {
        runtimeContextDisclosureShadowObserver: input.runtimeContextDisclosureShadowObserver,
      }),
});
