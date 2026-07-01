import type {
  OrchestratorRun,
} from '../../../../../domain/prompt-run/index.js';
import {
  type PromptRunContextReadinessInput,
  type PromptRunContextReadinessSnapshot,
} from './prompt-run-context-readiness.js';
import {
  type PromptRunOrchestratorRunOpeningInput,
} from '../orchestrator/prompt-run-orchestrator-run-opening.js';
import {
  createPromptRunExecutionContextOpeningContext,
  type PromptRunExecutionContextOpeningContext,
  type PromptRunExecutionContextOpeningContextInput,
} from './prompt-run-execution-context-opening-collaborators.js';

export type {
  PromptRunContextPreparer,
  PromptRunExecutionContextOpeningContext,
  PromptRunExecutionContextOpeningContextInput,
  PromptRunOrchestratorOpener,
} from './prompt-run-execution-context-opening-collaborators.js';

export interface PromptRunExecutionContextOpeningSnapshot {
  readonly orchestratorRun: OrchestratorRun;
  readonly contextRefs: PromptRunContextReadinessSnapshot['contextRefs'];
  readonly continuationState: PromptRunContextReadinessSnapshot['continuationState'];
  readonly handoffReloadPlan: PromptRunContextReadinessSnapshot['handoffReload']['plan'];
}

export interface PromptRunExecutionContextOpeningInput {
  readonly request: PromptRunContextReadinessInput['request'];
  readonly workspacePath?: PromptRunContextReadinessInput['workspacePath'];
  readonly requestRef: PromptRunContextReadinessInput['requestRef'];
  readonly routeContext: PromptRunContextReadinessInput['routeContext'];
  readonly teamSettings: PromptRunContextReadinessInput['teamSettings'];
  readonly routingKnowledge: PromptRunContextReadinessInput['routingKnowledge'];
  readonly routedPrompt: PromptRunOrchestratorRunOpeningInput['routedPrompt'];
  readonly client: PromptRunOrchestratorRunOpeningInput['client'];
  readonly taskRef?: PromptRunOrchestratorRunOpeningInput['taskRef'];
  readonly runtimeArtifact: PromptRunOrchestratorRunOpeningInput['runtimeArtifact'];
}

export class PromptRunExecutionContextOpening {
  private constructor(private readonly context: PromptRunExecutionContextOpeningContext) {}

  static from(input: PromptRunExecutionContextOpeningContextInput): PromptRunExecutionContextOpening {
    return new PromptRunExecutionContextOpening(
      createPromptRunExecutionContextOpeningContext(input),
    );
  }

  async open(input: PromptRunExecutionContextOpeningInput): Promise<PromptRunExecutionContextOpeningSnapshot> {
    const contextReadiness = await this.context.contextReadiness.prepare({
      request: input.request,
      workspacePath: input.workspacePath,
      requestRef: input.requestRef,
      routedPrompt: input.routedPrompt,
      routeContext: input.routeContext,
      teamSettings: input.teamSettings,
      routingKnowledge: input.routingKnowledge,
    });
    const opening = this.context.orchestratorOpening.open({
      client: input.client,
      requestRef: input.requestRef,
      taskRef: input.taskRef,
      content: input.request.content,
      contextRefs: contextReadiness.contextRefs,
      persist: contextReadiness.persist,
      routedPrompt: input.routedPrompt,
      routeContext: input.routeContext,
      continuationState: contextReadiness.continuationState,
      contextAssembly: contextReadiness.contextAssembly,
      runtimeArtifact: input.runtimeArtifact,
      compactedKinds: contextReadiness.compactedKinds,
    });
    return {
      orchestratorRun: opening.orchestratorRun,
      contextRefs: contextReadiness.contextRefs,
      continuationState: contextReadiness.continuationState,
      handoffReloadPlan: contextReadiness.handoffReload.plan,
    };
  }
}
