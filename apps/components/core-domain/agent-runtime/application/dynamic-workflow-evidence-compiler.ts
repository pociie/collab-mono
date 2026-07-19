import type {
  DynamicWorkflowRoleNeed,
  RuntimeTaskProfile,
} from '../domain/confidence/index.js';
import type { ExecutionConfidenceReport } from '../domain/confidence/index.js';
import {
  DynamicWorkflowRoleNeedPortfolio,
  DynamicWorkflowRoleNeedPolicyThresholds,
  RuntimeWorkflowNeedEvidenceMaterial,
} from '../domain/confidence/index.js';
import type {
  ContextScoutRoleNeedPolicyInput,
  DesignReviewRoleNeedPolicyInput,
  DynamicWorkflowRoleNeedPolicyThresholdSnapshot,
  DomainSpecialistRoleNeedPolicyInput,
  RiskReviewRoleNeedPolicyInput,
  VerificationRoleNeedPolicyInput,
  WorkspaceEditPlanningRoleNeedPolicyInput,
} from '../domain/confidence/index.js';
import type {
  ContextInspectionReport,
} from './ports/inbound/inspect-context.js';
import {
  RuntimeOutputEvidence,
  type RuntimeOutputContractSnapshot,
} from '../domain/runtime-session/index.js';
import {
  RuntimeContextRecoveryEvidence,
} from '../domain/context-package/index.js';
import {
  type ChatRuntimeRouteRequirement,
  chatRuntimeRouteOf,
  type ChatRuntimeRoute,
} from './chat-runtime-policy.js';

export interface DynamicWorkflowEvidenceCompiler {
  compile(input: DynamicWorkflowEvidenceInput): readonly DynamicWorkflowRoleNeed[];
}

export interface DynamicWorkflowEvidenceInput {
  readonly route: ChatRuntimeRoute;
  readonly confidence: ExecutionConfidenceReport;
  readonly outputContract: Pick<RuntimeOutputContractSnapshot, 'kind' | 'requiresVerification'>;
  readonly inspection?: ContextInspectionReport;
  readonly runtimeTaskProfile?: RuntimeTaskProfile;
  readonly workflowEvidence?: RuntimeWorkflowNeedEvidenceMaterial;
}

export interface DynamicWorkflowEvidencePolicy extends DynamicWorkflowRoleNeedPolicyThresholdSnapshot {}

export interface DynamicWorkflowEvidenceRule {
  evaluate(input: DynamicWorkflowEvidenceInput, policy: DynamicWorkflowEvidencePolicy): readonly DynamicWorkflowRoleNeed[];
}

export interface DynamicWorkflowRoleNeedAssessor<TInput> {
  assess(input: TInput): DynamicWorkflowRoleNeedPortfolio;
}

export interface DynamicWorkflowEvidenceInputAssembly {
  assemble(input: DynamicWorkflowEvidenceInput): DynamicWorkflowEvidenceInput;
}

export class DefaultDynamicWorkflowEvidenceInputAssembler
implements DynamicWorkflowEvidenceInputAssembly {
  assemble(input: DynamicWorkflowEvidenceInput): DynamicWorkflowEvidenceInput {
    return DynamicWorkflowEvidenceMaterial.from(input).ruleInput();
  }
}

export interface DynamicWorkflowRouteRequirementSource {
  requirementFor(input: Pick<DynamicWorkflowEvidenceInput, 'route'>): ChatRuntimeRouteRequirement;
}

export class ChatRuntimeDynamicWorkflowRouteRequirementSource
implements DynamicWorkflowRouteRequirementSource {
  requirementFor(input: Pick<DynamicWorkflowEvidenceInput, 'route'>): ChatRuntimeRouteRequirement {
    return chatRuntimeRouteOf(input.route).requirement();
  }
}

export interface CreateDynamicWorkflowEvidenceCompilerInput {
  readonly policy?: Partial<DynamicWorkflowEvidencePolicy>;
  readonly rules: readonly DynamicWorkflowEvidenceRule[];
  readonly evidenceInputAssembler?: DynamicWorkflowEvidenceInputAssembly;
}

class DynamicWorkflowEvidenceRuleSet {
  private constructor(private readonly rules: readonly DynamicWorkflowEvidenceRule[]) {}

  static from(rules: readonly DynamicWorkflowEvidenceRule[]): DynamicWorkflowEvidenceRuleSet {
    return new DynamicWorkflowEvidenceRuleSet([...rules]);
  }

  roleNeeds(
    input: DynamicWorkflowEvidenceInput,
    policy: DynamicWorkflowEvidencePolicy,
  ): readonly DynamicWorkflowRoleNeed[] {
    return DynamicWorkflowRoleNeedPortfolio.fromSources(
      this.rules.map(rule => ({
        needs: rule.evaluate(input, policy),
      })),
    ).needs();
  }
}

class DynamicWorkflowEvidenceMaterial {
  private constructor(private readonly input: DynamicWorkflowEvidenceInput) {}

  static from(input: DynamicWorkflowEvidenceInput): DynamicWorkflowEvidenceMaterial {
    return new DynamicWorkflowEvidenceMaterial(input);
  }

  ruleInput(): DynamicWorkflowEvidenceInput {
    return {
      ...this.input,
      workflowEvidence: this.workflowEvidence(),
    };
  }

  workflowEvidence(): RuntimeWorkflowNeedEvidenceMaterial {
    return RuntimeWorkflowNeedEvidenceMaterial.fromOptional({
      material: this.input.workflowEvidence,
      source: {
        confidence: this.input.confidence,
        runtimeTaskProfile: this.input.runtimeTaskProfile,
      },
    });
  }
}

class DynamicWorkflowEvidenceRuleMaterial {
  private constructor(private readonly input: DynamicWorkflowEvidenceInput) {}

  static from(input: DynamicWorkflowEvidenceInput): DynamicWorkflowEvidenceRuleMaterial {
    return new DynamicWorkflowEvidenceRuleMaterial(input);
  }

  outputEvidence(): RuntimeOutputEvidence {
    return RuntimeOutputEvidence.fromContract(this.input.outputContract);
  }

  workflowEvidence(): RuntimeWorkflowNeedEvidenceMaterial {
    return DynamicWorkflowEvidenceMaterial.from(this.input).workflowEvidence();
  }

  contextRecovery(): RuntimeContextRecoveryEvidence {
    return RuntimeContextRecoveryEvidence.fromInspection(this.input.inspection);
  }
}

export class WorkspaceEditPlanningRule implements DynamicWorkflowEvidenceRule {
  constructor(
    private readonly policyEngine: DynamicWorkflowRoleNeedAssessor<WorkspaceEditPlanningRoleNeedPolicyInput>,
    private readonly routeRequirementSource: DynamicWorkflowRouteRequirementSource =
      new ChatRuntimeDynamicWorkflowRouteRequirementSource(),
  ) {}

  evaluate(input: DynamicWorkflowEvidenceInput): readonly DynamicWorkflowRoleNeed[] {
    const material = DynamicWorkflowEvidenceRuleMaterial.from(input);
    const routeRequirement = this.routeRequirementSource.requirementFor(input);
    const planningNeed = material.outputEvidence().workspaceEditPlanningNeed(routeRequirement);
    return this.policyEngine.assess({
      planningNeed,
    }).needs();
  }
}

export class RiskReviewEvidenceRule implements DynamicWorkflowEvidenceRule {
  constructor(
    private readonly policyEngine: DynamicWorkflowRoleNeedAssessor<RiskReviewRoleNeedPolicyInput>,
  ) {}

  evaluate(input: DynamicWorkflowEvidenceInput, policy: DynamicWorkflowEvidencePolicy): readonly DynamicWorkflowRoleNeed[] {
    const material = DynamicWorkflowEvidenceRuleMaterial.from(input);
    return this.policyEngine.assess({
      evidence: material.workflowEvidence().needEvidence(),
      riskReviewScore: policy.riskReviewScore,
      requiredRiskReviewScore: policy.requiredRiskReviewScore,
      knowledgeRoleConfidence: policy.knowledgeRoleConfidence,
    }).needs();
  }
}

export class VerificationEvidenceRule implements DynamicWorkflowEvidenceRule {
  constructor(
    private readonly policyEngine: DynamicWorkflowRoleNeedAssessor<VerificationRoleNeedPolicyInput>,
    private readonly routeRequirementSource: DynamicWorkflowRouteRequirementSource =
      new ChatRuntimeDynamicWorkflowRouteRequirementSource(),
  ) {}

  evaluate(input: DynamicWorkflowEvidenceInput, policy: DynamicWorkflowEvidencePolicy): readonly DynamicWorkflowRoleNeed[] {
    const material = DynamicWorkflowEvidenceRuleMaterial.from(input);
    const routeRequirement = this.routeRequirementSource.requirementFor(input);
    const outputVerificationEvidence = material.outputEvidence().verificationEvidence();
    return this.policyEngine.assess({
      evidence: material.workflowEvidence().needEvidence(),
      verificationScore: policy.verificationScore,
      requiredVerificationScore: policy.requiredVerificationScore,
      knowledgeRoleConfidence: policy.knowledgeRoleConfidence,
      outputVerification: outputVerificationEvidence,
      workspaceEditRoute: routeRequirement,
    }).needs();
  }
}

export class ContextSufficiencyEvidenceRule implements DynamicWorkflowEvidenceRule {
  constructor(
    private readonly policyEngine: DynamicWorkflowRoleNeedAssessor<ContextScoutRoleNeedPolicyInput>,
  ) {}

  evaluate(input: DynamicWorkflowEvidenceInput, policy: DynamicWorkflowEvidencePolicy): readonly DynamicWorkflowRoleNeed[] {
    const material = DynamicWorkflowEvidenceRuleMaterial.from(input);
    return this.policyEngine.assess({
      evidence: material.workflowEvidence().needEvidence(),
      contextSufficiencyScore: policy.contextSufficiencyScore,
      contextRecovery: material.contextRecovery(),
    }).needs();
  }
}

export class DomainComplexityEvidenceRule implements DynamicWorkflowEvidenceRule {
  constructor(
    private readonly policyEngine: DynamicWorkflowRoleNeedAssessor<DomainSpecialistRoleNeedPolicyInput>,
  ) {}

  evaluate(input: DynamicWorkflowEvidenceInput, policy: DynamicWorkflowEvidencePolicy): readonly DynamicWorkflowRoleNeed[] {
    const material = DynamicWorkflowEvidenceRuleMaterial.from(input);
    return this.policyEngine.assess({
      evidence: material.workflowEvidence().needEvidence(),
      domainComplexityScore: policy.domainComplexityScore,
      requiredDomainComplexityScore: policy.requiredDomainComplexityScore,
    }).needs();
  }
}

export class DesignReviewKnowledgeRule implements DynamicWorkflowEvidenceRule {
  constructor(
    private readonly policyEngine: DynamicWorkflowRoleNeedAssessor<DesignReviewRoleNeedPolicyInput>,
  ) {}

  evaluate(input: DynamicWorkflowEvidenceInput, policy: DynamicWorkflowEvidencePolicy): readonly DynamicWorkflowRoleNeed[] {
    const material = DynamicWorkflowEvidenceRuleMaterial.from(input);
    return this.policyEngine.assess({
      evidence: material.workflowEvidence().needEvidence(),
      knowledgeRoleConfidence: policy.knowledgeRoleConfidence,
    }).needs();
  }
}

export function createDynamicWorkflowEvidenceCompiler(
  options: CreateDynamicWorkflowEvidenceCompilerInput,
): DynamicWorkflowEvidenceCompiler {
  const policy = DynamicWorkflowRoleNeedPolicyThresholds.from(options.policy).snapshot();
  const rules = DynamicWorkflowEvidenceRuleSet.from(options.rules);
  const evidenceInputAssembler = options.evidenceInputAssembler ??
    new DefaultDynamicWorkflowEvidenceInputAssembler();
  return {
    compile(input) {
      const evidenceInput = evidenceInputAssembler.assemble(input);
      return rules.roleNeeds(evidenceInput, policy);
    },
  };
}
