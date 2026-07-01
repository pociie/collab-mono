import type {
  TeamModelSettings,
} from '../../../../domain/prompt-run/index.js';
import type {
  CollabAgentEntry,
} from '../../../../domain/prompt-run/index.js';
import type {
  LocalWorkflowDeclaration,
} from '../../../../domain/prompt-run/index.js';
import type {
  } from '../../../../domain/prompt-run/index.js';
import type {
  PromptRunRequestRef,
  PromptRunTaskRef,
  } from '../../../../domain/prompt-run/index.js';
import type {
  OrchestratorRun,
  SubAgentRun,
  } from '../../../../domain/prompt-run/index.js';
import type {
  WorkspaceEditPlan,
  } from '../../../../domain/prompt-run/index.js';
import type {
  AgentRuntimeUserProfile,
  ChatRuntimeAgentClaim,
  HandoffReloadPlan,
  RuntimeFilesystemSandboxPolicy,
  RuntimeWorkflowKnowledgeEvidence,
  SessionContinuationState,
  WorkflowAIToolPolicy,
  } from '../../../ports/outbound/runtime/index.js';
import type {
  HandoffReloadRequestStore,
} from '../../../ports/outbound/session/handoff-reload-request-store.js';
import type {
  PromptRunContextRef,
  PromptRunPromptFileAttachment,
  PromptRunPromptHistoryEntry,
} from '../../../../domain/prompt-run/index.js';
import type {
  RouteExecutionAuthorityAssessment,
} from '../../../../domain/prompt-run/index.js';
import type {
  PromptRunLookup,
} from '../../../ports/outbound/run/prompt-run-lookup.js';
import type {
  PromptRouteControl,
} from '../prompt-route/index.js';
import type {
  ManifestPreparationResult,
} from '../runtime-manifest/runtime-manifest-preparation.js';
import {
  type WorkspaceEditPlanCreationInput,
} from './workspace-edit-plan-creation.js';
import {
  type WorkspaceEditPreExecutionInterruptionInput,
} from '../pre-execution/workspace-edit-pre-execution-interruption-response.js';
import {
  createWorkspaceEditPlanningPreparationContext,
  type WorkspaceEditPlanningPreparationContext,
  type WorkspaceEditPlanningPreparationContextInput,
} from './workspace-edit-planning-preparation-collaborators.js';
import {
  WorkspaceEditPlanningContext,
} from './workspace-edit-planning-context.js';
import {
  PromptRunPreparedExecutionOutcome,
} from '../../../../domain/prompt-run/index.js';
import {
  PromptRunPreparedExecutionFlow,
} from '../prompt-run/prepared/prompt-run-prepared-execution-flow.js';

export type {
  WorkspaceEditPlanCreator,
  WorkspaceEditPlanningPreparationContext,
  WorkspaceEditPlanningPreparationContextInput,
  WorkspaceEditPlanningRouteControlNegotiator,
  WorkspaceEditPlanningRunOpener,
  WorkspaceEditPreExecutionInterruptionPublisher,
  WorkspaceEditRuntimePreparer,
} from './workspace-edit-planning-preparation-collaborators.js';

type WorkspaceEditPreExecutionInterruption = WorkspaceEditPreExecutionInterruptionInput['interruption'];

export type WorkspaceEditPlanningPreparationResult =
  | {
      readonly ok: true;
      readonly subAgentRun: SubAgentRun;
      readonly plan: WorkspaceEditPlan;
      readonly prepared: ManifestPreparationResult;
    }
  | {
      readonly ok: false;
      readonly reason: 'pre_execution_interruption';
      readonly subAgentRun: SubAgentRun;
    };

export interface WorkspaceEditPlanningPreparationInput {
  readonly orchestratorRun: OrchestratorRun;
  readonly requestRef: PromptRunRequestRef;
  readonly taskRef?: PromptRunTaskRef;
  readonly content: string;
  readonly workspacePath: string;
  readonly history: readonly PromptRunPromptHistoryEntry[];
  readonly contextRefs: readonly PromptRunContextRef[];
  readonly attachments?: readonly PromptRunPromptFileAttachment[];
  readonly runtimeClaim: ChatRuntimeAgentClaim<CollabAgentEntry>;
  readonly providerId?: string;
  readonly model?: string;
  readonly reasoningEffort?: 'low' | 'medium' | 'high';
  readonly primaryFlowId: string;
  readonly routeControl: PromptRouteControl;
  readonly routeExecutionAuthority: RouteExecutionAuthorityAssessment;
  readonly promptRunLookup: PromptRunLookup;
  readonly runtimeSandbox: RuntimeFilesystemSandboxPolicy;
  readonly toolPolicy: WorkflowAIToolPolicy;
  readonly agentRuntimeProfile?: AgentRuntimeUserProfile;
  readonly teamSettings: TeamModelSettings;
  readonly handoffFlow?: LocalWorkflowDeclaration;
  readonly continuationState?: SessionContinuationState;
  readonly handoffReloadPlan?: HandoffReloadPlan;
  readonly runtimeKnowledgeEvidence?: readonly RuntimeWorkflowKnowledgeEvidence[];
}

export class WorkspaceEditPlanningPreparation {
  private constructor(private readonly context: WorkspaceEditPlanningPreparationContext) {}

  static from(input: WorkspaceEditPlanningPreparationContextInput): WorkspaceEditPlanningPreparation {
    return new WorkspaceEditPlanningPreparation(
      createWorkspaceEditPlanningPreparationContext(input),
    );
  }

  async prepare(input: WorkspaceEditPlanningPreparationInput): Promise<WorkspaceEditPlanningPreparationResult> {
    const planning = WorkspaceEditPlanningContext.from(input);
    const preparedExecution = await PromptRunPreparedExecutionFlow.from({
      runOpening: this.context.runOpening,
      runtimePreparation: this.context.runtimePreparation,
      preExecutionInterruptionResponse: this.context.preExecutionInterruptionResponse,
      preparedExecution: {
        execute: (planCreationInput: WorkspaceEditPlanCreationInput) =>
          this.context.planCreation.create(planCreationInput),
      },
      afterRunOpening: subAgentRun => {
        this.context.routeControlNegotiation.open(
          planning.routeControlNegotiationInput(subAgentRun),
        );
      },
    }).execute({
      runOpeningInput: () => planning.runOpeningInput(),
      runtimePreparationInput: (subAgentRun: SubAgentRun) =>
        planning.runtimePreparationInput(subAgentRun),
      preExecutionInterruptionInput: (
        subAgentRun: SubAgentRun,
        interruption: WorkspaceEditPreExecutionInterruption,
      ) => planning.preExecutionInterruptionInput(subAgentRun, interruption),
      preparedExecutionInput: (subAgentRun: SubAgentRun) =>
        planning.planCreationInput(subAgentRun),
    });

    const outcome = PromptRunPreparedExecutionOutcome.from(preparedExecution);
    const interruption = outcome.preExecutionInterruption();
    if (interruption) {
      return {
        ok: false,
        reason: 'pre_execution_interruption',
        subAgentRun: interruption.subAgentRun,
      };
    }

    const ready = outcome.readyExecution();
    if (!ready) {
      throw new Error('Workspace edit planning did not produce a prepared execution result.');
    }
    return {
      ok: true,
      subAgentRun: ready.output.subAgentRun,
      plan: ready.output.plan,
      prepared: ready.prepared,
    };
  }
}
