import type {
  PromptRunRequestRef,
  PromptRunTaskRef,
} from '../../../../domain/prompt-run/index.js';
import type {
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  WorkspaceEditPlan,
} from '../../../../domain/prompt-run/index.js';
import type {
  RuntimeFilesystemSandboxPolicy,
} from '../../../ports/outbound/runtime/index.js';
import type {
  PromptRunContextRef,
  PromptRunPromptFileAttachment,
  PromptRunPromptHistoryEntry,
} from '../../../../domain/prompt-run/index.js';
import type {
  RouteExecutionAuthorityAssessment,
} from '../../../../domain/prompt-run/index.js';
import {
  createWorkspaceEditPlanCreationContext,
  type WorkspaceEditPlanCreationContext,
  type WorkspaceEditPlanCreationContextInput,
} from './workspace-edit-plan-creation-collaborators.js';
import type {
  PromptRunLookup,
} from '../../../ports/outbound/run/prompt-run-lookup.js';

export type {
  WorkspaceEditPlanCreationContext,
  WorkspaceEditPlanCreationContextInput,
  WorkspaceEditPlanGenerator,
} from './workspace-edit-plan-creation-collaborators.js';

export interface WorkspaceEditPlanCreationResult {
  readonly plan: WorkspaceEditPlan;
  readonly subAgentRun: SubAgentRun;
}

export interface WorkspaceEditPlanCreationInput {
  readonly subAgentRun: SubAgentRun;
  readonly requestRef: PromptRunRequestRef;
  readonly taskRef?: PromptRunTaskRef;
  readonly content: string;
  readonly workspacePath: string;
  readonly history: readonly PromptRunPromptHistoryEntry[];
  readonly contextRefs: readonly PromptRunContextRef[];
  readonly attachments?: readonly PromptRunPromptFileAttachment[];
  readonly promptRunLookup: PromptRunLookup;
  readonly claimedAgentInstructions?: string;
  readonly model?: string;
  readonly providerId?: string;
  readonly runtimeSandbox: RuntimeFilesystemSandboxPolicy;
  readonly routeExecutionAuthority: RouteExecutionAuthorityAssessment;
}

export class WorkspaceEditPlanCreation {
  private constructor(private readonly context: WorkspaceEditPlanCreationContext) {}

  static from(input: WorkspaceEditPlanCreationContextInput): WorkspaceEditPlanCreation {
    return new WorkspaceEditPlanCreation(
      createWorkspaceEditPlanCreationContext(input),
    );
  }

  async create(input: WorkspaceEditPlanCreationInput): Promise<WorkspaceEditPlanCreationResult> {
    return this.context.generatePlan({
      client: this.context.client,
      clientPublisher: this.context.clientPublisher,
      runs: this.context.runs,
      generateStructuredOutput: this.context.generateStructuredOutput,
      subAgentRun: input.subAgentRun,
      requestRef: input.requestRef,
      taskRef: input.taskRef,
      content: input.content,
      workspacePath: input.workspacePath,
      history: input.history,
      contextRefs: input.contextRefs,
      attachments: input.attachments,
      promptRunLookup: input.promptRunLookup,
      claimedAgentInstructions: input.claimedAgentInstructions,
      model: input.model,
      providerId: input.providerId,
      runtimeSandbox: input.runtimeSandbox,
      routeExecutionAuthority: input.routeExecutionAuthority,
    });
  }
}
