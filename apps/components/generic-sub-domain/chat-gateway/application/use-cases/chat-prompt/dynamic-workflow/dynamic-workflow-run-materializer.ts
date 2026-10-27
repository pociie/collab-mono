import type { ChatPromptClientPort } from '../../../ports/client/chat-client-port.js';
import type { OrchestratorRun, SubAgentRun } from '../../../../domain/prompt-run/index.js';
import type {
  MaterializedDynamicWorkflowPlan,
  PrepareDynamicWorkflowExecution,
} from '../../../ports/inbound/chat-runtime-use-case-ports.js';

import type { PromptRunContextRef } from '../../../../domain/prompt-run/index.js';
import {
  PromptRunDynamicWorkflowCompanionContract,
  PromptRunDynamicWorkflowContextReference,
  PromptRunDynamicWorkflowPreparationReadiness,
  PromptRunDynamicWorkflowPrimaryOutput,
} from '../../../../domain/prompt-run/index.js';
import type { DynamicWorkflowRunMaterializationCollaboration } from '../../../ports/outbound/run/run-response-collaboration.js';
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

export interface DynamicWorkflowCompanionExecutionEntry {
  readonly run: SubAgentRun;
  readonly nodeId: string;
  readonly logicalAgentId: string;
  readonly dependsOnRunIds: readonly string[];
  readonly effectClaims: readonly {
    readonly resource: string;
    readonly mode: 'read' | 'write' | 'exclusive';
  }[];
}

export interface DynamicWorkflowCompanionExecutionBatch {
  readonly workflowId: string;
  readonly entries: readonly DynamicWorkflowCompanionExecutionEntry[];
}

export function materializeDynamicWorkflowCompanionRuns(
  input: DynamicWorkflowCompanionMaterializationInput,
): DynamicWorkflowCompanionExecutionBatch {
  const context = createDynamicWorkflowRunMaterializerContext(input);
  const preparation = input.prepareDynamicWorkflowExecution.conduct({
    id: `dynexec-${input.primaryRun.id}`,
    requestRefId: input.requestRefId,
    route: input.route,
    workflow: input.dynamicWorkflow,
    primaryRun: PromptRunDynamicWorkflowPrimaryOutput.from(input.primaryRun).runtimeSummary(),
    contextSeeds: input.contextRefs.map(ref =>
      PromptRunDynamicWorkflowContextReference.from(ref).contextSeed(),
    ),
  });
  const prepared =
    PromptRunDynamicWorkflowPreparationReadiness.from(preparation).preparedWorkflow();
  if (!prepared)
    return { workflowId: input.dynamicWorkflow?.id ?? 'dynamic-workflow-skipped', entries: [] };
  const companionContract = PromptRunDynamicWorkflowCompanionContract.from({
    preparation: prepared,
    primaryRun: input.primaryRun,
    contextRefs: input.contextRefs,
    providerId: input.providerId,
    model: input.model,
  });
  const createdRuns: Array<{
    readonly run: SubAgentRun;
    readonly runPlan: (typeof prepared.companionRunPlans)[number];
  }> = [];

  for (const runPlan of prepared.companionRunPlans) {
    const contract = companionContract.companionRunContract(runPlan);
    let companionRun = input.runs.createSubAgentRun(input.client, input.orchestratorRun, {
      label: contract.label,
      purpose: contract.purpose,
      instruction: contract.instruction,
      contextRefs: contract.contextRefs as readonly PromptRunContextRef[],
      providerId: contract.manifest.providerId,
      model: contract.manifest.model,
      flowId: input.flowId,
    });
    companionRun = context.companionMaterialization.record({
      companionRun,
      contract,
    });
    createdRuns.push({ run: companionRun, runPlan });
  }

  const runIdByNodeId = new Map(createdRuns.map(item => [item.runPlan.nodeId, item.run.id]));

  const materialization = companionContract.materializationSummary({
    orchestratorRunId: input.orchestratorRun.id,
    companionRunIds: createdRuns.map(item => item.run.id),
  });
  input.runs.emitRunTrace(input.client, materialization.trace);

  return {
    workflowId: prepared.materializedWorkflowId,
    entries: createdRuns.map(({ run, runPlan }) => ({
      run,
      nodeId: runPlan.nodeId,
      logicalAgentId: dynamicAgentId(runPlan.dynamicAgent) ?? runPlan.agentId ?? runPlan.nodeId,
      dependsOnRunIds: runPlan.handoff.incomingEdges
        .map(edge => (edge.fromNodeId ? runIdByNodeId.get(edge.fromNodeId) : undefined))
        .filter((runId): runId is string => Boolean(runId)),
      effectClaims: dynamicAgentEffectClaims(runPlan.dynamicAgent),
    })),
  };
}

function dynamicAgentId(value: unknown): string | undefined {
  if (!value || typeof value !== 'object' || !('id' in value)) return undefined;
  return typeof (value as { id?: unknown }).id === 'string'
    ? (value as { id: string }).id
    : undefined;
}

function dynamicAgentEffectClaims(
  value: unknown,
): DynamicWorkflowCompanionExecutionEntry['effectClaims'] {
  if (!value || typeof value !== 'object' || !('runtimeSkills' in value)) return [];
  const skills = (value as { runtimeSkills?: unknown }).runtimeSkills;
  if (!Array.isArray(skills)) return [];
  return skills.flatMap(skill => {
    if (!skill || typeof skill !== 'object' || !('effectClaims' in skill)) return [];
    const claims = (skill as { effectClaims?: unknown }).effectClaims;
    if (!Array.isArray(claims)) return [];
    return claims.flatMap(claim => {
      if (!claim || typeof claim !== 'object') return [];
      const candidate = claim as Record<string, unknown>;
      if (
        typeof candidate.resource !== 'string' ||
        (candidate.mode !== 'read' && candidate.mode !== 'write' && candidate.mode !== 'exclusive')
      )
        return [];
      return [{ resource: candidate.resource, mode: candidate.mode }];
    });
  });
}
