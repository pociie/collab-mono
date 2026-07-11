import type {
  DynamicWorkflowDecision,
  DynamicWorkflowPlan,
  DynamicWorkflowTrigger,
  PlanDynamicWorkflowInput,
} from './ports/inbound/plan-dynamic-workflow.js';
import {
  type DynamicWorkflowEvidenceCompiler,
} from './dynamic-workflow-evidence-compiler.js';
import {
  DynamicWorkflowDecisionPolicy,
  DynamicWorkflowEdgePolicy,
  DynamicWorkflowArchitectureSelection,
  DynamicWorkflowPlanDraft,
  type DynamicWorkflowPlanDraftInput,
  DynamicWorkflowPlanningPolicyMaterial,
  DynamicWorkflowSkillPackagePlanningDecision,
  DynamicWorkflowSpawnBudget,
  DynamicWorkflowTriggerPolicy,
  type DynamicWorkflowPlanningPolicy,
} from '../domain/workflow-declaration/index.js';
import {
  RuntimeExecutionPlan,
} from '../domain/runtime-session/index.js';
import {
  ExecutionConfidenceOutcome,
  type DynamicWorkflowRoleNeed,
} from '../domain/confidence/index.js';
import {
  type Collaboration,
  type CollaborationFactory,
  type CollaborationPlanningInput,
  type CollaborationPlanning,
} from '../domain/runtime-collaboration/index.js';

export {
  DynamicWorkflowDecisionPolicy,
  DynamicWorkflowEdgePolicy,
  DynamicWorkflowSpawnBudget,
  DynamicWorkflowTriggerPolicy,
};
export type {
  DynamicWorkflowPlanningPolicy,
};

export interface PlanDynamicWorkflowDependencies {
  readonly evidenceCompiler: DynamicWorkflowEvidenceCompiler;
  readonly collaborationFactory: CollaborationFactory;
  readonly collaborationPlanning: CollaborationPlanning;
  readonly collaborationPlanningInputAssembler: DynamicWorkflowCollaborationPlanningInputAssembly;
  readonly planProjector: DynamicWorkflowPlanProjection;
  readonly planningMaterialAssembler: DynamicWorkflowPlanningMaterialAssembly;
  readonly policy?: Partial<DynamicWorkflowPlanningPolicy>;
}

export interface DynamicWorkflowPlanningPolicies {
  readonly triggerPolicy: DynamicWorkflowTriggerPolicy;
  readonly decisionPolicy: DynamicWorkflowDecisionPolicy;
  readonly edgePolicy: DynamicWorkflowEdgePolicy;
}

export interface DynamicWorkflowPlanProjection {
  project(input: {
    readonly request: PlanDynamicWorkflowInput;
    readonly collaboration: Collaboration;
    readonly trigger: DynamicWorkflowTrigger;
    readonly decision: DynamicWorkflowDecision;
    readonly spawnBudget: DynamicWorkflowSpawnBudget;
  }): DynamicWorkflowPlan;
}

export interface DynamicWorkflowPlanDraftInputAssembly {
  assemble(input: {
    readonly request: PlanDynamicWorkflowInput;
    readonly collaboration: Collaboration;
    readonly trigger: DynamicWorkflowTrigger;
    readonly decision: DynamicWorkflowDecision;
    readonly spawnBudget: DynamicWorkflowSpawnBudget;
  }): DynamicWorkflowPlanDraftInput;
}

export class DefaultDynamicWorkflowPlanDraftInputAssembler
implements DynamicWorkflowPlanDraftInputAssembly {
  assemble(input: {
    readonly request: PlanDynamicWorkflowInput;
    readonly collaboration: Collaboration;
    readonly trigger: DynamicWorkflowTrigger;
    readonly decision: DynamicWorkflowDecision;
    readonly spawnBudget: DynamicWorkflowSpawnBudget;
  }): DynamicWorkflowPlanDraftInput {
    const material = input.collaboration.workflowPlanMaterial();
    return {
      id: input.request.id,
      trigger: input.trigger,
      decision: input.decision,
      workflowNodes: material.workflowNodes(),
      nodes: material.nodes(),
      edges: material.edges(),
      rejectedOptions: material.rejectedOptionItems(),
      spawnBudget: input.spawnBudget,
      confidence: ExecutionConfidenceOutcome.from(input.request.confidence),
      architecture: DynamicWorkflowArchitectureSelection.fromPhaseRequirements({
        phaseRequirements: input.request.phaseRequirements,
        spawnBudget: input.spawnBudget,
      })?.snapshot(),
      skillPackagePlanning: DynamicWorkflowSkillPackagePlanningDecision.fromSkillRefs(
        skillRefsFromPlanningRequest(input.request),
      )?.snapshot(),
    };
  }
}

function skillRefsFromPlanningRequest(
  request: PlanDynamicWorkflowInput,
): NonNullable<PlanDynamicWorkflowInput['availableAgents'][number]['skillRefs']> {
  const skillRefs = request.availableAgents.flatMap(agent => agent.skillRefs ?? []);
  if (request.primaryAgent?.skillRefs?.length) {
    skillRefs.push(...request.primaryAgent.skillRefs);
  }
  return skillRefs;
}

export class DynamicWorkflowPlanProjector implements DynamicWorkflowPlanProjection {
  constructor(
    private readonly draftInputAssembler: DynamicWorkflowPlanDraftInputAssembly =
      new DefaultDynamicWorkflowPlanDraftInputAssembler(),
  ) {}

  project(input: {
    readonly request: PlanDynamicWorkflowInput;
    readonly collaboration: Collaboration;
    readonly trigger: DynamicWorkflowTrigger;
    readonly decision: DynamicWorkflowDecision;
    readonly spawnBudget: DynamicWorkflowSpawnBudget;
  }): DynamicWorkflowPlan {
    return DynamicWorkflowPlanDraft.from(this.draftInputAssembler.assemble(input)).snapshot();
  }
}

export interface DynamicWorkflowPlanningMaterial {
  spawnBudget(): DynamicWorkflowSpawnBudget;
  confidenceOutcome(): ExecutionConfidenceOutcome;
  runtimeExecution(): RuntimeExecutionPlan;
  roleNeeds(): readonly DynamicWorkflowRoleNeed[];
}

export interface DynamicWorkflowCollaborationPlanningInputAssembly {
  assemble(input: {
    readonly request: PlanDynamicWorkflowInput;
    readonly material: DynamicWorkflowPlanningMaterial;
    readonly collaboration: Collaboration;
    readonly policy: DynamicWorkflowPlanningPolicy;
  }): CollaborationPlanningInput;
}

export class DefaultDynamicWorkflowCollaborationPlanningInputAssembler
implements DynamicWorkflowCollaborationPlanningInputAssembly {
  assemble(input: {
    readonly request: PlanDynamicWorkflowInput;
    readonly material: DynamicWorkflowPlanningMaterial;
    readonly collaboration: Collaboration;
    readonly policy: DynamicWorkflowPlanningPolicy;
  }): CollaborationPlanningInput {
    const spawnBudget = input.material.spawnBudget();
    return {
      collaboration: input.collaboration,
      needs: input.material.roleNeeds(),
      availableAgents: input.request.availableAgents,
      primaryAgent: input.request.primaryAgent,
      primaryExpectedOutput: input.material.runtimeExecution().outputRequirement().workflowExpectedOutput(),
      spawnBudget: {
        limit: spawnBudget.value(),
        maxCompanionNodes: spawnBudget.maxCompanionNodes(),
      },
      policy: input.policy,
    };
  }
}

export interface DynamicWorkflowPlanningMaterialAssembly {
  assemble(input: {
    readonly request: PlanDynamicWorkflowInput;
    readonly evidenceCompiler: DynamicWorkflowEvidenceCompiler;
  }): DynamicWorkflowPlanningMaterial;
}

export class DefaultDynamicWorkflowPlanningMaterialAssembler
implements DynamicWorkflowPlanningMaterialAssembly {
  assemble(input: {
    readonly request: PlanDynamicWorkflowInput;
    readonly evidenceCompiler: DynamicWorkflowEvidenceCompiler;
  }): DynamicWorkflowPlanningMaterial {
    return DefaultDynamicWorkflowPlanningMaterial.from(input);
  }
}

class DefaultDynamicWorkflowPlanningMaterial implements DynamicWorkflowPlanningMaterial {
  private constructor(
    private readonly spawnBudgetValue: DynamicWorkflowSpawnBudget,
    private readonly confidenceOutcomeValue: ExecutionConfidenceOutcome,
    private readonly runtimeExecutionValue: RuntimeExecutionPlan,
    private readonly roleNeedsValue: readonly DynamicWorkflowRoleNeed[],
  ) {}

  static from(input: {
    readonly request: PlanDynamicWorkflowInput;
    readonly evidenceCompiler: DynamicWorkflowEvidenceCompiler;
  }): DefaultDynamicWorkflowPlanningMaterial {
    return new DefaultDynamicWorkflowPlanningMaterial(
      DynamicWorkflowSpawnBudget.from(input.request),
      ExecutionConfidenceOutcome.from(input.request.confidence),
      RuntimeExecutionPlan.fromSnapshot(input.request.assemblyPlan.runtimeExecution),
      input.evidenceCompiler.compile({
        route: input.request.assemblyPlan.route,
        confidence: input.request.confidence,
        outputContract: input.request.assemblyPlan.outputContract,
        inspection: input.request.inspection,
        runtimeTaskProfile: input.request.runtimeTaskProfile,
      }),
    );
  }

  spawnBudget(): DynamicWorkflowSpawnBudget {
    return this.spawnBudgetValue;
  }

  confidenceOutcome(): ExecutionConfidenceOutcome {
    return this.confidenceOutcomeValue;
  }

  runtimeExecution(): RuntimeExecutionPlan {
    return this.runtimeExecutionValue;
  }

  roleNeeds(): readonly DynamicWorkflowRoleNeed[] {
    return this.roleNeedsValue.map(need => ({
      ...need,
      evidenceIds: [...need.evidenceIds],
      requiredCapabilities: [...need.requiredCapabilities],
      requiredContextKinds: [...need.requiredContextKinds],
    }));
  }
}

export class DynamicWorkflowPlanningSession {
  private readonly policy: DynamicWorkflowPlanningPolicy;

  constructor(
    private readonly dependencies: PlanDynamicWorkflowDependencies,
    private readonly policies: DynamicWorkflowPlanningPolicies,
  ) {
    this.policy = DynamicWorkflowPlanningPolicyMaterial.from(dependencies.policy).snapshot();
  }

  plan(input: PlanDynamicWorkflowInput): DynamicWorkflowPlan {
    const material = this.dependencies.planningMaterialAssembler.assemble({
      request: input,
      evidenceCompiler: this.dependencies.evidenceCompiler,
    });
    const collaboration = this.dependencies.collaborationFactory.create({ id: input.id });
    this.dependencies.collaborationPlanning.plan(this.dependencies.collaborationPlanningInputAssembler.assemble({
      request: input,
      material,
      collaboration,
      policy: this.policy,
    }));

    collaboration.planHandoffsWith(this.policies.edgePolicy);
    const choice = this.policies.decisionPolicy.choiceForCollaboration({
      workflowNodes: collaboration.workflowNodes(),
      rejectedOptions: collaboration.rejectedOptions(),
      confidenceDecision: material.confidenceOutcome(),
    });

    return this.dependencies.planProjector.project({
      request: input,
      collaboration,
      trigger: this.policies.triggerPolicy.triggerFor({
        confidence: material.confidenceOutcome(),
        assemblyPlan: input.assemblyPlan,
      }),
      decision: choice.decision(),
      spawnBudget: material.spawnBudget(),
    });
  }
}
