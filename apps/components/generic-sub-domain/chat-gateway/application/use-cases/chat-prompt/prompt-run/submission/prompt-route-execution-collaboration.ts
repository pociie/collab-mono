import type { ChatPromptClientConnectionPort } from '../../../../ports/client/chat-client-port.js';
import type { WorkspaceContextLoader } from '../../../../ports/outbound/context/workspace-context-loader.js';
import type { PromptRunRouteExecutionRunAccess } from '../../../../ports/outbound/run/run-state-collaboration.js';
import type { PromptRunShadowLegacyAutoRouteObserver } from '../../../../ports/outbound/run/prompt-run-shadow-mode-observation-recorder.js';
import type { RuntimeExecutionEnvironment } from '../../../../ports/outbound/runtime/runtime-execution-environment.js';
import type { HandoffReloadRequestStore } from '../../../../ports/outbound/session/handoff-reload-request-store.js';
import type { SessionPersistenceResolver } from '../../../../ports/outbound/session/session-persistence.js';
import type { WorkspaceDocumentReader } from '../../../../ports/outbound/workspace/workspace-document-reader.js';
import type { WorkspaceEditApplier } from '../../../../ports/outbound/workspace/workspace-edit-applier.js';
import type { RuntimeContextDisclosureShadowObserver } from '../../../../ports/outbound/runtime/runtime-context-disclosure-shadow-observer.js';
import { PromptRunRouteExecutionPreparation } from '../route/prompt-run-route-execution-preparation.js';
import { PromptRunRuntimeClaimSelection } from '../runtime/prompt-run-runtime-claim-selection.js';
import { PromptRunPresence } from './prompt-run-presence.js';

export interface PromptRouteExecutionCollaborationInput {
  readonly sessionPersistenceResolver: SessionPersistenceResolver;
  readonly handoffReloadRequests: HandoffReloadRequestStore;
  readonly documentReader: WorkspaceDocumentReader;
  readonly workspaceEditApplier: WorkspaceEditApplier;
  readonly workspaceContextLoader: WorkspaceContextLoader;
  readonly runs: PromptRunRouteExecutionRunAccess;
  readonly runtimeExecutionEnvironment: RuntimeExecutionEnvironment;
  readonly legacyAutoRouteObserver?: PromptRunShadowLegacyAutoRouteObserver;
  readonly runtimeContextDisclosureShadowObserver?: RuntimeContextDisclosureShadowObserver;
}

export class PromptRouteExecutionCollaboration {
  private constructor(private readonly input: PromptRouteExecutionCollaborationInput) {}

  static from(input: PromptRouteExecutionCollaborationInput): PromptRouteExecutionCollaboration {
    return new PromptRouteExecutionCollaboration(input);
  }

  forClient(client: ChatPromptClientConnectionPort): PromptRunRouteExecutionPreparation {
    return PromptRunRouteExecutionPreparation.from({
      sessionPersistenceResolver: this.input.sessionPersistenceResolver,
      handoffReloadRequests: this.input.handoffReloadRequests,
      documentReader: this.input.documentReader,
      workspaceEditApplier: this.input.workspaceEditApplier,
      workspaceContextLoader: this.input.workspaceContextLoader,
      hotCache: PromptRunPresence.from(this.input),
      runs: this.input.runs,
      client,
      runtimeExecutionEnvironment: this.input.runtimeExecutionEnvironment,
      ...(this.input.runtimeContextDisclosureShadowObserver === undefined
        ? {}
        : {
            runtimeContextDisclosureShadowObserver:
              this.input.runtimeContextDisclosureShadowObserver,
          }),
      runtimeClaimSelection: PromptRunRuntimeClaimSelection.from({
        client,
        runs: this.input.runs,
        ...(this.input.legacyAutoRouteObserver === undefined
          ? {}
          : { legacyAutoRouteObserver: this.input.legacyAutoRouteObserver }),
      }),
    });
  }
}
