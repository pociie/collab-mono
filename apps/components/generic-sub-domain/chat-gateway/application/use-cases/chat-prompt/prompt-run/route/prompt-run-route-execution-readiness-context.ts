import type { ChatPromptClientConnectionPort } from '../../../../ports/client/chat-client-port.js';
import type { PromptRunRequestRef } from '../../../../../domain/prompt-run/index.js';

import type { SubmitPromptRequest } from '../../../../ports/inbound/prompt-submission-use-case-ports.js';
import type { PromptRunExecutionContextOpeningSnapshot } from '../context/prompt-run-execution-context-opening.js';
import type { PromptRouteCollaborationSnapshot } from './prompt-run-route-collaboration-readiness.js';
import type { PromptRunRouteExecutionReadinessInput } from './prompt-run-route-execution-readiness.js';
import type { PromptRunRuntimeClaimBindingResult } from '../runtime/prompt-run-runtime-claim-binding.js';

export class PromptRunRouteExecutionReadinessContext {
  private constructor(
    private readonly input: {
      readonly client: ChatPromptClientConnectionPort;
      readonly request: SubmitPromptRequest;
      readonly workspacePath?: string;
      readonly requestRef: PromptRunRequestRef;
      readonly routeCollaboration: PromptRouteCollaborationSnapshot;
      readonly executionContextOpening: PromptRunExecutionContextOpeningSnapshot;
      readonly runtimeClaimBinding: PromptRunRuntimeClaimBindingResult;
      readonly promptRunLookup: PromptRunRouteExecutionReadinessInput['promptRunLookup'];
    },
  ) {}

  static from(input: {
    readonly client: ChatPromptClientConnectionPort;
    readonly request: SubmitPromptRequest;
    readonly workspacePath?: string;
    readonly requestRef: PromptRunRequestRef;
    readonly routeCollaboration: PromptRouteCollaborationSnapshot;
    readonly executionContextOpening: PromptRunExecutionContextOpeningSnapshot;
    readonly runtimeClaimBinding: PromptRunRuntimeClaimBindingResult;
    readonly promptRunLookup: PromptRunRouteExecutionReadinessInput['promptRunLookup'];
  }): PromptRunRouteExecutionReadinessContext {
    return new PromptRunRouteExecutionReadinessContext(input);
  }

  handoffReadiness(): PromptRunRouteExecutionReadinessInput {
    const routedPrompt = this.input.routeCollaboration.routedPrompt;
    const { runtimeClaim, primaryFlowId, handoffFlow } = this.input.runtimeClaimBinding.readiness;

    return {
      client: this.input.client,
      request: this.input.request,
      modelAuth: this.input.routeCollaboration.modelAuth,
      requestRef: this.input.requestRef,
      orchestratorRun: this.input.runtimeClaimBinding.orchestratorRun,
      primaryFlowId,
      contextRefs: this.input.executionContextOpening.contextRefs,
      workspacePath: this.input.workspacePath,
      agentRuntimeProfile: this.input.routeCollaboration.agentRuntimeProfile,
      runtimeClaim,
      teamSettings: this.input.routeCollaboration.teamSettings,
      handoffFlow,
      continuationState: this.input.executionContextOpening.continuationState,
      handoffReloadPlan: this.input.executionContextOpening.handoffReloadPlan,
      runtimeKnowledgeEvidence: this.input.routeCollaboration.runtimeKnowledgeEvidence,
      routeWorkflowExpectation: this.input.routeCollaboration.routeWorkflowExpectation,
      executionScope: routedPrompt.executionScope(),
      evaluateSufficiency: this.input.routeCollaboration.evaluateSufficiency,
      generateAgentReply: this.input.routeCollaboration.generateAgentReply,
      generateStructuredOutput: this.input.routeCollaboration.generateStructuredOutput,
      promptRunLookup: this.input.promptRunLookup,
      routeControl: routedPrompt.routeControl(),
      routeExecutionAuthority: routedPrompt.routeExecutionAuthority(),
      runtimeRouteSession: this.input.routeCollaboration.runtimeRouteSession,
    };
  }
}
