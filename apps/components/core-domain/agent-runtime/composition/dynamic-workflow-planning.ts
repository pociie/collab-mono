import {
  ContextSufficiencyEvidenceRule,
  DesignReviewKnowledgeRule,
  DomainComplexityEvidenceRule,
  RiskReviewEvidenceRule,
  VerificationEvidenceRule,
  WorkspaceEditPlanningRule,
  createDynamicWorkflowEvidenceCompiler,
} from '../application/dynamic-workflow-evidence-compiler.js';
import {
  DefaultDynamicWorkflowCollaborationPlanningInputAssembler,
  DefaultDynamicWorkflowPlanningMaterialAssembler,
  DynamicWorkflowPlanProjector,
  DynamicWorkflowPlanningSession,
  type PlanDynamicWorkflowDependencies,
} from '../application/dynamic-workflow-planning.js';
import {
  createPlanDynamicWorkflowUseCase,
} from '../application/use-cases/plan-dynamic-workflow-use-case.js';
import type {
  PlanDynamicWorkflow,
} from '../application/ports/inbound/plan-dynamic-workflow.js';
import {
  DynamicWorkflowDecisionPolicy,
  DynamicWorkflowEdgePolicy,
  DynamicWorkflowTriggerPolicy,
} from '../domain/workflow-declaration/index.js';
import {
  ContextScoutRoleNeedPolicy,
  DesignReviewRoleNeedPolicy,
  DomainSpecialistRoleNeedPolicy,
  RiskReviewRoleNeedPolicy,
  VerificationRoleNeedPolicy,
  WorkspaceEditPlanningRoleNeedPolicy,
} from '../domain/confidence/index.js';
import {
  createCollaborationCapabilityMatcher,
  DefaultCollaborationFactory,
  DefaultCollaborationPlanning,
  type CollaborationCapabilityMatcher,
  PrimaryCoveragePolicy,
  RegisteredCoveragePolicy,
  SpawnBudgetPolicy,
} from '../domain/runtime-collaboration/index.js';

export interface PlanDynamicWorkflowCompositionOptions extends Partial<PlanDynamicWorkflowDependencies> {
  readonly capabilityMatcher?: CollaborationCapabilityMatcher;
}

export function createDefaultPlanDynamicWorkflowDependencies(
  overrides: PlanDynamicWorkflowCompositionOptions = {},
): PlanDynamicWorkflowDependencies {
  const capabilityMatcher = overrides.capabilityMatcher ?? createCollaborationCapabilityMatcher();
  const primaryCoveragePolicy = new PrimaryCoveragePolicy();
  const spawnBudgetPolicy = new SpawnBudgetPolicy();
  const registeredCoveragePolicy = new RegisteredCoveragePolicy();
  return {
    evidenceCompiler: overrides.evidenceCompiler ?? createDynamicWorkflowEvidenceCompiler({
      rules: [
        new WorkspaceEditPlanningRule(new WorkspaceEditPlanningRoleNeedPolicy()),
        new RiskReviewEvidenceRule(new RiskReviewRoleNeedPolicy()),
        new VerificationEvidenceRule(new VerificationRoleNeedPolicy()),
        new ContextSufficiencyEvidenceRule(new ContextScoutRoleNeedPolicy()),
        new DomainComplexityEvidenceRule(new DomainSpecialistRoleNeedPolicy()),
        new DesignReviewKnowledgeRule(new DesignReviewRoleNeedPolicy()),
      ],
    }),
    collaborationFactory: overrides.collaborationFactory ?? new DefaultCollaborationFactory(),
    collaborationPlanning: overrides.collaborationPlanning ?? new DefaultCollaborationPlanning(
      capabilityMatcher,
      primaryCoveragePolicy,
      spawnBudgetPolicy,
      registeredCoveragePolicy,
    ),
    collaborationPlanningInputAssembler: overrides.collaborationPlanningInputAssembler
      ?? new DefaultDynamicWorkflowCollaborationPlanningInputAssembler(),
    planProjector: overrides.planProjector ?? new DynamicWorkflowPlanProjector(),
    planningMaterialAssembler: overrides.planningMaterialAssembler
      ?? new DefaultDynamicWorkflowPlanningMaterialAssembler(),
    policy: overrides.policy,
  };
}

export function dynamicWorkflowPlanningSession(
  overrides: PlanDynamicWorkflowCompositionOptions = {},
): DynamicWorkflowPlanningSession {
  return new DynamicWorkflowPlanningSession(
    createDefaultPlanDynamicWorkflowDependencies(overrides),
    {
      triggerPolicy: new DynamicWorkflowTriggerPolicy(),
      decisionPolicy: new DynamicWorkflowDecisionPolicy(),
      edgePolicy: new DynamicWorkflowEdgePolicy(),
    },
  );
}

export function planDynamicWorkflowUseCase(
  overrides: PlanDynamicWorkflowCompositionOptions = {},
): PlanDynamicWorkflow {
  return createPlanDynamicWorkflowUseCase({
    session: dynamicWorkflowPlanningSession(overrides),
  });
}
