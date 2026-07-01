import {
  improvementAccepted, improvementApplied as markApplied,
  flowSpecAdjusted, flowPolicyAdjusted, flowArtifactsRefreshed,
  instructionOverridden, gateAdded,
  improvementRecorded,
} from '../../domain/index.js';
import type { ImprovementTarget } from '../../domain/index.js';
import type { ApplyImprovement, ApplyImprovementOutcome } from '../ports/inbound/apply-improvement.js';
import type {
  WorkflowQualityProfileRepository,
  HarnessQualityDashboardRepository,
  AgentDefinitionRepository,
  WorkflowDeclarationRepository,
} from '../ports/outbound/repositories.js';
import type { AppliedImprovement } from '../../domain/index.js';
import type { EventPublisher } from '../ports/outbound/event-publisher.js';
import type { WorkflowDeclarationImproved } from '../../domain/events/workflow-declaration-improved.js';

const buildDescription = (target: ImprovementTarget): string => {
  switch (target.kind) {
    case 'workflow_spec':
      return `[${target.declarationId}] spec.${target.field}: ${target.current} → ${target.suggested}`;
    case 'execution_policy':
      return `[${target.declarationId}] policy.${target.field}: ${target.current} → ${target.suggested}`;
    case 'agent_instruction':
      return `[${target.agentId}] instructions 추가: "${target.appendix.slice(0, 40)}…"`;
    case 'quality_gate':
      return `[${target.agentId}] QualityGate(${target.gate.kind}) 추가`;
  }
};

export const createApplyImprovementUseCase = (
  profileRepo: WorkflowQualityProfileRepository,
  dashboardRepo: HarnessQualityDashboardRepository,
  agentRepo: AgentDefinitionRepository,
  declRepo: WorkflowDeclarationRepository,
  eventPublisher?: EventPublisher,
): ApplyImprovement => ({
  conduct({ proposalId }) {
    // 제안이 담긴 프로필 탐색
    const allProfiles = profileRepo.findAll();
    const profile = allProfiles.find(p => p.proposals.some(pr => pr.id === proposalId));
    if (!profile) throw new Error(`Proposal not found: ${proposalId}`);

    const proposal = profile.proposals.find(p => p.id === proposalId)!;
    const settled  = improvementAccepted(proposal);

    const appliedAt = new Date();
    const appliedId = `applied-${proposalId}-${appliedAt.getTime()}`;
    const changeDescription = buildDescription(settled.target);

    const applied: AppliedImprovement = {
      id: appliedId,
      proposalId,
      appliedAt,
      autoApplied: false,
      target: settled.target,
      signalIds: settled.signalIds,
      changeDescription,
      rollbackSnapshot: {},
    };

    // target 종류에 따라 도메인 업데이트
    const target = settled.target;
    let declarationId: string | undefined;
    let goalId: string | undefined;

    if (target.kind === 'workflow_spec') {
      const decl = declRepo.findById(target.declarationId);
      if (!decl) throw new Error(`Declaration not found: ${target.declarationId}`);
      (applied.rollbackSnapshot as { declarationSnapshot: typeof decl }).declarationSnapshot = decl;
      const specPatch = { [target.field]: target.suggested } as never;
      declRepo.save(flowArtifactsRefreshed(flowSpecAdjusted(decl, specPatch)));
      declarationId = decl.id;
      goalId = decl.goalId;
    }

    if (target.kind === 'execution_policy') {
      const decl = declRepo.findById(target.declarationId);
      if (!decl) throw new Error(`Declaration not found: ${target.declarationId}`);
      (applied.rollbackSnapshot as { declarationSnapshot: typeof decl }).declarationSnapshot = decl;
      const policyPatch = { [target.field]: target.suggested } as never;
      declRepo.save(flowArtifactsRefreshed(flowPolicyAdjusted(decl, policyPatch)));
      declarationId = decl.id;
      goalId = decl.goalId;
    }

    if (target.kind === 'agent_instruction') {
      const agent = agentRepo.findById(target.agentId);
      if (!agent) throw new Error(`Agent not found: ${target.agentId}`);
      (applied.rollbackSnapshot as { agentSnapshot: typeof agent }).agentSnapshot = agent;
      const combined = agent.instructions.trim()
        ? `${agent.instructions}\n${target.appendix}`
        : target.appendix;
      agentRepo.save(instructionOverridden(agent, combined));
    }

    if (target.kind === 'quality_gate') {
      const updated = gateAdded(profile, target.gate);
      profileRepo.save(markApplied(updated, proposalId));
    } else {
      profileRepo.save(markApplied(profile, proposalId));
    }

    const dashboard = dashboardRepo.find();
    if (dashboard) {
      dashboardRepo.save(improvementRecorded(dashboard, applied));
    }

    if (eventPublisher && declarationId) {
      const event: WorkflowDeclarationImproved = {
        kind: 'WorkflowDeclarationImproved',
        declarationId,
        goalId,
        changeDescription,
        appliedAt,
      };
      eventPublisher.publish(event);
    }

    return { appliedImprovementId: appliedId } satisfies ApplyImprovementOutcome;
  },
});
