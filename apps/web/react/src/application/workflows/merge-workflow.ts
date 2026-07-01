import type { WorkflowPlan } from '@collab/feature-agent-runtime/read-model';
import type {
  TeamAgentSettingsDto,
  PersonalAgentSettingsDto,
  MergedWorkflowStep,
  WorkflowValidationStatus,
} from '@collab/team-contracts';
import { BUILT_IN_WORK_AREAS } from '@collab/feature-agent-runtime/read-model';

interface GoalWorkspaceSummaryDto {
  id: string;
  title: string;
}

export function mergeWorkflow(
  plan: WorkflowPlan,
  goals: GoalWorkspaceSummaryDto[],
  team: TeamAgentSettingsDto,
  personal: PersonalAgentSettingsDto,
): MergedWorkflowStep[] {
  const goalMap = new Map(goals.map(g => [g.id, g]));

  return plan.steps.map(planStep => {
    const goal     = goalMap.get(planStep.goalId);
    const entry    = team.entries.find(e => e.agent.id === planStep.agentId);
    const policy   = entry?.policy;
    const agent    = entry?.agent;
    const override = personal.overrides.find(o => o.agentRole === planStep.agentRole);

    const systemPrompt = [
      agent?.instructions ?? '',
      ...(policy?.allowInstructionAppend && override?.additionalInstructions
        ? [override.additionalInstructions]
        : []),
    ].filter(Boolean).join('\n');

    const baseModel    = policy?.preferredModel ?? team.defaultModel;
    const baseProvider = policy?.preferredProvider ?? team.modelProviders[0]?.id ?? 'openai';
    const model    = policy?.allowModelOverride && override?.preferredModel
                     ? override.preferredModel : baseModel;
    const provider = policy?.allowModelOverride && override?.preferredProvider
                     ? override.preferredProvider : baseProvider;

    const requiresApproval = policy?.requiresApproval ?? planStep.decisionGate === 'confirm';

    const candidate = {
      goalId:           planStep.goalId,
      goalTitle:        goal?.title ?? planStep.goalId,
      agentRole:        planStep.agentRole,
      agentId:          planStep.agentId,
      model,
      provider,
      systemPrompt,
      trigger:          (requiresApproval ? 'approval_required' : planStep.trigger) as MergedWorkflowStep['trigger'],
      requiresApproval,
      maxCoordination:  3,
      parallelWith:     [...planStep.parallelWith],
      isModelOverridden: model !== baseModel,
      policySource:     (override?.preferredModel && policy?.allowModelOverride)
                        ? 'personal' as const : 'team' as const,
    };

    return { ...candidate, validationStatus: validateStep(candidate) };
  });
}

function validateStep(
  step: Omit<MergedWorkflowStep, 'validationStatus'>,
): WorkflowValidationStatus {
  const validRoles = BUILT_IN_WORK_AREAS.map(w => w.id);
  if (!validRoles.includes(step.agentRole)) return 'blocked';
  if (!step.systemPrompt.trim())            return 'blocked';
  if (step.requiresApproval)                return 'approval_required';
  return 'approved';
}
