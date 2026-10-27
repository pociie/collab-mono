import type { ChatPromptClientConnectionPort } from '../../../../ports/client/chat-client-port.js';
import type { PromptRunRequestRef } from '../../../../../domain/prompt-run/index.js';
import type { OrchestratorRun } from '../../../../../domain/prompt-run/index.js';

import type { SubmitPromptRequest } from '../../../../ports/inbound/prompt-submission-use-case-ports.js';
import type { PromptRouteAnswerTargetSource } from '../../../../../domain/prompt-run/index.js';
import type { PromptRunRoutingMode } from '../../../../../domain/prompt-run/index.js';
import type { PromptRunRouteExecutionHandoff } from './prompt-run-route-execution-handoff.js';
import type { PromptRouteCollaborationSnapshot } from './prompt-run-route-collaboration-readiness.js';
import { PromptRunRouteExecutionReadinessContext } from './prompt-run-route-execution-readiness-context.js';
import {
  createPromptRunRouteExecutionPreparationContext,
  type PromptRunRouteExecutionPreparationContext,
  type PromptRunRouteExecutionPreparationContextInput,
} from './prompt-run-route-execution-preparation-collaborators.js';

export type {
  PromptRunExecutionContextOpener,
  PromptRunRouteExecutionPreparationContext,
  PromptRunRouteExecutionPreparationContextInput,
  PromptRunRouteExecutionReadinessPreparer,
  PromptRunRuntimeClaimSelector,
} from './prompt-run-route-execution-preparation-collaborators.js';

export interface PromptRunRouteExecutionPreparationSnapshot {
  readonly orchestratorRun: OrchestratorRun;
  readonly promptRoute: PromptRouteAnswerTargetSource;
  readonly routeExecutionHandoff: PromptRunRouteExecutionHandoff;
}

export interface PromptRunRouteExecutionPreparationInput {
  readonly client: ChatPromptClientConnectionPort;
  readonly request: SubmitPromptRequest;
  readonly workspacePath?: string;
  readonly requestRef: PromptRunRequestRef;
  readonly routingMode: PromptRunRoutingMode;
  readonly routeCollaboration: PromptRouteCollaborationSnapshot;
}

export class PromptRunRouteExecutionPreparation {
  private constructor(private readonly context: PromptRunRouteExecutionPreparationContext) {}

  static from(
    input: PromptRunRouteExecutionPreparationContextInput,
  ): PromptRunRouteExecutionPreparation {
    return new PromptRunRouteExecutionPreparation(
      createPromptRunRouteExecutionPreparationContext(input),
    );
  }

  async prepare(
    input: PromptRunRouteExecutionPreparationInput,
  ): Promise<PromptRunRouteExecutionPreparationSnapshot> {
    const routedPrompt = input.routeCollaboration.routedPrompt;
    const routeContext = routedPrompt.routeContext();
    const executionContextOpening = await this.context.executionContextOpening.open({
      client: input.client,
      taskRef: input.request.taskRef,
      runtimeArtifact: input.routeCollaboration.runtimeArtifact,
      request: input.request,
      workspacePath: input.workspacePath,
      requestRef: input.requestRef,
      routedPrompt,
      routeContext,
      teamSettings: input.routeCollaboration.teamSettings,
      routingKnowledge: input.routeCollaboration.routingKnowledge,
    });
    const promptRoute = routedPrompt.promptRoute();
    const runtimeClaimBinding = this.context.runtimeClaimSelection.select({
      orchestratorRun: executionContextOpening.orchestratorRun,
      routedPrompt,
      routingMode: input.routingMode,
      routeContext,
      teamSettings: input.routeCollaboration.teamSettings,
      agentRuntimeProfile: input.routeCollaboration.agentRuntimeProfile,
      routingContextSummary: input.routeCollaboration.routingContextSummary,
    });
    this.context.runtimeContextDisclosureShadowObserver?.observe({
      client: input.client,
      runId: runtimeClaimBinding.orchestratorRun.id,
      requestRefId: input.requestRef.id,
      requestSummary: input.request.content,
      workspacePath: input.workspacePath,
      generateStructuredOutput: input.routeCollaboration.generateStructuredOutput,
    });
    const routeExecutionReadiness = PromptRunRouteExecutionReadinessContext.from({
      client: input.client,
      request: input.request,
      requestRef: input.requestRef,
      workspacePath: input.workspacePath,
      routeCollaboration: input.routeCollaboration,
      executionContextOpening,
      runtimeClaimBinding,
      promptRunLookup: this.context.promptRunLookup(),
    });
    const routeExecutionHandoff = this.context.routeExecutionReadiness.prepare(
      routeExecutionReadiness.handoffReadiness(),
    );

    return {
      orchestratorRun: runtimeClaimBinding.orchestratorRun,
      promptRoute,
      routeExecutionHandoff,
    };
  }
}
