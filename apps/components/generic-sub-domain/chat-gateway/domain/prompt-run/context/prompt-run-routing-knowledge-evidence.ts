export type PromptRunRuntimeKnowledgeProvider = 'none' | 'lightrag' | 'local_manifest' | string;

export interface PromptRunRuntimeKnowledgeDocument {
  readonly id: string;
  readonly title: string;
  readonly tags: readonly string[];
  readonly policyHints: readonly string[];
  readonly score: number;
}

export interface PromptRunRuntimeKnowledgeContext {
  readonly provider: PromptRunRuntimeKnowledgeProvider;
  readonly documentCount: number;
  readonly policyHints: readonly string[];
  readonly documents: readonly PromptRunRuntimeKnowledgeDocument[];
}

export type PromptRunDynamicWorkflowRole =
  | 'implementation_planner'
  | 'risk_reviewer'
  | 'test_planner'
  | 'design_reviewer'
  | 'context_scout'
  | 'domain_specialist';

export interface PromptRunRuntimeWorkflowKnowledgeEvidence {
  readonly id: string;
  readonly source: 'lightrag' | 'local_manifest';
  readonly supportsRoleNeeds: readonly PromptRunDynamicWorkflowRole[];
  readonly supportsCapabilities: readonly string[];
  readonly requiredContextKinds: readonly string[];
  readonly riskSignals: readonly string[];
  readonly verificationSignals: readonly string[];
  readonly confidence: number;
  readonly summary: string;
}

class PromptRunRuntimeKnowledgeDocumentEvidence {
  private readonly hints: Set<string>;
  private readonly tags: Set<string>;
  private readonly supportsRoleNeeds = new Set<PromptRunDynamicWorkflowRole>();
  private readonly supportsCapabilities = new Set<string>();
  private readonly requiredContextKinds = new Set<string>();
  private readonly riskSignals = new Set<string>();
  private readonly verificationSignals = new Set<string>();

  constructor(
    private readonly document: PromptRunRuntimeKnowledgeDocument,
    knowledgeHints: readonly string[],
  ) {
    this.hints = new Set([...knowledgeHints, ...document.policyHints]);
    this.tags = new Set(document.tags);
  }

  snapshot(source: PromptRunRuntimeWorkflowKnowledgeEvidence['source']): PromptRunRuntimeWorkflowKnowledgeEvidence {
    this.collectWorkspacePermissionGateEvidence();
    this.collectCoordinationEvidence();
    this.collectDesignArtifactEvidence();
    this.collectToolPolicyEvidence();
    this.collectRegressionEvidence();
    this.collectPlanInspectionEvidence();

    return {
      id: this.document.id,
      source,
      supportsRoleNeeds: [...this.supportsRoleNeeds],
      supportsCapabilities: [...this.supportsCapabilities],
      requiredContextKinds: [...this.requiredContextKinds],
      riskSignals: [...this.riskSignals],
      verificationSignals: [...this.verificationSignals],
      confidence: Math.max(0.1, Math.min(1, this.document.score)),
      summary: this.document.title,
    };
  }

  private collectWorkspacePermissionGateEvidence(): void {
    if (!this.has('workspace_write_should_surface_permission_gate', 'permission-gate')) return;
    this.supportsRoleNeeds.add('risk_reviewer');
    this.supportsCapabilities.add('risk.review');
    this.riskSignals.add('permission_gate');
    this.requiredContextKinds.add('workspace_file');
  }

  private collectCoordinationEvidence(): void {
    if (!this.has('subagent_permission_decision_should_create_coordination_surface', 'coordination')) return;
    this.supportsRoleNeeds.add('risk_reviewer');
    this.supportsCapabilities.add('quality.evaluate');
    this.riskSignals.add('agent_coordination');
    this.requiredContextKinds.add('handoff');
  }

  private collectDesignArtifactEvidence(): void {
    if (!this.has('design_artifact_requests_should_preserve_artifact_expectations', 'design-artifact')) return;
    this.supportsRoleNeeds.add('design_reviewer');
    this.supportsCapabilities.add('design.review');
    this.requiredContextKinds.add('mission_doc');
  }

  private collectToolPolicyEvidence(): void {
    if (!this.has('tool_execution_should_be_reflected_in_route_contract', 'tool-policy')) return;
    this.supportsRoleNeeds.add('risk_reviewer');
    this.supportsCapabilities.add('tool.policy.review');
    this.riskSignals.add('tool_policy');
    this.requiredContextKinds.add('tool_result');
  }

  private collectRegressionEvidence(): void {
    if (!this.has('known_failure_should_be_used_as_regression_evidence', 'failure')) return;
    this.supportsRoleNeeds.add('test_planner');
    this.supportsCapabilities.add('test.plan');
    this.verificationSignals.add('known_failure_regression');
    this.requiredContextKinds.add('mission_doc');
  }

  private collectPlanInspectionEvidence(): void {
    if (!this.tags.has('plan-inspection')) return;
    this.supportsCapabilities.add('implementation.plan');
    this.requiredContextKinds.add('mission_doc');
  }

  private has(policyHint: string, tag: string): boolean {
    return this.hints.has(policyHint) || this.tags.has(tag);
  }
}

export class PromptRunRoutingKnowledgeEvidenceProjection {
  private constructor(private readonly knowledge: PromptRunRuntimeKnowledgeContext) {}

  static from(knowledge: PromptRunRuntimeKnowledgeContext): PromptRunRoutingKnowledgeEvidenceProjection {
    return new PromptRunRoutingKnowledgeEvidenceProjection(knowledge);
  }

  runtimeWorkflowEvidence(): readonly PromptRunRuntimeWorkflowKnowledgeEvidence[] {
    if (this.knowledge.provider === 'none' || this.knowledge.documentCount === 0) return [];
    const source = this.knowledge.provider === 'lightrag' ? 'lightrag' : 'local_manifest';
    return this.knowledge.documents.map(document => new PromptRunRuntimeKnowledgeDocumentEvidence(
      document,
      this.knowledge.policyHints,
    ).snapshot(source));
  }
}
