import type { WorkflowPlan } from '@collab/feature-agent-runtime/read-model';
import type {
  TeamAgentSettingsDto,
  PersonalAgentSettingsDto,
  MergedWorkflowStep,
  WorkflowValidationStatus,
} from '@collab/app-admin';
import { BUILT_IN_WORK_AREAS } from '@collab/feature-agent-runtime/read-model';

interface GoalWorkspaceSummaryDto {
  id: string;
  title: string;
}

function runtimeConnection(
  team: TeamAgentSettingsDto,
  personal: PersonalAgentSettingsDto,
): PersonalAgentSettingsDto['modelAuth'][number] | undefined {
  return personal.modelAuth.find(auth => {
    if (!team.modelProviders.some(provider => provider.id === auth.providerId)) return false;
    return Boolean(
      auth.authenticated ||
      auth.credentialStatus === 'ready' ||
      auth.apiKey ||
      (auth.connectionMethod === 'localHttp' && auth.baseUrl),
    );
  });
}

function providerForModel(team: TeamAgentSettingsDto, model: string): string | undefined {
  return team.modelProviders.find(provider => provider.models.includes(model))?.id;
}

function runPrivateInstruction(goal: GoalWorkspaceSummaryDto, role: string): string {
  return [
    `Run-private dynamic ${role} agent for goal: ${goal.title} (${goal.id}).`,
    'Use the attached mission goal context as the bounded outcome, task, validation, and stop-condition contract.',
    'Do not widen capabilities or effects. Return the result with validation evidence, or report the blocking condition.',
  ].join('\n');
}

export function mergeWorkflow(
  plan: WorkflowPlan,
  goals: GoalWorkspaceSummaryDto[],
  team: TeamAgentSettingsDto,
  personal: PersonalAgentSettingsDto,
): MergedWorkflowStep[] {
  const goalMap = new Map(goals.map(g => [g.id, g]));
  const connectedRuntime = runtimeConnection(team, personal);

  return plan.steps.map(planStep => {
    const goal = goalMap.get(planStep.goalId);
    const entry = team.entries.find(e => e.agent.id === planStep.agentId);
    const policy = entry?.policy;
    const agent = entry?.agent;
    const override = personal.overrides.find(o => o.agentRole === planStep.agentRole);

    const configuredPrompt = [
      agent?.instructions ?? '',
      ...(policy?.allowInstructionAppend && override?.additionalInstructions
        ? [override.additionalInstructions]
        : []),
    ]
      .filter(Boolean)
      .join('\n');

    const fallbackModel = connectedRuntime?.selectedModel ?? team.defaultModel;
    const baseModel = policy?.preferredModel ?? fallbackModel;
    const baseProvider =
      policy?.preferredProvider ??
      (policy?.preferredModel ? providerForModel(team, policy.preferredModel) : undefined) ??
      connectedRuntime?.providerId ??
      providerForModel(team, baseModel) ??
      team.modelProviders[0]?.id ??
      'openai';
    const model =
      policy?.allowModelOverride && override?.preferredModel ? override.preferredModel : baseModel;
    const provider =
      policy?.allowModelOverride && override?.preferredProvider
        ? override.preferredProvider
        : baseProvider;

    const requiresApproval = policy?.requiresApproval ?? planStep.decisionGate === 'confirm';
    const isAdmittedDynamicAgent =
      !entry &&
      (planStep.agentId.startsWith('dynamic-') || planStep.agentId.startsWith('mission-'));
    const systemPrompt =
      configuredPrompt ||
      (plan.source === 'fallback' || isAdmittedDynamicAgent
        ? runPrivateInstruction(
            goal ?? { id: planStep.goalId, title: planStep.goalId },
            planStep.agentRole,
          )
        : '');

    const candidate = {
      goalId: planStep.goalId,
      goalTitle: goal?.title ?? planStep.goalId,
      agentRole: planStep.agentRole,
      agentId: planStep.agentId,
      model,
      provider,
      systemPrompt,
      trigger: (requiresApproval
        ? 'approval_required'
        : planStep.trigger) as MergedWorkflowStep['trigger'],
      requiresApproval,
      maxCoordination: 3,
      parallelWith: [...planStep.parallelWith],
      isModelOverridden: model !== baseModel,
      policySource:
        override?.preferredModel && policy?.allowModelOverride
          ? ('personal' as const)
          : ('team' as const),
    };

    return { ...candidate, validationStatus: validateStep(candidate) };
  });
}

function validateStep(
  step: Omit<MergedWorkflowStep, 'validationStatus'>,
): WorkflowValidationStatus {
  const validRoles = BUILT_IN_WORK_AREAS.map(w => w.id);
  if (!validRoles.includes(step.agentRole)) return 'blocked';
  if (!step.systemPrompt.trim()) return 'blocked';
  if (step.requiresApproval) return 'approval_required';
  return 'approved';
}
