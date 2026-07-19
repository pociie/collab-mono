import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  MaterializedDynamicWorkflowPlan,
  PrepareDynamicWorkflowExecution,
} from '../../../ports/inbound/chat-runtime-use-case-ports.js';

import type {
  PromptRunContextRef,
} from '../../../../domain/prompt-run/index.js';
import {
  PromptRunDynamicWorkflowCompanionContract,
  PromptRunDynamicWorkflowContextReference,
  PromptRunDynamicWorkflowPreparationReadiness,
  PromptRunDynamicWorkflowPrimaryOutput,
} from '../../../../domain/prompt-run/index.js';
import type {
  DynamicWorkflowRunMaterializationCollaboration,
} from '../../../ports/outbound/run/run-response-collaboration.js';
import {
  createDynamicWorkflowRunMaterializerContext,
  type DynamicWorkflowCompanionMaterializationRecorder,
} from './dynamic-workflow-run-materializer-collaborators.js';

export type {
  DynamicWorkflowCompanionMaterializationRecorder,
  DynamicWorkflowRunMaterializerContext,
  DynamicWorkflowRunMaterializerContextInput,
} from './dynamic-workflow-run-materializer-collaborators.js';

export interface DynamicWorkflowCompanionMaterializationInput {
  readonly prepareDynamicWorkflowExecution: PrepareDynamicWorkflowExecution;
  readonly client: ChatPromptClientPort;
  readonly runs: DynamicWorkflowRunMaterializationCollaboration;
  readonly orchestratorRun: OrchestratorRun;
  readonly primaryRun: SubAgentRun;
  readonly requestRefId: string;
  readonly route: 'status_query' | 'workspace_edit_plan' | 'model_response';
  readonly dynamicWorkflow?: MaterializedDynamicWorkflowPlan;
  readonly contextRefs: readonly PromptRunContextRef[];
  readonly providerId?: string;
  readonly model?: string;
  readonly flowId: string;
  readonly companionMaterialization?: DynamicWorkflowCompanionMaterializationRecorder;
}

export function materializeDynamicWorkflowCompanionRuns(
  input: DynamicWorkflowCompanionMaterializationInput,
): readonly SubAgentRun[] {
  const context = createDynamicWorkflowRunMaterializerContext(input);
  const preparation = input.prepareDynamicWorkflowExecution.conduct({
    id: `dynexec-${input.primaryRun.id}`,
    requestRefId: input.requestRefId,
    route: input.route,
    workflow: input.dynamicWorkflow,
    primaryRun: PromptRunDynamicWorkflowPrimaryOutput.from(input.primaryRun).runtimeSummary(),
    contextSeeds: input.contextRefs.map(ref => PromptRunDynamicWorkflowContextReference.from(ref).contextSeed()),
  });
  const prepared = PromptRunDynamicWorkflowPreparationReadiness
    .from(preparation)
    .preparedWorkflow();
  if (!prepared) return [];
  const companionContract = PromptRunDynamicWorkflowCompanionContract.from({
    preparation: prepared,
    primaryRun: input.primaryRun,
    contextRefs: input.contextRefs,
    providerId: input.providerId,
    model: input.model,
  });
  const createdRuns: SubAgentRun[] = [];

  for (const runPlan of prepared.companionRunPlans) {
    const contract = companionContract.companionRunContract(runPlan);
    let companionRun = input.runs.createSubAgentRun(input.client, input.orchestratorRun, {
      label: contract.label,
      purpose: contract.purpose,
      instruction: contract.instruction,
      contextRefs: contract.contextRefs as readonly PromptRunContextRef[],
      providerId: input.providerId,
      model: input.model,
      flowId: input.flowId,
    });
    companionRun = context.companionMaterialization.record({
      companionRun,
      contract,
    });
    createdRuns.push(companionRun);
  }

  const materialization = companionContract.materializationSummary({
    orchestratorRunId: input.orchestratorRun.id,
    companionRunIds: createdRuns.map(run => run.id),
  });
  input.runs.emitRunTrace(input.client, materialization.trace);

  return createdRuns;
}
