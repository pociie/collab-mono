import type {
  ConfidenceDimensionScore,
} from './confidence-dimension.js';
import type {
  ExecutionConfidenceReport,
} from './execution-confidence.js';
import {
  ExecutionConfidenceEvidence,
  type ExecutionConfidenceEvidenceSnapshot,
} from './execution-confidence.js';

export type RuntimeActionAuthority =
  | 'read_only'
  | 'plan_only'
  | 'write_after_approval'
  | 'write_granted';

export interface RuntimeActionAuthorityGrantInput {
  readonly workspaceEdit?: string;
  readonly requiresVerification: boolean;
}

export class RuntimeActionAuthorityGrant {
  private constructor(private readonly value: RuntimeActionAuthority) {}

  static from(input: RuntimeActionAuthorityGrantInput): RuntimeActionAuthorityGrant {
    if (input.workspaceEdit === 'allowed') {
      return new RuntimeActionAuthorityGrant('write_granted');
    }

    if (input.workspaceEdit === 'proposalOnly') {
      return new RuntimeActionAuthorityGrant('write_after_approval');
    }

    if (input.requiresVerification) {
      return new RuntimeActionAuthorityGrant('plan_only');
    }

    return new RuntimeActionAuthorityGrant('read_only');
  }

  authority(): RuntimeActionAuthority {
    return this.value;
  }

  grantsWorkspaceWrite(): boolean {
    return this.value === 'write_granted';
  }

  requiresWorkspaceApproval(): boolean {
    return this.value === 'write_after_approval';
  }

  limitsToPlanning(): boolean {
    return this.value === 'plan_only';
  }
}

export interface RuntimeToolRiskProfile {
  readonly workspaceWriteAllowed: boolean;
  readonly workspaceProposalRequired: boolean;
  readonly shellAllowed: boolean;
  readonly providerNativeToolsAllowed: boolean;
  readonly approvalRequiredCapabilities: readonly string[];
}

export interface RuntimeToolPolicySource {
  readonly workspaceEdit?: string;
  readonly shellCommand?: string;
  readonly providerNativeTools?: string;
}

export interface RuntimeToolPolicyRiskInput {
  readonly toolPolicy: RuntimeToolPolicySource;
  readonly approvalDemand: RuntimeApprovalDemand;
}

export class RuntimeToolPolicyRisk {
  private constructor(private readonly value: RuntimeToolRiskProfile) {}

  static from(input: RuntimeToolPolicyRiskInput): RuntimeToolPolicyRisk {
    return new RuntimeToolPolicyRisk({
      workspaceWriteAllowed: input.toolPolicy.workspaceEdit === 'allowed',
      workspaceProposalRequired: input.toolPolicy.workspaceEdit === 'proposalOnly',
      shellAllowed: input.toolPolicy.shellCommand === 'allowed',
      providerNativeToolsAllowed: input.toolPolicy.providerNativeTools === 'allowed',
      approvalRequiredCapabilities: input.approvalDemand.capabilityRefs(),
    });
  }

  profile(): RuntimeToolRiskProfile {
    return {
      ...this.value,
      approvalRequiredCapabilities: [...this.value.approvalRequiredCapabilities],
    };
  }

  allowsWorkspaceWrite(): boolean {
    return this.value.workspaceWriteAllowed;
  }

  requiresWorkspaceProposal(): boolean {
    return this.value.workspaceProposalRequired;
  }

  allowsShell(): boolean {
    return this.value.shellAllowed;
  }

  allowsProviderNativeTools(): boolean {
    return this.value.providerNativeToolsAllowed;
  }
}

export interface RuntimeContextRiskProfile {
  readonly inspectionStatus?: 'sufficient' | 'warning' | 'insufficient';
  readonly missingContextCount: number;
  readonly riskyContextCount: number;
  readonly misplacedContextCount: number;
  readonly handoffReloadRequired: boolean;
}

export interface RuntimeVerificationEvidence {
  readonly hasTests: boolean;
  readonly hasDiff: boolean;
  readonly hasOutputContract: boolean;
  readonly hasReviewCriteria: boolean;
  readonly requiresVerification: boolean;
}

export type DynamicWorkflowRole =
  | 'implementation_planner'
  | 'risk_reviewer'
  | 'test_planner'
  | 'design_reviewer'
  | 'context_scout'
  | 'domain_specialist';

export interface RuntimeWorkflowKnowledgeEvidence {
  readonly id: string;
  readonly source: 'lightrag' | 'local_manifest' | 'handoff' | 'quality_observation';
  readonly supportsRoleNeeds: readonly DynamicWorkflowRole[];
  readonly supportsCapabilities: readonly string[];
  readonly requiredContextKinds: readonly string[];
  readonly riskSignals: readonly string[];
  readonly verificationSignals: readonly string[];
  readonly confidence: number;
  readonly summary: string;
}

function cloneKnowledgeEvidence(
  evidence: RuntimeWorkflowKnowledgeEvidence,
): RuntimeWorkflowKnowledgeEvidence {
  return {
    id: evidence.id,
    source: evidence.source,
    supportsRoleNeeds: [...evidence.supportsRoleNeeds],
    supportsCapabilities: [...evidence.supportsCapabilities],
    requiredContextKinds: [...evidence.requiredContextKinds],
    riskSignals: [...evidence.riskSignals],
    verificationSignals: [...evidence.verificationSignals],
    confidence: evidence.confidence,
    summary: evidence.summary,
  };
}

export class WorkflowKnowledgeEvidenceSet {
  private constructor(private readonly evidenceValue: readonly RuntimeWorkflowKnowledgeEvidence[]) {}

  static from(
    evidence?: readonly RuntimeWorkflowKnowledgeEvidence[],
  ): WorkflowKnowledgeEvidenceSet {
    return new WorkflowKnowledgeEvidenceSet((evidence ?? []).map(cloneKnowledgeEvidence));
  }

  evidence(): readonly RuntimeWorkflowKnowledgeEvidence[] {
    return this.evidenceValue.map(cloneKnowledgeEvidence);
  }

  preparationEvidence(): readonly RuntimeWorkflowKnowledgeEvidence[] {
    return this.evidence();
  }

  empty(): boolean {
    return this.evidenceValue.length === 0;
  }
}

export interface RuntimeKnowledgeSignalsSnapshot {
  readonly evidenceCount: number;
  readonly riskEvidenceIds: readonly string[];
  readonly verificationEvidenceIds: readonly string[];
  readonly riskSignalCount: number;
  readonly verificationSignalCount: number;
  readonly hasRiskSignals: boolean;
  readonly hasVerificationSignals: boolean;
}

export class RuntimeKnowledgeSignals {
  private constructor(private readonly value: RuntimeKnowledgeSignalsSnapshot) {}

  static from(evidence: readonly RuntimeWorkflowKnowledgeEvidence[]): RuntimeKnowledgeSignals {
    const signalSet = RuntimeKnowledgeEvidenceSignalSet.from(evidence);

    return new RuntimeKnowledgeSignals({
      evidenceCount: signalSet.evidenceCount(),
      riskEvidenceIds: signalSet.riskEvidenceIds(),
      verificationEvidenceIds: signalSet.verificationEvidenceIds(),
      riskSignalCount: signalSet.riskSignalCount(),
      verificationSignalCount: signalSet.verificationSignalCount(),
      hasRiskSignals: signalSet.hasRiskSignals(),
      hasVerificationSignals: signalSet.hasVerificationSignals(),
    });
  }

  evidenceCount(): number {
    return this.value.evidenceCount;
  }

  riskEvidenceIds(): readonly string[] {
    return [...this.value.riskEvidenceIds];
  }

  verificationEvidenceIds(): readonly string[] {
    return [...this.value.verificationEvidenceIds];
  }

  riskSignalCount(): number {
    return this.value.riskSignalCount;
  }

  verificationSignalCount(): number {
    return this.value.verificationSignalCount;
  }

  hasRiskSignals(): boolean {
    return this.value.hasRiskSignals;
  }

  hasVerificationSignals(): boolean {
    return this.value.hasVerificationSignals;
  }

  snapshot(): RuntimeKnowledgeSignalsSnapshot {
    return {
      evidenceCount: this.value.evidenceCount,
      riskEvidenceIds: [...this.value.riskEvidenceIds],
      verificationEvidenceIds: [...this.value.verificationEvidenceIds],
      riskSignalCount: this.value.riskSignalCount,
      verificationSignalCount: this.value.verificationSignalCount,
      hasRiskSignals: this.value.hasRiskSignals,
      hasVerificationSignals: this.value.hasVerificationSignals,
    };
  }
}

class RuntimeKnowledgeEvidenceSignalSet {
  private constructor(private readonly evidenceValue: readonly RuntimeWorkflowKnowledgeEvidence[]) {}

  static from(evidence: readonly RuntimeWorkflowKnowledgeEvidence[]): RuntimeKnowledgeEvidenceSignalSet {
    return new RuntimeKnowledgeEvidenceSignalSet(evidence.map(cloneKnowledgeEvidence));
  }

  evidenceCount(): number {
    return this.evidenceValue.length;
  }

  riskEvidenceIds(): readonly string[] {
    return this.evidenceWithRiskSignals().map(evidence => evidence.id);
  }

  verificationEvidenceIds(): readonly string[] {
    return this.evidenceWithVerificationSignals().map(evidence => evidence.id);
  }

  riskSignalCount(): number {
    return this.evidenceValue.reduce((count, item) => count + item.riskSignals.length, 0);
  }

  verificationSignalCount(): number {
    return this.evidenceValue.reduce((count, item) => count + item.verificationSignals.length, 0);
  }

  hasRiskSignals(): boolean {
    return this.riskSignalCount() > 0;
  }

  hasVerificationSignals(): boolean {
    return this.verificationSignalCount() > 0;
  }

  private evidenceWithRiskSignals(): readonly RuntimeWorkflowKnowledgeEvidence[] {
    return this.evidenceValue.filter(item => item.riskSignals.length > 0);
  }

  private evidenceWithVerificationSignals(): readonly RuntimeWorkflowKnowledgeEvidence[] {
    return this.evidenceValue.filter(item => item.verificationSignals.length > 0);
  }
}

export interface RuntimeKnowledgeRoleSupportSnapshot {
  readonly role: DynamicWorkflowRole;
  readonly minimumConfidence: number;
  readonly matchingEvidenceIds: readonly string[];
  readonly matchingEvidenceCount: number;
  readonly supported: boolean;
}

export class RuntimeKnowledgeRoleSupport {
  private constructor(private readonly value: RuntimeKnowledgeRoleSupportSnapshot) {}

  static from(input: {
    readonly evidence: readonly RuntimeWorkflowKnowledgeEvidence[];
    readonly role: DynamicWorkflowRole;
    readonly minimumConfidence: number;
  }): RuntimeKnowledgeRoleSupport {
    const roleEvidence = RuntimeKnowledgeRoleEvidenceSet.from(input);
    const matchingEvidenceIds = roleEvidence.matchingEvidenceIds();

    return new RuntimeKnowledgeRoleSupport({
      role: input.role,
      minimumConfidence: input.minimumConfidence,
      matchingEvidenceIds,
      matchingEvidenceCount: matchingEvidenceIds.length,
      supported: matchingEvidenceIds.length > 0,
    });
  }

  role(): DynamicWorkflowRole {
    return this.value.role;
  }

  minimumConfidence(): number {
    return this.value.minimumConfidence;
  }

  matchingEvidenceIds(): readonly string[] {
    return [...this.value.matchingEvidenceIds];
  }

  matchingEvidenceCount(): number {
    return this.value.matchingEvidenceCount;
  }

  supported(): boolean {
    return this.value.supported;
  }

  snapshot(): RuntimeKnowledgeRoleSupportSnapshot {
    return {
      role: this.value.role,
      minimumConfidence: this.value.minimumConfidence,
      matchingEvidenceIds: [...this.value.matchingEvidenceIds],
      matchingEvidenceCount: this.value.matchingEvidenceCount,
      supported: this.value.supported,
    };
  }

}

class RuntimeKnowledgeRoleEvidenceSet {
  private constructor(
    private readonly evidenceValue: readonly RuntimeWorkflowKnowledgeEvidence[],
    private readonly roleValue: DynamicWorkflowRole,
    private readonly minimumConfidenceValue: number,
  ) {}

  static from(input: {
    readonly evidence: readonly RuntimeWorkflowKnowledgeEvidence[];
    readonly role: DynamicWorkflowRole;
    readonly minimumConfidence: number;
  }): RuntimeKnowledgeRoleEvidenceSet {
    return new RuntimeKnowledgeRoleEvidenceSet(
      input.evidence.map(cloneKnowledgeEvidence),
      input.role,
      input.minimumConfidence,
    );
  }

  matchingEvidenceIds(): readonly string[] {
    return this.matchingEvidence().map(evidence => evidence.id);
  }

  private matchingEvidence(): readonly RuntimeWorkflowKnowledgeEvidence[] {
    return this.evidenceValue.filter(evidence => this.supportsRole(evidence));
  }

  private supportsRole(evidence: RuntimeWorkflowKnowledgeEvidence): boolean {
    return evidence.supportsRoleNeeds.includes(this.roleValue) &&
      evidence.confidence >= this.minimumConfidenceValue;
  }
}

export interface RuntimeContextRequirementSnapshot {
  readonly requiredContextKinds: readonly string[];
  readonly count: number;
}

export interface ContextLoadRequirementSource {
  readonly kind: string;
  readonly required?: boolean;
}

export interface RequiredContextLoadKindsSnapshot {
  readonly requiredContextKinds: readonly string[];
  readonly count: number;
}

export class RequiredContextLoadKinds {
  private constructor(private readonly value: RequiredContextLoadKindsSnapshot) {}

  static from(loads?: readonly ContextLoadRequirementSource[]): RequiredContextLoadKinds {
    const loadSet = RequiredContextLoadSet.from(loads);
    const requiredContextKinds = loadSet.requiredContextKinds();

    return new RequiredContextLoadKinds({
      requiredContextKinds,
      count: requiredContextKinds.length,
    });
  }

  asRequirement(): RuntimeContextRequirement {
    return RuntimeContextRequirement.from(this.value.requiredContextKinds);
  }

  requiredContextKinds(): readonly string[] {
    return [...this.value.requiredContextKinds];
  }

  count(): number {
    return this.value.count;
  }

  empty(): boolean {
    return this.value.count === 0;
  }

  snapshot(): RequiredContextLoadKindsSnapshot {
    return {
      requiredContextKinds: this.requiredContextKinds(),
      count: this.value.count,
    };
  }

}

class RequiredContextLoadSet {
  private constructor(private readonly loadsValue: readonly ContextLoadRequirementSource[]) {}

  static from(loads?: readonly ContextLoadRequirementSource[]): RequiredContextLoadSet {
    return new RequiredContextLoadSet((loads ?? []).map(load => ({ ...load })));
  }

  requiredContextKinds(): readonly string[] {
    return unique(this.requiredLoads().map(load => load.kind));
  }

  private requiredLoads(): readonly ContextLoadRequirementSource[] {
    return this.loadsValue.filter(load => load.required === true);
  }
}

export class RuntimeContextRequirement {
  private constructor(private readonly value: RuntimeContextRequirementSnapshot) {}

  static from(requiredContextKinds: readonly string[]): RuntimeContextRequirement {
    const kinds = unique(requiredContextKinds);
    return new RuntimeContextRequirement({
      requiredContextKinds: kinds,
      count: kinds.length,
    });
  }

  requiredContextKinds(): readonly string[] {
    return [...this.value.requiredContextKinds];
  }

  count(): number {
    return this.value.count;
  }

  hasRequirements(): boolean {
    return this.value.count > 0;
  }

  requiredContextKindsOr(fallback: readonly string[]): readonly string[] {
    return this.hasRequirements()
      ? this.requiredContextKinds()
      : [...fallback];
  }

  snapshot(): RuntimeContextRequirementSnapshot {
    return {
      requiredContextKinds: [...this.value.requiredContextKinds],
      count: this.value.count,
    };
  }
}

export interface HandoffCarryoverNeedSnapshot {
  readonly status?: string;
  readonly requiresReload: boolean;
}

export class HandoffCarryoverNeed {
  private constructor(private readonly value: HandoffCarryoverNeedSnapshot) {}

  static fromStatus(status: string | undefined): HandoffCarryoverNeed {
    return new HandoffCarryoverNeed({
      status,
      requiresReload: status === 'needs_context' || status === 'needs_approval',
    });
  }

  requiresReload(): boolean {
    return this.value.requiresReload;
  }

  snapshot(): HandoffCarryoverNeedSnapshot {
    return { ...this.value };
  }
}

export interface RuntimeApprovalDemandSnapshot {
  readonly capabilityRefs: readonly string[];
  readonly count: number;
}

export interface RuntimeApprovalDemandSourceSetSnapshot {
  readonly toolCapabilityRefs: readonly string[];
  readonly mcpCapabilityRefs: readonly string[];
  readonly assistantHookCapabilityRefs: readonly string[];
  readonly capabilityRefs: readonly string[];
}

export interface RuntimeApprovalDemandSourceSetInput {
  readonly toolLoads?: readonly {
    readonly capability?: string;
    readonly status?: string;
  }[];
  readonly mcpLoads?: readonly {
    readonly name: string;
    readonly status?: string;
  }[];
  readonly assistantHookLoads?: readonly {
    readonly name: string;
    readonly status?: string;
  }[];
}

export class RuntimeApprovalDemandSourceSet {
  private constructor(
    private readonly toolCapabilityRefValues: readonly string[],
    private readonly mcpCapabilityRefValues: readonly string[],
    private readonly assistantHookCapabilityRefValues: readonly string[],
  ) {}

  static from(input: RuntimeApprovalDemandSourceSetInput): RuntimeApprovalDemandSourceSet {
    const sources = RuntimeApprovalDemandSources.from(input);
    return new RuntimeApprovalDemandSourceSet(
      sources.toolCapabilityRefs(),
      sources.mcpCapabilityRefs(),
      sources.assistantHookCapabilityRefs(),
    );
  }

  capabilityRefs(): readonly string[] {
    return [
      ...this.toolCapabilityRefs(),
      ...this.mcpCapabilityRefs(),
      ...this.assistantHookCapabilityRefs(),
    ];
  }

  toolCapabilityRefs(): readonly string[] {
    return [...this.toolCapabilityRefValues];
  }

  mcpCapabilityRefs(): readonly string[] {
    return [...this.mcpCapabilityRefValues];
  }

  assistantHookCapabilityRefs(): readonly string[] {
    return [...this.assistantHookCapabilityRefValues];
  }

  snapshot(): RuntimeApprovalDemandSourceSetSnapshot {
    return {
      toolCapabilityRefs: this.toolCapabilityRefs(),
      mcpCapabilityRefs: this.mcpCapabilityRefs(),
      assistantHookCapabilityRefs: this.assistantHookCapabilityRefs(),
      capabilityRefs: this.capabilityRefs(),
    };
  }

}

class RuntimeApprovalDemandSources {
  private constructor(private readonly inputValue: RuntimeApprovalDemandSourceSetInput) {}

  static from(input: RuntimeApprovalDemandSourceSetInput): RuntimeApprovalDemandSources {
    return new RuntimeApprovalDemandSources({
      toolLoads: (input.toolLoads ?? []).map(load => ({ ...load })),
      mcpLoads: (input.mcpLoads ?? []).map(load => ({ ...load })),
      assistantHookLoads: (input.assistantHookLoads ?? []).map(load => ({ ...load })),
    });
  }

  toolCapabilityRefs(): readonly string[] {
    return (this.inputValue.toolLoads ?? [])
      .filter(load => this.requiresApproval(load.status))
      .flatMap(load => load.capability ? [load.capability] : []);
  }

  mcpCapabilityRefs(): readonly string[] {
    return (this.inputValue.mcpLoads ?? [])
      .filter(load => this.requiresApproval(load.status))
      .map(load => `mcp:${load.name}`);
  }

  assistantHookCapabilityRefs(): readonly string[] {
    return (this.inputValue.assistantHookLoads ?? [])
      .filter(load => this.requiresApproval(load.status))
      .map(load => `assistant_hook:${load.name}`);
  }

  private requiresApproval(status: string | undefined): boolean {
    return status === 'requires_approval';
  }
}

export class RuntimeApprovalDemand {
  private constructor(private readonly value: RuntimeApprovalDemandSnapshot) {}

  static from(input: RuntimeApprovalDemandSourceSetInput): RuntimeApprovalDemand {
    const sourceSet = RuntimeApprovalDemandSourceSet.from(input);
    const capabilityRefs = sourceSet.capabilityRefs();
    return new RuntimeApprovalDemand({
      capabilityRefs,
      count: capabilityRefs.length,
    });
  }

  capabilityRefs(): readonly string[] {
    return [...this.value.capabilityRefs];
  }

  count(): number {
    return this.value.count;
  }

  hasApprovalDemand(): boolean {
    return this.value.count > 0;
  }

  snapshot(): RuntimeApprovalDemandSnapshot {
    return {
      capabilityRefs: [...this.value.capabilityRefs],
      count: this.value.count,
    };
  }
}

export interface RuntimeTaskProfile {
  readonly routeKind: string;
  readonly outputKind: string;
  readonly actionAuthority: RuntimeActionAuthority;
  readonly requiredCapabilities: readonly string[];
  readonly requiredContextKinds: readonly string[];
  readonly toolRisk: RuntimeToolRiskProfile;
  readonly contextRisk: RuntimeContextRiskProfile;
  readonly verification: RuntimeVerificationEvidence;
  readonly capabilityCoverage?: AgentCapabilityCoverageReport;
  readonly knowledgeEvidence: readonly RuntimeWorkflowKnowledgeEvidence[];
}

export interface RuntimeCapabilityDemandSnapshot {
  readonly requiredCapabilities: readonly string[];
  readonly count: number;
}

export interface RuntimeRouteCapabilityRequirementSource {
  requiredCapabilities(): readonly string[];
}

export class RuntimeRouteCapabilityRequirement {
  private constructor(private readonly requiredCapabilitiesValue: readonly string[]) {}

  static from(input?: {
    readonly routeRequirement?: RuntimeRouteCapabilityRequirementSource;
    readonly requiredCapabilities?: readonly string[];
  }): RuntimeRouteCapabilityRequirement {
    return new RuntimeRouteCapabilityRequirement(unique([
      ...(input?.routeRequirement?.requiredCapabilities() ?? []),
      ...(input?.requiredCapabilities ?? []),
    ]));
  }

  requiredCapabilities(): readonly string[] {
    return [...this.requiredCapabilitiesValue];
  }

  empty(): boolean {
    return this.requiredCapabilitiesValue.length === 0;
  }

  snapshot(): RuntimeCapabilityDemandSnapshot {
    return {
      requiredCapabilities: this.requiredCapabilities(),
      count: this.requiredCapabilitiesValue.length,
    };
  }
}

export class RuntimeCapabilityDemand {
  private constructor(private readonly value: RuntimeCapabilityDemandSnapshot) {}

  static from(requiredCapabilities: readonly string[]): RuntimeCapabilityDemand {
    const capabilities = unique(requiredCapabilities);
    return new RuntimeCapabilityDemand({
      requiredCapabilities: capabilities,
      count: capabilities.length,
    });
  }

  requiredCapabilities(): readonly string[] {
    return [...this.value.requiredCapabilities];
  }

  count(): number {
    return this.value.count;
  }

  isEmpty(): boolean {
    return this.value.count === 0;
  }

  isComplex(): boolean {
    return this.value.count >= 3;
  }

  snapshot(): RuntimeCapabilityDemandSnapshot {
    return {
      requiredCapabilities: [...this.value.requiredCapabilities],
      count: this.value.count,
    };
  }
}

export interface RuntimeSpecialistNeedSnapshot {
  readonly capabilityCount: number;
  readonly requiredCapabilities: readonly string[];
  readonly requiredContextKinds: readonly string[];
  readonly hasSpecialistDemand: boolean;
}

export class RuntimeSpecialistNeed {
  private constructor(private readonly value: RuntimeSpecialistNeedSnapshot) {}

  static from(input: {
    readonly capabilityDemand: RuntimeCapabilityDemand;
    readonly contextRequirement: RuntimeContextRequirement;
  }): RuntimeSpecialistNeed {
    const capabilityCount = input.capabilityDemand.count();
    return new RuntimeSpecialistNeed({
      capabilityCount,
      requiredCapabilities: input.capabilityDemand.requiredCapabilities(),
      requiredContextKinds: input.contextRequirement.requiredContextKinds(),
      hasSpecialistDemand: capabilityCount > 1,
    });
  }

  capabilityCount(): number {
    return this.value.capabilityCount;
  }

  hasSpecialistDemand(): boolean {
    return this.value.hasSpecialistDemand;
  }

  requiredCapabilitiesOr(fallback: readonly string[]): readonly string[] {
    return this.value.requiredCapabilities.length > 0
      ? [...this.value.requiredCapabilities]
      : [...fallback];
  }

  requiredContextKindsOr(fallback: readonly string[]): readonly string[] {
    return this.value.requiredContextKinds.length > 0
      ? [...this.value.requiredContextKinds]
      : [...fallback];
  }

  snapshot(): RuntimeSpecialistNeedSnapshot {
    return {
      capabilityCount: this.value.capabilityCount,
      requiredCapabilities: [...this.value.requiredCapabilities],
      requiredContextKinds: [...this.value.requiredContextKinds],
      hasSpecialistDemand: this.value.hasSpecialistDemand,
    };
  }
}

export interface RuntimeToolExposureSnapshot extends RuntimeToolRiskProfile {
  readonly hasApprovalRequiredCapabilities: boolean;
  readonly hasRiskyToolSurface: boolean;
}

export class RuntimeToolExposure {
  private constructor(private readonly value: RuntimeToolExposureSnapshot) {}

  static from(profile: RuntimeToolRiskProfile): RuntimeToolExposure {
    return new RuntimeToolExposure({
      ...profile,
      approvalRequiredCapabilities: [...profile.approvalRequiredCapabilities],
      hasApprovalRequiredCapabilities: profile.approvalRequiredCapabilities.length > 0,
      hasRiskyToolSurface: profile.workspaceWriteAllowed ||
        profile.shellAllowed ||
        profile.providerNativeToolsAllowed ||
        profile.approvalRequiredCapabilities.length > 0,
    });
  }

  allowsWorkspaceWrite(): boolean {
    return this.value.workspaceWriteAllowed;
  }

  requiresWorkspaceProposal(): boolean {
    return this.value.workspaceProposalRequired;
  }

  allowsShell(): boolean {
    return this.value.shellAllowed;
  }

  allowsProviderNativeTools(): boolean {
    return this.value.providerNativeToolsAllowed;
  }

  hasApprovalRequiredCapabilities(): boolean {
    return this.value.hasApprovalRequiredCapabilities;
  }

  approvalRequiredCapabilities(): readonly string[] {
    return [...this.value.approvalRequiredCapabilities];
  }

  hasRiskyToolSurface(): boolean {
    return this.value.hasRiskyToolSurface;
  }

  snapshot(): RuntimeToolExposureSnapshot {
    return {
      ...this.value,
      approvalRequiredCapabilities: [...this.value.approvalRequiredCapabilities],
    };
  }
}

export interface RuntimeContextNeedSnapshot extends RuntimeContextRiskProfile {
  readonly hasMissingContext: boolean;
  readonly hasRiskyOrMisplacedContext: boolean;
}

export interface RuntimeContextWorkflowEvidenceSnapshot {
  readonly missingContextCount: number;
  readonly hasMissingContext: boolean;
  readonly requiresHandoffReload: boolean;
  readonly hasContextInterruption: boolean;
}

export class RuntimeContextWorkflowEvidence {
  private constructor(private readonly value: RuntimeContextWorkflowEvidenceSnapshot) {}

  static from(need: RuntimeContextNeedSnapshot): RuntimeContextWorkflowEvidence {
    return new RuntimeContextWorkflowEvidence({
      missingContextCount: need.missingContextCount,
      hasMissingContext: need.hasMissingContext,
      requiresHandoffReload: need.handoffReloadRequired,
      hasContextInterruption: need.hasMissingContext || need.handoffReloadRequired,
    });
  }

  missingContextCount(): number {
    return this.value.missingContextCount;
  }

  hasMissingContext(): boolean {
    return this.value.hasMissingContext;
  }

  requiresHandoffReload(): boolean {
    return this.value.requiresHandoffReload;
  }

  hasContextInterruption(): boolean {
    return this.value.hasContextInterruption;
  }

  snapshot(): RuntimeContextWorkflowEvidenceSnapshot {
    return { ...this.value };
  }
}

export class RuntimeContextNeed {
  private constructor(private readonly value: RuntimeContextNeedSnapshot) {}

  static from(profile: RuntimeContextRiskProfile): RuntimeContextNeed {
    return new RuntimeContextNeed({
      ...profile,
      hasMissingContext: profile.missingContextCount > 0,
      hasRiskyOrMisplacedContext: profile.riskyContextCount > 0 || profile.misplacedContextCount > 0,
    });
  }

  missingContextCount(): number {
    return this.value.missingContextCount;
  }

  hasMissingContext(): boolean {
    return this.value.hasMissingContext;
  }

  hasRiskyOrMisplacedContext(): boolean {
    return this.value.hasRiskyOrMisplacedContext;
  }

  requiresHandoffReload(): boolean {
    return this.value.handoffReloadRequired;
  }

  workflowEvidence(): RuntimeContextWorkflowEvidence {
    return RuntimeContextWorkflowEvidence.from(this.value);
  }

  snapshot(): RuntimeContextNeedSnapshot {
    return { ...this.value };
  }
}

export interface RuntimeVerificationNeedSnapshot extends RuntimeVerificationEvidence {
  readonly hasVerificationEvidence: boolean;
  readonly lacksRequiredEvidence: boolean;
}

export interface RuntimeVerificationSignalSource {
  readonly hasTests?: boolean;
  readonly hasDiff?: boolean;
  readonly hasOutputContract?: boolean;
  readonly hasReviewCriteria?: boolean;
}

export interface RuntimeVerificationSignalCoverageInput {
  readonly signals?: RuntimeVerificationSignalSource;
  readonly outputHasContract: boolean;
  readonly requiresVerification: boolean;
}

export class RuntimeVerificationSignalCoverage {
  private constructor(private readonly value: RuntimeVerificationEvidence) {}

  static from(input: RuntimeVerificationSignalCoverageInput): RuntimeVerificationSignalCoverage {
    const signals = input.signals;

    return new RuntimeVerificationSignalCoverage({
      hasTests: Boolean(signals?.hasTests),
      hasDiff: Boolean(signals?.hasDiff),
      hasOutputContract: Boolean(signals?.hasOutputContract ?? input.outputHasContract),
      hasReviewCriteria: Boolean(signals?.hasReviewCriteria),
      requiresVerification: input.requiresVerification,
    });
  }

  evidence(): RuntimeVerificationEvidence {
    return { ...this.value };
  }

  hasOutputContract(): boolean {
    return this.value.hasOutputContract;
  }

  requiresVerification(): boolean {
    return this.value.requiresVerification;
  }

  snapshot(): RuntimeVerificationEvidence {
    return this.evidence();
  }
}

export interface RuntimeVerificationWorkflowEvidenceSnapshot {
  readonly requiresVerification: boolean;
  readonly hasOutputContract: boolean;
  readonly missingOutputContract: boolean;
  readonly evidenceIds: readonly string[];
}

export interface RuntimeVerificationEvidenceCoverageSnapshot {
  readonly hasTests: boolean;
  readonly hasDiff: boolean;
  readonly hasOutputContract: boolean;
  readonly hasReviewCriteria: boolean;
  readonly lacksRequiredEvidence: boolean;
}

export class RuntimeVerificationEvidenceCoverage {
  private constructor(private readonly value: RuntimeVerificationEvidenceCoverageSnapshot) {}

  static from(need: RuntimeVerificationNeedSnapshot): RuntimeVerificationEvidenceCoverage {
    return new RuntimeVerificationEvidenceCoverage({
      hasTests: need.hasTests,
      hasDiff: need.hasDiff,
      hasOutputContract: need.hasOutputContract,
      hasReviewCriteria: need.hasReviewCriteria,
      lacksRequiredEvidence: need.lacksRequiredEvidence,
    });
  }

  hasTests(): boolean {
    return this.value.hasTests;
  }

  hasDiff(): boolean {
    return this.value.hasDiff;
  }

  hasOutputContract(): boolean {
    return this.value.hasOutputContract;
  }

  hasReviewCriteria(): boolean {
    return this.value.hasReviewCriteria;
  }

  lacksRequiredEvidence(): boolean {
    return this.value.lacksRequiredEvidence;
  }

  snapshot(): RuntimeVerificationEvidenceCoverageSnapshot {
    return { ...this.value };
  }
}

export class RuntimeVerificationWorkflowEvidence {
  private constructor(private readonly value: RuntimeVerificationWorkflowEvidenceSnapshot) {}

  static from(need: RuntimeVerificationNeedSnapshot): RuntimeVerificationWorkflowEvidence {
    return new RuntimeVerificationWorkflowEvidence({
      requiresVerification: need.requiresVerification,
      hasOutputContract: need.hasOutputContract,
      missingOutputContract: !need.hasOutputContract,
      evidenceIds: need.requiresVerification ? ['runtime_profile.requires_verification'] : [],
    });
  }

  requiresVerification(): boolean {
    return this.value.requiresVerification;
  }

  hasOutputContract(): boolean {
    return this.value.hasOutputContract;
  }

  missingOutputContract(): boolean {
    return this.value.missingOutputContract;
  }

  evidenceIds(): readonly string[] {
    return [...this.value.evidenceIds];
  }

  snapshot(): RuntimeVerificationWorkflowEvidenceSnapshot {
    return {
      requiresVerification: this.value.requiresVerification,
      hasOutputContract: this.value.hasOutputContract,
      missingOutputContract: this.value.missingOutputContract,
      evidenceIds: [...this.value.evidenceIds],
    };
  }
}

export class RuntimeVerificationNeed {
  private constructor(private readonly value: RuntimeVerificationNeedSnapshot) {}

  static from(evidence: RuntimeVerificationEvidence): RuntimeVerificationNeed {
    const hasVerificationEvidence = evidence.hasTests ||
      evidence.hasDiff ||
      evidence.hasOutputContract ||
      evidence.hasReviewCriteria;
    return new RuntimeVerificationNeed({
      ...evidence,
      hasVerificationEvidence,
      lacksRequiredEvidence: evidence.requiresVerification && !evidence.hasTests && !evidence.hasReviewCriteria,
    });
  }

  hasTests(): boolean {
    return this.value.hasTests;
  }

  hasDiff(): boolean {
    return this.value.hasDiff;
  }

  hasOutputContract(): boolean {
    return this.value.hasOutputContract;
  }

  hasReviewCriteria(): boolean {
    return this.value.hasReviewCriteria;
  }

  requiresVerification(): boolean {
    return this.value.requiresVerification;
  }

  lacksRequiredEvidence(): boolean {
    return this.value.lacksRequiredEvidence;
  }

  workflowEvidence(): RuntimeVerificationWorkflowEvidence {
    return RuntimeVerificationWorkflowEvidence.from(this.value);
  }

  evidenceCoverage(): RuntimeVerificationEvidenceCoverage {
    return RuntimeVerificationEvidenceCoverage.from(this.value);
  }

  snapshot(): RuntimeVerificationNeedSnapshot {
    return { ...this.value };
  }
}

export class RuntimeTaskProfileModel {
  private constructor(private readonly profile: RuntimeTaskProfile) {}

  static from(profile: RuntimeTaskProfile): RuntimeTaskProfileModel {
    return new RuntimeTaskProfileModel({
      ...profile,
      requiredCapabilities: [...profile.requiredCapabilities],
      requiredContextKinds: [...profile.requiredContextKinds],
      toolRisk: {
        ...profile.toolRisk,
        approvalRequiredCapabilities: [...profile.toolRisk.approvalRequiredCapabilities],
      },
      contextRisk: { ...profile.contextRisk },
      verification: { ...profile.verification },
      knowledgeEvidence: profile.knowledgeEvidence.map(evidence => ({
        ...evidence,
        supportsRoleNeeds: [...evidence.supportsRoleNeeds],
        supportsCapabilities: [...evidence.supportsCapabilities],
        requiredContextKinds: [...evidence.requiredContextKinds],
        riskSignals: [...evidence.riskSignals],
        verificationSignals: [...evidence.verificationSignals],
      })),
    });
  }

  outputKind(): string {
    return this.profile.outputKind;
  }

  capabilityDemand(): RuntimeCapabilityDemand {
    return RuntimeCapabilityDemand.from(this.profile.requiredCapabilities);
  }

  contextRequirement(): RuntimeContextRequirement {
    return RuntimeContextRequirement.from(this.profile.requiredContextKinds);
  }

  specialistNeed(): RuntimeSpecialistNeed {
    return RuntimeSpecialistNeed.from({
      capabilityDemand: this.capabilityDemand(),
      contextRequirement: this.contextRequirement(),
    });
  }

  requiredContextKinds(): readonly string[] {
    return this.contextRequirement().requiredContextKinds();
  }

  toolExposure(): RuntimeToolExposure {
    return RuntimeToolExposure.from(this.profile.toolRisk);
  }

  contextNeed(): RuntimeContextNeed {
    return RuntimeContextNeed.from(this.profile.contextRisk);
  }

  verificationNeed(): RuntimeVerificationNeed {
    return RuntimeVerificationNeed.from(this.profile.verification);
  }

  knowledgeSignals(): RuntimeKnowledgeSignals {
    return RuntimeKnowledgeSignals.from(this.profile.knowledgeEvidence);
  }

  knowledgeRoleSupport(input: {
    readonly role: DynamicWorkflowRole;
    readonly minimumConfidence: number;
  }): RuntimeKnowledgeRoleSupport {
    return RuntimeKnowledgeRoleSupport.from({
      evidence: this.profile.knowledgeEvidence,
      role: input.role,
      minimumConfidence: input.minimumConfidence,
    });
  }

  hasKnowledgeRiskSignals(): boolean {
    return this.knowledgeSignals().hasRiskSignals();
  }

  knowledgeEvidenceForRole(input: {
    readonly role: DynamicWorkflowRole;
    readonly minimumConfidence: number;
  }): readonly RuntimeWorkflowKnowledgeEvidence[] {
    const support = this.knowledgeRoleSupport(input);
    const supportedEvidenceIds = new Set(support.matchingEvidenceIds());

    return this.profile.knowledgeEvidence
      .filter(evidence => supportedEvidenceIds.has(evidence.id))
      .map(evidence => ({
        ...evidence,
        supportsRoleNeeds: [...evidence.supportsRoleNeeds],
        supportsCapabilities: [...evidence.supportsCapabilities],
        requiredContextKinds: [...evidence.requiredContextKinds],
        riskSignals: [...evidence.riskSignals],
        verificationSignals: [...evidence.verificationSignals],
      }));
  }

  supportsKnowledgeRole(input: {
    readonly role: DynamicWorkflowRole;
    readonly minimumConfidence: number;
  }): boolean {
    return this.knowledgeRoleSupport(input).supported();
  }

  knowledgeEvidence(): readonly RuntimeWorkflowKnowledgeEvidence[] {
    return this.profile.knowledgeEvidence.map(evidence => ({
      ...evidence,
      supportsRoleNeeds: [...evidence.supportsRoleNeeds],
      supportsCapabilities: [...evidence.supportsCapabilities],
      requiredContextKinds: [...evidence.requiredContextKinds],
      riskSignals: [...evidence.riskSignals],
      verificationSignals: [...evidence.verificationSignals],
    }));
  }

  snapshot(): RuntimeTaskProfile {
    return RuntimeTaskProfileModel.from(this.profile).profile;
  }
}

export interface RuntimeWorkflowNeedEvidenceSnapshot {
  readonly confidenceEvidence: ExecutionConfidenceEvidenceSnapshot;
  readonly hasRuntimeTaskProfile: boolean;
}

export interface RuntimeWorkflowNeedEvidenceMaterialSource {
  readonly confidence: ExecutionConfidenceReport;
  readonly runtimeTaskProfile?: RuntimeTaskProfile;
}

export class RuntimeWorkflowNeedEvidence {
  private readonly confidenceEvidenceValue: ExecutionConfidenceEvidence;
  private readonly runtimeTaskProfileModel?: RuntimeTaskProfileModel;

  private constructor(input: {
    readonly confidence: ExecutionConfidenceReport;
    readonly runtimeTaskProfile?: RuntimeTaskProfile;
  }) {
    this.confidenceEvidenceValue = ExecutionConfidenceEvidence.from(input.confidence);
    this.runtimeTaskProfileModel = input.runtimeTaskProfile
      ? RuntimeTaskProfileModel.from(input.runtimeTaskProfile)
      : undefined;
  }

  static from(input: {
    readonly confidence: ExecutionConfidenceReport;
    readonly runtimeTaskProfile?: RuntimeTaskProfile;
  }): RuntimeWorkflowNeedEvidence {
    return new RuntimeWorkflowNeedEvidence(input);
  }

  confidenceEvidence(): ExecutionConfidenceEvidence {
    return this.confidenceEvidenceValue;
  }

  hasRuntimeTaskProfile(): boolean {
    return this.runtimeTaskProfileModel !== undefined;
  }

  toolExposure(): RuntimeToolExposure | undefined {
    return this.runtimeTaskProfileModel?.toolExposure();
  }

  knowledgeSignals(): RuntimeKnowledgeSignals | undefined {
    return this.runtimeTaskProfileModel?.knowledgeSignals();
  }

  verificationWorkflowEvidence(): RuntimeVerificationWorkflowEvidence | undefined {
    return this.runtimeTaskProfileModel?.verificationNeed().workflowEvidence();
  }

  contextWorkflowEvidence(): RuntimeContextWorkflowEvidence | undefined {
    return this.runtimeTaskProfileModel?.contextNeed().workflowEvidence();
  }

  specialistNeed(): RuntimeSpecialistNeed | undefined {
    return this.runtimeTaskProfileModel?.specialistNeed();
  }

  knowledgeRoleSupport(input: {
    readonly role: DynamicWorkflowRole;
    readonly minimumConfidence: number;
  }): RuntimeKnowledgeRoleSupport | undefined {
    return this.runtimeTaskProfileModel?.knowledgeRoleSupport(input);
  }

  supportsKnowledgeRole(input: {
    readonly role: DynamicWorkflowRole;
    readonly minimumConfidence: number;
  }): boolean {
    return this.knowledgeRoleSupport(input)?.supported() ?? false;
  }

  snapshot(): RuntimeWorkflowNeedEvidenceSnapshot {
    return {
      confidenceEvidence: this.confidenceEvidenceValue.snapshot(),
      hasRuntimeTaskProfile: this.hasRuntimeTaskProfile(),
    };
  }
}

export class RuntimeWorkflowNeedEvidenceMaterial {
  private readonly evidenceValue: RuntimeWorkflowNeedEvidence;

  private constructor(source: RuntimeWorkflowNeedEvidenceMaterialSource) {
    this.evidenceValue = RuntimeWorkflowNeedEvidence.from(source);
  }

  static from(source: RuntimeWorkflowNeedEvidenceMaterialSource): RuntimeWorkflowNeedEvidenceMaterial {
    return new RuntimeWorkflowNeedEvidenceMaterial(source);
  }

  static fromOptional(input: {
    readonly material?: RuntimeWorkflowNeedEvidenceMaterial;
    readonly source: RuntimeWorkflowNeedEvidenceMaterialSource;
  }): RuntimeWorkflowNeedEvidenceMaterial {
    return input.material ?? RuntimeWorkflowNeedEvidenceMaterial.from(input.source);
  }

  needEvidence(): RuntimeWorkflowNeedEvidence {
    return this.evidenceValue;
  }

  toolExposure(): RuntimeToolExposure | undefined {
    return this.evidenceValue.toolExposure();
  }

  confidenceEvidence(): ExecutionConfidenceEvidence {
    return this.evidenceValue.confidenceEvidence();
  }

  knowledgeSignals(): RuntimeKnowledgeSignals | undefined {
    return this.evidenceValue.knowledgeSignals();
  }

  verificationWorkflowEvidence(): RuntimeVerificationWorkflowEvidence | undefined {
    return this.evidenceValue.verificationWorkflowEvidence();
  }

  contextWorkflowEvidence(): RuntimeContextWorkflowEvidence | undefined {
    return this.evidenceValue.contextWorkflowEvidence();
  }

  specialistNeed(): RuntimeSpecialistNeed | undefined {
    return this.evidenceValue.specialistNeed();
  }

  knowledgeRoleSupport(role: DynamicWorkflowRole, minimumConfidence: number): RuntimeKnowledgeRoleSupport | undefined {
    return this.evidenceValue.knowledgeRoleSupport({ role, minimumConfidence });
  }

  supportsKnowledgeRole(role: DynamicWorkflowRole, minimumConfidence: number): boolean {
    return this.evidenceValue.supportsKnowledgeRole({ role, minimumConfidence });
  }

  snapshot(): RuntimeWorkflowNeedEvidenceSnapshot {
    return this.evidenceValue.snapshot();
  }
}

export interface RuntimeTaskProfileDerivationInput {
  readonly routeKind: string;
  readonly output: {
    readonly kind: string;
    readonly hasContract: boolean;
    readonly requiresVerification?: boolean;
    readonly verification?: RuntimeOutputVerificationEvidenceSource;
  };
  readonly routeRequirement?: RuntimeRouteCapabilityRequirementSource;
  readonly routeRequiredCapabilities?: readonly string[];
  readonly toolPolicy: RuntimeToolPolicySource;
  readonly toolLoads?: readonly {
    readonly capability?: string;
    readonly status?: string;
  }[];
  readonly mcpLoads?: readonly {
    readonly name: string;
    readonly status?: string;
  }[];
  readonly assistantHookLoads?: readonly {
    readonly name: string;
    readonly status?: string;
  }[];
  readonly contextLoads?: readonly {
    readonly kind: string;
    readonly required?: boolean;
  }[];
  readonly handoff?: RuntimeHandoffCarryoverMaterial;
  readonly inspection?: RuntimeContextRiskMaterial;
  readonly verificationSignals?: RuntimeVerificationSignalSource;
  readonly knowledgeEvidence?: readonly RuntimeWorkflowKnowledgeEvidence[];
}

export interface RuntimeHandoffCarryoverMaterial {
  readonly status?: string;
}

export interface RuntimeContextRiskMaterial {
  readonly status?: RuntimeContextRiskProfile['inspectionStatus'];
  readonly missingContextCount: number;
  readonly riskyContextCount: number;
  readonly misplacedContextCount: number;
}

function unique(values: readonly string[]): string[] {
  return [...new Set(values.filter(Boolean))];
}

export class RuntimeTaskProfileDerivation {
  private constructor(private readonly input: RuntimeTaskProfileDerivationInput) {}

  static from(input: RuntimeTaskProfileDerivationInput): RuntimeTaskProfileDerivation {
    return new RuntimeTaskProfileDerivation(input);
  }

  taskProfile(): RuntimeTaskProfileModel {
    return RuntimeTaskProfileModel.from({
      routeKind: this.input.routeKind,
      outputKind: this.input.output.kind,
      actionAuthority: this.actionAuthority(),
      requiredCapabilities: this.capabilityDemand().requiredCapabilities(),
      requiredContextKinds: this.contextRequirement().requiredContextKinds(),
      toolRisk: this.toolRisk(),
      contextRisk: this.contextRisk(),
      verification: this.verification(),
      knowledgeEvidence: WorkflowKnowledgeEvidenceSet.from(this.input.knowledgeEvidence).evidence(),
    });
  }

  toProfile(): RuntimeTaskProfile {
    return this.taskProfile().snapshot();
  }

  private actionAuthority(): RuntimeActionAuthority {
    return RuntimeActionAuthorityGrant.from({
      workspaceEdit: this.input.toolPolicy.workspaceEdit,
      requiresVerification: this.outputRequiresVerification(),
    }).authority();
  }

  private requiredCapabilities(): readonly string[] {
    const routeRequirement = RuntimeRouteCapabilityRequirement.from({
      routeRequirement: this.input.routeRequirement,
      requiredCapabilities: this.input.routeRequiredCapabilities,
    });
    return unique([
      ...routeRequirement.requiredCapabilities(),
      ...(this.outputRequiresVerification() ? ['quality.evaluate'] : []),
      ...(this.input.toolLoads ?? []).flatMap(load => load.capability ? [load.capability] : []),
    ]);
  }

  capabilityDemand(): RuntimeCapabilityDemand {
    return RuntimeCapabilityDemand.from(this.requiredCapabilities());
  }

  contextRequirement(): RuntimeContextRequirement {
    return RequiredContextLoadKinds.from(this.input.contextLoads).asRequirement();
  }

  private toolRisk(): RuntimeToolRiskProfile {
    return RuntimeToolPolicyRisk.from({
      toolPolicy: this.input.toolPolicy,
      approvalDemand: this.approvalDemand(),
    }).profile();
  }

  approvalDemand(): RuntimeApprovalDemand {
    return RuntimeApprovalDemand.from({
      toolLoads: this.input.toolLoads,
      mcpLoads: this.input.mcpLoads,
      assistantHookLoads: this.input.assistantHookLoads,
    });
  }

  private contextRisk(): RuntimeContextRiskProfile {
    const inspection = this.input.inspection;
    const handoff = this.handoffCarryoverNeed();
    return {
      inspectionStatus: inspection?.status,
      missingContextCount: inspection?.missingContextCount ?? 0,
      riskyContextCount: inspection?.riskyContextCount ?? 0,
      misplacedContextCount: inspection?.misplacedContextCount ?? 0,
      handoffReloadRequired: handoff.requiresReload(),
    };
  }

  handoffCarryoverNeed(): HandoffCarryoverNeed {
    return HandoffCarryoverNeed.fromStatus(this.input.handoff?.status);
  }

  private verification(): RuntimeVerificationEvidence {
    return RuntimeVerificationSignalCoverage.from({
      signals: this.input.verificationSignals,
      outputHasContract: this.input.output.hasContract,
      requiresVerification: this.outputRequiresVerification(),
    }).evidence();
  }

  private outputRequiresVerification(): boolean {
    return this.input.output.verification?.required() ??
      Boolean(this.input.output.requiresVerification);
  }
}

export interface DynamicWorkflowRoleNeed {
  readonly role: DynamicWorkflowRole;
  readonly reason: string;
  readonly evidenceIds: readonly string[];
  readonly expectedOutput:
    | 'implementation_plan'
    | 'workspace_edit_plan'
    | 'risk_review'
    | 'test_plan'
    | 'design_feedback'
    | 'context_request'
    | 'final_answer';
  readonly requiredCapabilities: readonly string[];
  readonly requiredContextKinds: readonly string[];
  readonly priority: 'required' | 'recommended' | 'optional';
}

export interface DynamicWorkflowRoleNeedPortfolioSnapshot {
  readonly needs: readonly DynamicWorkflowRoleNeed[];
  readonly roleCount: number;
  readonly requiredCount: number;
}

export interface DynamicWorkflowRoleNeedPortfolioSource {
  readonly needs: readonly DynamicWorkflowRoleNeed[];
}

export interface DynamicWorkflowRoleNeedPolicyThresholdSnapshot {
  readonly knowledgeRoleConfidence: number;
  readonly riskReviewScore: number;
  readonly requiredRiskReviewScore: number;
  readonly verificationScore: number;
  readonly requiredVerificationScore: number;
  readonly contextSufficiencyScore: number;
  readonly domainComplexityScore: number;
  readonly requiredDomainComplexityScore: number;
}

const DEFAULT_DYNAMIC_WORKFLOW_ROLE_NEED_POLICY_THRESHOLDS: DynamicWorkflowRoleNeedPolicyThresholdSnapshot = {
  knowledgeRoleConfidence: 0.6,
  riskReviewScore: 0.62,
  requiredRiskReviewScore: 0.45,
  verificationScore: 0.6,
  requiredVerificationScore: 0.45,
  contextSufficiencyScore: 0.68,
  domainComplexityScore: 0.72,
  requiredDomainComplexityScore: 0.55,
};

export class DynamicWorkflowRoleNeedPolicyThresholds {
  private constructor(private readonly value: DynamicWorkflowRoleNeedPolicyThresholdSnapshot) {}

  static defaults(): DynamicWorkflowRoleNeedPolicyThresholds {
    return new DynamicWorkflowRoleNeedPolicyThresholds({
      ...DEFAULT_DYNAMIC_WORKFLOW_ROLE_NEED_POLICY_THRESHOLDS,
    });
  }

  static from(
    thresholds?: Partial<DynamicWorkflowRoleNeedPolicyThresholdSnapshot>,
  ): DynamicWorkflowRoleNeedPolicyThresholds {
    return new DynamicWorkflowRoleNeedPolicyThresholds({
      ...DEFAULT_DYNAMIC_WORKFLOW_ROLE_NEED_POLICY_THRESHOLDS,
      ...thresholds,
    });
  }

  snapshot(): DynamicWorkflowRoleNeedPolicyThresholdSnapshot {
    return { ...this.value };
  }
}

export class RoleNeedPriority {
  private constructor(private readonly value: DynamicWorkflowRoleNeed['priority']) {}

  static from(need: DynamicWorkflowRoleNeed): RoleNeedPriority {
    return new RoleNeedPriority(need.priority);
  }

  required(): boolean {
    return this.value === 'required';
  }

  outranks(current: DynamicWorkflowRoleNeed | undefined): boolean {
    if (!current) return true;
    return this.required() && !RoleNeedPriority.from(current).required();
  }
}

function cloneDynamicWorkflowRoleNeed(need: DynamicWorkflowRoleNeed): DynamicWorkflowRoleNeed {
  return {
    ...need,
    evidenceIds: [...need.evidenceIds],
    requiredCapabilities: [...need.requiredCapabilities],
    requiredContextKinds: [...need.requiredContextKinds],
  };
}

export class DynamicWorkflowRoleNeedPortfolio {
  private readonly needValues = new Map<DynamicWorkflowRole, DynamicWorkflowRoleNeed>();

  private constructor(needs: readonly DynamicWorkflowRoleNeed[]) {
    for (const need of needs) this.accept(need);
  }

  static from(needs: readonly DynamicWorkflowRoleNeed[]): DynamicWorkflowRoleNeedPortfolio {
    return new DynamicWorkflowRoleNeedPortfolio(needs);
  }

  static fromSources(
    sources: readonly DynamicWorkflowRoleNeedPortfolioSource[],
  ): DynamicWorkflowRoleNeedPortfolio {
    const portfolio = DynamicWorkflowRoleNeedPortfolio.from([]);
    for (const source of sources) {
      portfolio.acceptAll(source.needs);
    }
    return portfolio;
  }

  accept(need: DynamicWorkflowRoleNeed): void {
    const current = this.needValues.get(need.role);
    if (RoleNeedPriority.from(need).outranks(current)) {
      this.needValues.set(need.role, cloneDynamicWorkflowRoleNeed(need));
    }
  }

  asSource(): DynamicWorkflowRoleNeedPortfolioSource {
    return {
      needs: this.needs(),
    };
  }

  acceptAll(needs: readonly DynamicWorkflowRoleNeed[]): void {
    for (const need of needs) this.accept(need);
  }

  needs(): readonly DynamicWorkflowRoleNeed[] {
    return [...this.needValues.values()].map(cloneDynamicWorkflowRoleNeed);
  }

  roleCount(): number {
    return this.needValues.size;
  }

  requiredCount(): number {
    return this.needs().filter(need => RoleNeedPriority.from(need).required()).length;
  }

  snapshot(): DynamicWorkflowRoleNeedPortfolioSnapshot {
    return {
      needs: this.needs(),
      roleCount: this.roleCount(),
      requiredCount: this.requiredCount(),
    };
  }
}

export interface RiskReviewRoleNeedPolicyInput {
  readonly evidence: RuntimeWorkflowNeedEvidence;
  readonly riskReviewScore: number;
  readonly requiredRiskReviewScore: number;
  readonly knowledgeRoleConfidence: number;
}

export interface WorkspaceEditPlanningNeedSource {
  required(): boolean;
}

export interface WorkspaceEditPlanningRoleNeedPolicyInput {
  readonly planningNeed?: WorkspaceEditPlanningNeedSource;
  readonly planningRequired?: boolean;
}

export class WorkspaceEditPlanningRoleNeedPolicy {
  assess(input: WorkspaceEditPlanningRoleNeedPolicyInput): DynamicWorkflowRoleNeedPortfolio {
    if (!WorkspaceEditPlanningRoleNeedPolicy.planningRequired(input)) {
      return DynamicWorkflowRoleNeedPortfolio.from([]);
    }

    return DynamicWorkflowRoleNeedPortfolio.from([{
      role: 'implementation_planner',
      reason: 'workspace edit route는 파일 변경 계획과 검증 가능한 산출물 구조화가 필요합니다.',
      evidenceIds: ['route.workspace_edit_plan'],
      expectedOutput: 'workspace_edit_plan',
      requiredCapabilities: ['workspace.edit.proposal', 'implementation.plan'],
      requiredContextKinds: ['workspace_root', 'workspace_file', 'mission_doc'],
      priority: 'required',
    }]);
  }

  private static planningRequired(input: WorkspaceEditPlanningRoleNeedPolicyInput): boolean {
    return input.planningNeed?.required() ?? Boolean(input.planningRequired);
  }
}

export class RiskReviewRoleNeedPolicy {
  assess(input: RiskReviewRoleNeedPolicyInput): DynamicWorkflowRoleNeedPortfolio {
    const confidenceEvidence = input.evidence.confidenceEvidence();
    const toolExposure = input.evidence.toolExposure();
    const knowledgeSignals = input.evidence.knowledgeSignals();
    const riskScore = confidenceEvidence.riskScore();
    const riskEvidence = [
      ...confidenceEvidence.riskEvidenceIds({
        includeLowRiskScore: riskScore < input.riskReviewScore,
      }),
      ...(toolExposure?.allowsShell() ? ['tool.shell.allowed'] : []),
      ...(toolExposure?.allowsWorkspaceWrite() ? ['tool.workspace_write.allowed'] : []),
      ...(knowledgeSignals?.riskEvidenceIds() ?? []),
    ];
    const knowledgeRoleSupported = input.evidence.supportsKnowledgeRole({
      role: 'risk_reviewer',
      minimumConfidence: input.knowledgeRoleConfidence,
    });

    if (riskEvidence.length === 0 && !knowledgeRoleSupported) {
      return DynamicWorkflowRoleNeedPortfolio.from([]);
    }

    return DynamicWorkflowRoleNeedPortfolio.from([{
      role: 'risk_reviewer',
      reason: 'risk/confidence/tool/knowledge evidence가 독립적인 위험 검토를 요구합니다.',
      evidenceIds: riskEvidence.length ? riskEvidence : ['knowledge.role.risk_reviewer'],
      expectedOutput: 'risk_review',
      requiredCapabilities: ['risk.review', 'quality.evaluate'],
      requiredContextKinds: ['workspace_file', 'git_diff', 'tool_result', 'handoff'],
      priority: riskScore < input.requiredRiskReviewScore || confidenceEvidence.hasRequiredApprovals()
        ? 'required'
        : 'recommended',
    }]);
  }
}

export interface DesignReviewRoleNeedPolicyInput {
  readonly evidence: RuntimeWorkflowNeedEvidence;
  readonly knowledgeRoleConfidence: number;
}

export class DesignReviewRoleNeedPolicy {
  assess(input: DesignReviewRoleNeedPolicyInput): DynamicWorkflowRoleNeedPortfolio {
    const designSupport = input.evidence.knowledgeRoleSupport({
      role: 'design_reviewer',
      minimumConfidence: input.knowledgeRoleConfidence,
    });
    if (!designSupport?.supported()) {
      return DynamicWorkflowRoleNeedPortfolio.from([]);
    }

    return DynamicWorkflowRoleNeedPortfolio.from([{
      role: 'design_reviewer',
      reason: 'workflow knowledge evidence가 UI/UX 검토 역할을 요구합니다.',
      evidenceIds: designSupport.matchingEvidenceIds(),
      expectedOutput: 'design_feedback',
      requiredCapabilities: ['design.review', 'ui.review'],
      requiredContextKinds: ['workspace_file', 'mission_doc'],
      priority: 'recommended',
    }]);
  }
}

export interface DomainSpecialistRoleNeedPolicyInput {
  readonly evidence: RuntimeWorkflowNeedEvidence;
  readonly domainComplexityScore: number;
  readonly requiredDomainComplexityScore: number;
}

export class DomainSpecialistRoleNeedPolicy {
  assess(input: DomainSpecialistRoleNeedPolicyInput): DynamicWorkflowRoleNeedPortfolio {
    const specialistNeed = input.evidence.specialistNeed();
    const complexityScore = input.evidence.confidenceEvidence().domainComplexityScore();
    if (complexityScore >= input.domainComplexityScore || !specialistNeed?.hasSpecialistDemand()) {
      return DynamicWorkflowRoleNeedPortfolio.from([]);
    }

    return DynamicWorkflowRoleNeedPortfolio.from([{
      role: 'domain_specialist',
      reason: 'domain complexity evidence와 required capability 수가 specialist agent 검토를 요구합니다.',
      evidenceIds: ['confidence.domain_complexity.low', 'runtime_profile.required_capabilities'],
      expectedOutput: 'implementation_plan',
      requiredCapabilities: specialistNeed.requiredCapabilitiesOr(['implementation.plan']),
      requiredContextKinds: specialistNeed.requiredContextKindsOr(['mission_doc']),
      priority: complexityScore < input.requiredDomainComplexityScore ? 'required' : 'recommended',
    }]);
  }
}

export interface VerificationRoleNeedPolicyInput {
  readonly evidence: RuntimeWorkflowNeedEvidence;
  readonly verificationScore: number;
  readonly requiredVerificationScore: number;
  readonly knowledgeRoleConfidence: number;
  readonly outputVerification?: RuntimeOutputVerificationEvidenceSource;
  readonly outputVerificationRequired?: boolean;
  readonly outputVerificationEvidenceIds?: readonly string[];
  readonly workspaceEditRoute?: RuntimeWorkspaceEditRouteSource;
  readonly routeProducesWorkspaceEditPlan?: boolean;
}

export interface RuntimeOutputVerificationEvidenceSource {
  required(): boolean;
  evidenceIds(): readonly string[];
}

export interface RuntimeWorkspaceEditRouteSource {
  producesWorkspaceEditPlan(): boolean;
}

export class VerificationRoleNeedPolicy {
  assess(input: VerificationRoleNeedPolicyInput): DynamicWorkflowRoleNeedPortfolio {
    const confidenceEvidence = input.evidence.confidenceEvidence();
    const profileVerificationEvidence = input.evidence.verificationWorkflowEvidence();
    const verifiabilityScore = confidenceEvidence.verifiabilityScore();
    const knowledgeRoleSupported = input.evidence.supportsKnowledgeRole({
      role: 'test_planner',
      minimumConfidence: input.knowledgeRoleConfidence,
    });
    const outputVerification = VerificationRoleNeedPolicy.outputVerification(input);
    const routeProducesWorkspaceEditPlan = VerificationRoleNeedPolicy.routeProducesWorkspaceEditPlan(input);
    const requiresVerification = verifiabilityScore < input.verificationScore ||
      outputVerification.required ||
      profileVerificationEvidence?.requiresVerification() ||
      (profileVerificationEvidence?.missingOutputContract() && routeProducesWorkspaceEditPlan) ||
      knowledgeRoleSupported;

    if (!requiresVerification) {
      return DynamicWorkflowRoleNeedPortfolio.from([]);
    }

    return DynamicWorkflowRoleNeedPortfolio.from([{
      role: 'test_planner',
      reason: 'verification evidence가 테스트/회귀 확인 계획을 요구합니다.',
      evidenceIds: [
        ...(verifiabilityScore < input.verificationScore ? ['confidence.verifiability.low'] : []),
        ...outputVerification.evidenceIds,
        ...(profileVerificationEvidence?.evidenceIds() ?? []),
      ],
      expectedOutput: 'test_plan',
      requiredCapabilities: ['test.plan', 'quality.evaluate'],
      requiredContextKinds: ['workspace_file', 'git_diff', 'mission_doc'],
      priority: verifiabilityScore < input.requiredVerificationScore ? 'required' : 'recommended',
    }]);
  }

  private static outputVerification(input: VerificationRoleNeedPolicyInput): {
    readonly required: boolean;
    readonly evidenceIds: readonly string[];
  } {
    return {
      required: input.outputVerification?.required() ?? Boolean(input.outputVerificationRequired),
      evidenceIds: input.outputVerification?.evidenceIds() ?? [...(input.outputVerificationEvidenceIds ?? [])],
    };
  }

  private static routeProducesWorkspaceEditPlan(input: VerificationRoleNeedPolicyInput): boolean {
    return input.workspaceEditRoute?.producesWorkspaceEditPlan() ??
      Boolean(input.routeProducesWorkspaceEditPlan);
  }
}

export interface ContextScoutRoleNeedPolicyInput {
  readonly evidence: RuntimeWorkflowNeedEvidence;
  readonly contextSufficiencyScore: number;
  readonly contextRecovery?: RuntimeContextRecoveryEvidenceSource;
  readonly inspectionInsufficient?: boolean;
}

export interface RuntimeContextRecoveryEvidenceSource {
  requiresContextRecovery(): boolean;
}

export class ContextScoutRoleNeedPolicy {
  assess(input: ContextScoutRoleNeedPolicyInput): DynamicWorkflowRoleNeedPortfolio {
    const confidenceEvidence = input.evidence.confidenceEvidence();
    const contextWorkflowEvidence = input.evidence.contextWorkflowEvidence();
    const contextScore = confidenceEvidence.contextSufficiencyScore();
    const requiresContextRecovery = ContextScoutRoleNeedPolicy.requiresContextRecovery(input);
    const contextMissing = contextScore < input.contextSufficiencyScore ||
      requiresContextRecovery ||
      confidenceEvidence.missingContext().length > 0 ||
      contextWorkflowEvidence?.hasContextInterruption();

    if (!contextMissing) {
      return DynamicWorkflowRoleNeedPortfolio.from([]);
    }

    return DynamicWorkflowRoleNeedPortfolio.from([{
      role: 'context_scout',
      reason: 'context sufficiency evidence가 추가 context 수집 또는 사용자 context 요청을 요구합니다.',
      evidenceIds: [
        ...(contextScore < input.contextSufficiencyScore ? ['confidence.context_sufficiency.low'] : []),
        ...(requiresContextRecovery ? ['inspection.insufficient'] : []),
        ...confidenceEvidence.missingContextEvidenceIds(),
      ],
      expectedOutput: 'context_request',
      requiredCapabilities: ['context.retrieve'],
      requiredContextKinds: ['session_recall', 'mission_doc', 'workspace_directory'],
      priority: requiresContextRecovery ? 'required' : 'recommended',
    }]);
  }

  private static requiresContextRecovery(input: ContextScoutRoleNeedPolicyInput): boolean {
    return input.contextRecovery?.requiresContextRecovery() ??
      Boolean(input.inspectionInsufficient);
  }
}

export abstract class DynamicWorkflowRoleNeedModel {
  private readonly snapshotValue: DynamicWorkflowRoleNeed;

  protected constructor(snapshot: DynamicWorkflowRoleNeed) {
    this.snapshotValue = cloneDynamicWorkflowRoleNeed(snapshot);
  }

  get role(): DynamicWorkflowRole {
    return this.snapshotValue.role;
  }

  get reason(): string {
    return this.snapshotValue.reason;
  }

  get expectedOutput(): DynamicWorkflowRoleNeed['expectedOutput'] {
    return this.snapshotValue.expectedOutput;
  }

  get requiredContextKinds(): readonly string[] {
    return [...this.snapshotValue.requiredContextKinds];
  }

  get priority(): DynamicWorkflowRoleNeed['priority'] {
    return this.snapshotValue.priority;
  }

  abstract purpose(): string;

  purposeWithEvidenceReason(): string {
    return `${this.purpose()} ${this.reason}`;
  }

  toDto(): DynamicWorkflowRoleNeed {
    return cloneDynamicWorkflowRoleNeed(this.snapshotValue);
  }
}

export class ImplementationPlannerRoleNeed extends DynamicWorkflowRoleNeedModel {
  constructor(snapshot: DynamicWorkflowRoleNeed) {
    super(snapshot);
  }

  purpose(): string {
    return '요청을 파일 변경 계획과 검증 가능한 산출물로 구조화합니다.';
  }
}

export class RiskReviewerRoleNeed extends DynamicWorkflowRoleNeedModel {
  constructor(snapshot: DynamicWorkflowRoleNeed) {
    super(snapshot);
  }

  purpose(): string {
    return '작업의 위험, 권한, 보안, 되돌리기 가능성을 독립적으로 검토합니다.';
  }
}

export class TestPlannerRoleNeed extends DynamicWorkflowRoleNeedModel {
  constructor(snapshot: DynamicWorkflowRoleNeed) {
    super(snapshot);
  }

  purpose(): string {
    return '변경 사항을 검증할 테스트와 회귀 확인 범위를 제안합니다.';
  }
}

export class DesignReviewerRoleNeed extends DynamicWorkflowRoleNeedModel {
  constructor(snapshot: DynamicWorkflowRoleNeed) {
    super(snapshot);
  }

  purpose(): string {
    return 'UI/UX, 접근성, 일관성 관점에서 작업 산출물을 검토합니다.';
  }
}

export class ContextScoutRoleNeed extends DynamicWorkflowRoleNeedModel {
  constructor(snapshot: DynamicWorkflowRoleNeed) {
    super(snapshot);
  }

  purpose(): string {
    return '작업을 진행하기 위해 추가로 필요한 context ref 후보를 정리합니다.';
  }
}

export class DomainSpecialistRoleNeed extends DynamicWorkflowRoleNeedModel {
  constructor(snapshot: DynamicWorkflowRoleNeed) {
    super(snapshot);
  }

  purpose(): string {
    return '복합 capability가 필요한 작업 범위를 전문 관점에서 분해합니다.';
  }
}

export function dynamicWorkflowRoleNeedOf(need: DynamicWorkflowRoleNeed): DynamicWorkflowRoleNeedModel {
  switch (need.role) {
    case 'implementation_planner':
      return new ImplementationPlannerRoleNeed(need);
    case 'risk_reviewer':
      return new RiskReviewerRoleNeed(need);
    case 'test_planner':
      return new TestPlannerRoleNeed(need);
    case 'design_reviewer':
      return new DesignReviewerRoleNeed(need);
    case 'context_scout':
      return new ContextScoutRoleNeed(need);
    case 'domain_specialist':
      return new DomainSpecialistRoleNeed(need);
  }
}

export interface AgentCapabilityScore {
  readonly agentId: string;
  readonly score: number;
  readonly matchedCapabilities: readonly string[];
  readonly matchedOutputKinds: readonly string[];
  readonly matchedContextKinds: readonly string[];
  readonly reasons: readonly string[];
}

export interface AgentCapabilityCoverageReport {
  readonly requiredCapabilities: readonly string[];
  readonly coveredCapabilities: readonly string[];
  readonly missingCapabilities: readonly string[];
  readonly candidateScores: readonly AgentCapabilityScore[];
  readonly coverageRatio: number;
}

export type RuntimeConfidenceDimensions = Readonly<{
  ambiguity: ConfidenceDimensionScore;
  domainComplexity: ConfidenceDimensionScore;
  risk: ConfidenceDimensionScore;
  contextSufficiency: ConfidenceDimensionScore;
  executionReadiness: ConfidenceDimensionScore;
  verifiability: ConfidenceDimensionScore;
}>;
