import type { WorkflowDefinition, WorkflowStep, AgentKind } from '@collab/feature-conversation/read-model';
import type { MergedWorkflowStep } from '@collab/team-contracts';
import type { WorkAreaRole } from '@collab/feature-agent-runtime/read-model';

const WORK_AREA_TO_AGENT_KIND: Record<WorkAreaRole, AgentKind> = {
  plan:   'spec',
  design: 'design',
  front:  'code',
  back:   'code',
  data:   'qa',
  devops: 'qa',
  review: 'qa',
  doc:    'doc',
};

export function toWorkflowDefinition(
  missionId: string,
  missionTitle: string,
  steps: MergedWorkflowStep[],
): WorkflowDefinition {
  const workflowSteps: WorkflowStep[] = steps.map((step, index) => {
    const agentKind = WORK_AREA_TO_AGENT_KIND[step.agentRole] ?? 'spec';

    // Resolve dependsOn: all non-parallel preceding steps
    const precedingIds = steps
      .slice(0, index)
      .filter(s => !step.parallelWith.includes(s.goalId))
      .map(s => s.goalId);

    return {
      id:              step.goalId,
      agentKind,
      instructions:    step.systemPrompt,
      tools:           [],
      requiredApproval: step.requiresApproval,
      dependsOn:       precedingIds,
    };
  });

  return {
    id:          missionId,
    title:       missionTitle,
    description: `${missionTitle} 미션 워크플로`,
    steps:       workflowSteps,
  };
}
