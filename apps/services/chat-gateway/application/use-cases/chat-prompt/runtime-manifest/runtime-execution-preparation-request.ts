import type {
  CollabAgentEntry,
} from '../../../../domain/prompt-run/index.js';
import type {
  LocalWorkflowDeclaration,
} from '../../../../domain/prompt-run/index.js';
import type {
  } from '../../../../domain/prompt-run/index.js';
import type {
  SubAgentRun,
  } from '../../../../domain/prompt-run/index.js';
import type {
  ContextRequestIntent,
  DynamicWorkflowAgentCandidate,
  RuntimeExecutionPreparationInput,
  } from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  AgentRuntimeUserProfile,
  HandoffReloadPlan,
  RuntimeWorkflowKnowledgeEvidence,
  SessionContinuationState,
  WorkflowAIToolPolicy,
  } from '../../../ports/outbound/runtime/index.js';
import type {
  PromptRuntimeRoute,
  } from '../../../../domain/prompt-run/index.js';
import type {
  PromptRunContextRef,
  } from '../../../../domain/prompt-run/index.js';
import {
  chatSystemPrompt,
  } from '../prompt-run/prompt-material/prompt-run-prompt-composition.js';
import {
  gatewayReferenceId,
} from '../support/gateway-reference-id.js';

export interface RuntimePreparationRequest {
  readonly providerId?: string;
  readonly model?: string;
  readonly workspacePath?: string;
  readonly toolPolicy: WorkflowAIToolPolicy;
  readonly agentRuntimeProfile?: AgentRuntimeUserProfile;
  readonly claimedAgent?: CollabAgentEntry;
  readonly agentCandidates?: readonly CollabAgentEntry[];
  readonly contextRefs?: readonly PromptRunContextRef[];
  readonly handoffFlow?: LocalWorkflowDeclaration;
  readonly continuationState?: SessionContinuationState;
  readonly handoffReloadPlan?: HandoffReloadPlan;
  readonly runtimeKnowledgeEvidence?: readonly RuntimeWorkflowKnowledgeEvidence[];
  readonly requestRefId?: string;
  readonly route: PromptRuntimeRoute;
  readonly workAreaIds: readonly string[];
  readonly boundFlowIds: readonly string[];
  readonly primaryFlowId: string;
  readonly intent?: ContextRequestIntent;
  readonly userRequest?: string;
}

export type RuntimePreparationIdFactory = (prefix: 'rtprep' | 'manifest') => string;

export function runtimePreparationId(prefix: 'rtprep' | 'manifest'): string {
  return gatewayReferenceId(prefix);
}

export function runtimeExecutionPreparationInput(
  subAgentRun: SubAgentRun,
  request: RuntimePreparationRequest,
  idFor: RuntimePreparationIdFactory = runtimePreparationId,
): RuntimeExecutionPreparationInput {
  const agent = request.claimedAgent?.agent;
  return {
    id: idFor('rtprep'),
    requestRefId: request.requestRefId ?? subAgentRun.orchestratorRunId,
    runId: subAgentRun.id,
    manifestId: idFor('manifest'),
    route: request.route,
    workspacePath: request.workspacePath,
    content: request.userRequest ?? subAgentRun.instruction,
    workAreaIds: request.workAreaIds,
    boundFlowIds: request.boundFlowIds,
    primaryFlowId: request.primaryFlowId,
    providerId: request.providerId,
    model: request.model,
    manifestInstructions: chatSystemPrompt(request.workspacePath),
    agent,
    agentSource: agentSourceFor(request.claimedAgent),
    agentCandidates: dynamicWorkflowAgentCandidates(request.agentCandidates),
    contextRefs: request.contextRefs,
    toolPolicy: request.toolPolicy,
    handoffFlow: request.handoffFlow,
    continuationState: request.continuationState,
    handoffReloadPlan: request.handoffReloadPlan,
    runtimeKnowledgeEvidence: request.runtimeKnowledgeEvidence,
    agentRuntimeProfile: request.agentRuntimeProfile,
    intent: request.intent,
  };
}

function agentSourceFor(
  claimedAgent: CollabAgentEntry | undefined,
): RuntimeExecutionPreparationInput['agentSource'] {
  const agent = claimedAgent?.agent;
  if (!agent) return 'dynamic-fallback';
  return agent.tier === 'personal' ? 'compiled-artifact' : 'team-settings';
}

function dynamicWorkflowAgentCandidates(
  entries: readonly CollabAgentEntry[] | undefined,
): readonly DynamicWorkflowAgentCandidate[] {
  return (entries ?? [])
    .filter(entry => entry.agent.id)
    .map(entry => ({
      id: entry.agent.id,
      name: entry.agent.name,
      tier: entry.agent.tier,
      scope: entry.agent.scope,
      skills: entry.agent.skills,
      mcps: entry.agent.mcps,
      assistantHooks: entry.agent.assistantHooks,
    }));
}
