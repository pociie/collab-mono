import type { TeamModelSettings } from '../../../../../domain/prompt-run/index.js';
import type { ChatPromptClientPort } from '../../../../ports/client/chat-client-port.js';
import type { PromptRunRequestRef } from '../../../../../domain/prompt-run/index.js';
import {
  projectPromptRunRouteWorkflowExpectation,
  type PromptRunRouteWorkflowExpectation,
} from '../readiness/prompt-run-route-workflow-expectation.js';
import type { RunQualityProjectedSnapshot } from '../../../../../domain/run-quality/index.js';
import type { RuntimeRouteSession } from '../../../../ports/inbound/chat-runtime-use-case-ports.js';

import type { EvaluateContextSufficiency } from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type { SubmitPromptRequest } from '../../../../ports/inbound/prompt-submission-use-case-ports.js';
import type { WorkspaceWriteAccessEvidence } from '../../../../ports/outbound/workspace/workspace-write-access-resolver.js';
import type { RoutedPromptRequest } from '../../prompt-route/index.js';
import {
  PromptRunRouteCollaborationAvailability,
  type PromptRunAvailableModelExecutionSnapshot as DomainPromptRunAvailableModelExecutionSnapshot,
} from '../../../../../domain/prompt-run/index.js';
import type { PromptRunModelExecutionReadiness } from '../model/prompt-run-model-execution-collaboration.js';
import type { PromptRunRuntimeMaterialReadinessSnapshot } from '../runtime/prompt-run-runtime-material-readiness.js';
import {
  createPromptRunRouteCollaborationReadinessContext,
  type PromptRunRouteCollaborationReadinessContext,
  type PromptRunRouteCollaborationReadinessContextInput,
} from './prompt-run-route-collaboration-readiness-collaborators.js';

export type {
  PromptRunModelPreparer,
  PromptRunRouteCollaborationReadinessContext,
  PromptRunRouteCollaborationReadinessContextInput,
  PromptRunRuntimeMaterialPreparer,
  PromptRunStructuredRoutePreparer,
} from './prompt-run-route-collaboration-readiness-collaborators.js';

type PromptRunAvailableModelExecutionSnapshot =
  DomainPromptRunAvailableModelExecutionSnapshot<PromptRunModelExecutionReadiness> & {
    readonly evaluateContextSufficiency: EvaluateContextSufficiency;
  };

export interface PromptRouteCollaborationSnapshot {
  /** Opaque application-only session identity; never projected into transport or traces. */
  readonly runtimeRouteSession: RuntimeRouteSession;
  readonly routedPrompt: RoutedPromptRequest;
  readonly agentRuntimeProfile: PromptRunRuntimeMaterialReadinessSnapshot['agentRuntimeProfile'];
  readonly runtimeArtifact: PromptRunRuntimeMaterialReadinessSnapshot['runtimeArtifact'];
  readonly artifactReadinessSummary: PromptRunRuntimeMaterialReadinessSnapshot['artifactReadinessSummary'];
  readonly teamSettings: TeamModelSettings;
  readonly routingKnowledge: PromptRunRuntimeMaterialReadinessSnapshot['routingKnowledge'];
  readonly runtimeKnowledgeEvidence: PromptRunRuntimeMaterialReadinessSnapshot['runtimeKnowledgeEvidence'];
  readonly routingContextSummary: PromptRunRuntimeMaterialReadinessSnapshot['routingContextSummary'];
  readonly routeWorkflowExpectation: PromptRunRouteWorkflowExpectation;
  readonly modelAuth: PromptRunAvailableModelExecutionSnapshot['modelAuth'];
  readonly generateAgentReply: PromptRunAvailableModelExecutionSnapshot['generateAgentReply'];
  readonly generateStructuredOutput: PromptRunAvailableModelExecutionSnapshot['generateStructuredOutput'];
  readonly evaluateSufficiency: PromptRunAvailableModelExecutionSnapshot['evaluateContextSufficiency'];
}

export interface PromptRouteCollaborationInput {
  readonly client: ChatPromptClientPort;
  readonly request: SubmitPromptRequest;
  readonly workspaceWriteAccess: WorkspaceWriteAccessEvidence;
  readonly requestRef: PromptRunRequestRef;
  readonly routedPrompt: RoutedPromptRequest;
  readonly routeWorkflowExpectation: PromptRunRouteWorkflowExpectation;
  readonly qualitySnapshot?: RunQualityProjectedSnapshot;
}

export type PromptRouteCollaborationAvailability =
  PromptRunRouteCollaborationAvailability<PromptRouteCollaborationSnapshot>;

export class PromptRunRouteCollaborationReadiness {
  private constructor(private readonly context: PromptRunRouteCollaborationReadinessContext) {}

  static from(
    input: PromptRunRouteCollaborationReadinessContextInput,
  ): PromptRunRouteCollaborationReadiness {
    return new PromptRunRouteCollaborationReadiness(
      createPromptRunRouteCollaborationReadinessContext(input),
    );
  }

  async readiness(
    input: PromptRouteCollaborationInput,
  ): Promise<PromptRouteCollaborationAvailability> {
    return PromptRunRouteCollaborationAvailability.from(await this.prepare(input));
  }

  private async prepare(
    input: PromptRouteCollaborationInput,
  ): Promise<PromptRouteCollaborationSnapshot | undefined> {
    const runtimeMaterial = await this.context.runtimeMaterialReadiness.prepare({
      userId: input.request.userId,
      teamId: input.request.teamId,
      content: input.request.content,
      attachments: input.request.attachments,
      contextRefs: input.request.contextRefs,
      workspaceWriteAccess: input.workspaceWriteAccess,
      taskRef: input.request.taskRef,
      qualitySnapshot: input.qualitySnapshot,
    });
    const runtimeRouteSession = this.context.openRuntimeRouteSession.open();
    let ownershipTransferred = false;
    try {
      const modelExecution = this.context.modelReadiness.prepare({
        client: input.client,
        teamSettings: runtimeMaterial.teamSettings,
        providerId: input.request.providerId,
        model: input.request.model,
        reasoningEffort: input.request.reasoningEffort,
        requestRef: input.requestRef,
        taskRef: input.request.taskRef,
        runtimeRouteSession,
      });
      const availableModelExecution = this.context.resolveAvailableModelExecution(modelExecution);
      const modelExecutionCollaborators = availableModelExecution.execution();
      if (!modelExecutionCollaborators) return undefined;
      const routedPrompt = await this.context.structuredRouteReadiness.prepare({
        routedPrompt: input.routedPrompt,
        generateStructuredOutput: modelExecutionCollaborators.generateStructuredOutput,
        routingContext: runtimeMaterial.routingContext,
        content: input.request.content,
        workspaceWriteAccess: runtimeMaterial.workspaceWriteAccess,
        requestRef: input.requestRef,
        model: input.request.model,
        providerId: input.request.providerId,
      });
      const routeWorkflowExpectation = projectPromptRunRouteWorkflowExpectation({
        contract: routedPrompt.routeContract(),
        workflowRefs: input.routeWorkflowExpectation.workflowRefs,
        findings: input.routeWorkflowExpectation.findings,
      });
      const snapshot = {
        runtimeRouteSession,
        routedPrompt,
        agentRuntimeProfile: runtimeMaterial.agentRuntimeProfile,
        runtimeArtifact: runtimeMaterial.runtimeArtifact,
        artifactReadinessSummary: runtimeMaterial.artifactReadinessSummary,
        teamSettings: runtimeMaterial.teamSettings,
        routingKnowledge: runtimeMaterial.routingKnowledge,
        runtimeKnowledgeEvidence: runtimeMaterial.runtimeKnowledgeEvidence,
        routingContextSummary: runtimeMaterial.routingContextSummary,
        routeWorkflowExpectation,
        modelAuth: modelExecutionCollaborators.modelAuth,
        generateAgentReply: modelExecutionCollaborators.generateAgentReply,
        generateStructuredOutput: modelExecutionCollaborators.generateStructuredOutput,
        evaluateSufficiency: modelExecutionCollaborators.evaluateContextSufficiency,
      } satisfies PromptRouteCollaborationSnapshot;
      ownershipTransferred = true;
      return snapshot;
    } finally {
      if (!ownershipTransferred) this.context.closeRuntimeRouteSession.close(runtimeRouteSession);
    }
  }
}
