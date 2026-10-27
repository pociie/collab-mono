import type { OrchestratorRun, SubAgentRun } from '../../../../domain/prompt-run/index.js';
import type { MaterializedDynamicWorkflowPlan } from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  RuntimeFilesystemSandboxPolicy,
  WorkflowAIToolPolicy,
} from '../../../ports/outbound/runtime/index.js';
import type { PromptRunContextRef } from '../../../../domain/prompt-run/index.js';
import { handoffPackageIdFromRun } from '../../../../domain/prompt-run/index.js';
import {
  createWorkspaceEditDynamicWorkflowReviewContext,
  type WorkspaceEditDynamicWorkflowReviewContext,
  type WorkspaceEditDynamicWorkflowReviewContextInput,
} from './workspace-edit-dynamic-workflow-review-collaborators.js';
import type { RuntimeRouteSession } from '../../../ports/inbound/chat-runtime-use-case-ports.js';

export type {
  DynamicWorkflowCompanionMaterializer,
  DynamicWorkflowCompanionRunner,
  WorkspaceEditDynamicWorkflowReviewContext,
  WorkspaceEditDynamicWorkflowReviewContextInput,
} from './workspace-edit-dynamic-workflow-review-collaborators.js';

export interface WorkspaceEditDynamicWorkflowReviewResult {
  readonly companionRuns: readonly SubAgentRun[];
  readonly handoffPackageIds: readonly string[];
}

export class WorkspaceEditDynamicWorkflowReview {
  private constructor(private readonly context: WorkspaceEditDynamicWorkflowReviewContext) {}

  static from(
    input: WorkspaceEditDynamicWorkflowReviewContextInput,
  ): WorkspaceEditDynamicWorkflowReview {
    return new WorkspaceEditDynamicWorkflowReview(
      createWorkspaceEditDynamicWorkflowReviewContext(input),
    );
  }

  async conduct(input: {
    readonly orchestratorRun: OrchestratorRun;
    readonly primaryRun: SubAgentRun;
    readonly requestRefId: string;
    readonly dynamicWorkflow?: MaterializedDynamicWorkflowPlan;
    readonly contextRefs: readonly PromptRunContextRef[];
    readonly providerId?: string;
    readonly model?: string;
    readonly flowId: string;
    readonly workspacePath?: string;
    readonly toolPolicy: WorkflowAIToolPolicy;
    readonly runtimeSandbox: RuntimeFilesystemSandboxPolicy;
    readonly reasoningEffort?: 'low' | 'medium' | 'high';
    readonly runtimeRouteSession: RuntimeRouteSession;
  }): Promise<WorkspaceEditDynamicWorkflowReviewResult> {
    const companionBatch = this.context.materializeCompanionRuns({
      prepareDynamicWorkflowExecution: this.context.prepareDynamicWorkflowExecution,
      client: this.context.client,
      runs: this.context.runs,
      orchestratorRun: input.orchestratorRun,
      primaryRun: input.primaryRun,
      requestRefId: input.requestRefId,
      route: 'workspace_edit_plan',
      dynamicWorkflow: input.dynamicWorkflow,
      contextRefs: input.contextRefs,
      providerId: input.providerId,
      model: input.model,
      flowId: input.flowId,
    });
    const companionRuns = companionBatch.entries.map(entry => entry.run);
    const handoffPackageIds = companionRuns
      .map(handoffPackageIdFromRun)
      .filter((id): id is string => Boolean(id));
    await this.context.runCompanions({
      client: this.context.client,
      runs: this.context.runs,
      prepareCompanionAgentTurn: this.context.prepareCompanionAgentTurn,
      prepareDynamicWorkflowExecution: this.context.prepareDynamicWorkflowExecution,
      orchestratorRun: input.orchestratorRun,
      companionBatch,
      workspacePath: input.workspacePath,
      toolPolicy: input.toolPolicy,
      runtimeSandbox: input.runtimeSandbox,
      generateAgentReply: this.context.generateAgentReply,
      reasoningEffort: input.reasoningEffort,
    });
    return {
      companionRuns,
      handoffPackageIds,
    };
  }
}
