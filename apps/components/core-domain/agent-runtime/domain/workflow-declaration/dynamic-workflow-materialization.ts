export type DynamicWorkflowMaterializationExpectedOutput =
  | 'implementation_plan'
  | 'workspace_edit_plan'
  | 'risk_review'
  | 'test_plan'
  | 'design_feedback'
  | 'context_request'
  | 'final_answer';

export type DynamicWorkflowMaterializationNodeTier = 'team' | 'personal' | 'dynamic';
export type DynamicWorkflowMaterializationNodeSource = 'registered-agent' | 'ai-generated';

export interface DynamicWorkflowArtifactSkillSelection {
  readonly priority?: number;
  readonly workAreas?: readonly string[];
  readonly loadMode?: string;
}

export interface DynamicWorkflowArtifactSkillRef {
  readonly name: string;
  readonly packageRef?: string;
  readonly standard?: string;
  readonly descriptorPath?: string;
  readonly source?: string;
  readonly path?: string;
  readonly description?: string;
  readonly loadMode?: string;
  readonly selection?: DynamicWorkflowArtifactSkillSelection;
  readonly policyOverlay?: unknown;
}

export interface DynamicWorkflowArtifactMcpCapabilitySnapshot {
  readonly tools: readonly string[];
  readonly resources: readonly string[];
  readonly prompts: readonly string[];
  readonly requiresConsent?: boolean;
  readonly descriptorHash?: string;
  readonly approvedDescriptorHash?: string;
  readonly source?: string;
  readonly approvedSource?: string;
  readonly version?: string;
  readonly approvedVersion?: string;
}

export interface DynamicWorkflowArtifactMcpRef {
  readonly name: string;
  readonly serverName?: string;
  readonly transport?: string;
  readonly command?: string;
  readonly args?: readonly string[];
  readonly url?: string;
  readonly trust?: string;
  readonly source?: string;
  readonly description?: string;
  readonly requiresApproval?: boolean;
  readonly capabilitySnapshot?: DynamicWorkflowArtifactMcpCapabilitySnapshot;
}

export interface DynamicWorkflowArtifactAssistantHookRef {
  readonly name: string;
  readonly source?: string;
  readonly path?: string;
  readonly description?: string;
  readonly trigger?: string;
  readonly loadMode?: string;
  readonly policyOverlay?: unknown;
}

export interface DynamicWorkflowMaterializationAgentCandidate {
  readonly id: string;
  readonly name?: string;
  readonly tier?: 'team' | 'personal';
  readonly scope?: readonly string[];
  readonly description?: string;
  readonly skills?: readonly string[];
  readonly mcps?: readonly string[];
  readonly assistantHooks?: readonly string[];
  readonly skillRefs?: readonly DynamicWorkflowArtifactSkillRef[];
  readonly mcpRefs?: readonly DynamicWorkflowArtifactMcpRef[];
  readonly assistantHookRefs?: readonly DynamicWorkflowArtifactAssistantHookRef[];
  readonly preferredRoutes?: readonly string[];
  readonly outputKinds?: readonly string[];
  readonly riskProfile?: string;
}

function cloneAgentCandidate(
  candidate: DynamicWorkflowMaterializationAgentCandidate,
): DynamicWorkflowMaterializationAgentCandidate {
  return {
    ...candidate,
    scope: candidate.scope ? [...candidate.scope] : undefined,
    skills: candidate.skills ? [...candidate.skills] : undefined,
    mcps: candidate.mcps ? [...candidate.mcps] : undefined,
    assistantHooks: candidate.assistantHooks ? [...candidate.assistantHooks] : undefined,
    skillRefs: candidate.skillRefs ? candidate.skillRefs.map(cloneArtifactSkillRef) : undefined,
    mcpRefs: candidate.mcpRefs ? candidate.mcpRefs.map(cloneArtifactMcpRef) : undefined,
    assistantHookRefs: candidate.assistantHookRefs
      ? candidate.assistantHookRefs.map(cloneArtifactAssistantHookRef)
      : undefined,
    preferredRoutes: candidate.preferredRoutes ? [...candidate.preferredRoutes] : undefined,
    outputKinds: candidate.outputKinds ? [...candidate.outputKinds] : undefined,
  };
}

function cloneArtifactSkillRef(
  ref: DynamicWorkflowArtifactSkillRef,
): DynamicWorkflowArtifactSkillRef {
  return {
    ...ref,
    selection: ref.selection
      ? {
          ...ref.selection,
          workAreas: ref.selection.workAreas ? [...ref.selection.workAreas] : undefined,
        }
      : undefined,
  };
}

function cloneArtifactMcpCapabilitySnapshot(
  snapshot: DynamicWorkflowArtifactMcpCapabilitySnapshot | undefined,
): DynamicWorkflowArtifactMcpCapabilitySnapshot | undefined {
  if (!snapshot) return undefined;
  return {
    ...snapshot,
    tools: [...snapshot.tools],
    resources: [...snapshot.resources],
    prompts: [...snapshot.prompts],
  };
}

function cloneArtifactMcpRef(ref: DynamicWorkflowArtifactMcpRef): DynamicWorkflowArtifactMcpRef {
  return {
    ...ref,
    args: ref.args ? [...ref.args] : undefined,
    capabilitySnapshot: cloneArtifactMcpCapabilitySnapshot(ref.capabilitySnapshot),
  };
}

function cloneArtifactAssistantHookRef(
  ref: DynamicWorkflowArtifactAssistantHookRef,
): DynamicWorkflowArtifactAssistantHookRef {
  return { ...ref };
}

export class DynamicWorkflowAgentCandidateRoster {
  private constructor(
    private readonly candidatesValue: readonly DynamicWorkflowMaterializationAgentCandidate[],
  ) {}

  static fromCandidates(
    candidates?: readonly DynamicWorkflowMaterializationAgentCandidate[],
  ): DynamicWorkflowAgentCandidateRoster {
    return new DynamicWorkflowAgentCandidateRoster((candidates ?? []).map(cloneAgentCandidate));
  }

  candidates(): readonly DynamicWorkflowMaterializationAgentCandidate[] {
    return this.candidatesValue.map(cloneAgentCandidate);
  }

  empty(): boolean {
    return this.candidatesValue.length === 0;
  }

  capabilityCards(): readonly DynamicWorkflowAgentCapabilityCard[] {
    return DynamicWorkflowAgentCapabilityCatalog.fromCandidates(this.candidatesValue);
  }
}

export interface DynamicWorkflowAgentCapabilityCard {
  readonly id: string;
  readonly name: string;
  readonly tier: 'team' | 'personal';
  readonly scope: readonly string[];
  readonly description?: string;
  readonly skills: readonly string[];
  readonly mcps: readonly string[];
  readonly assistantHooks: readonly string[];
  readonly skillRefs?: readonly DynamicWorkflowArtifactSkillRef[];
  readonly mcpRefs?: readonly DynamicWorkflowArtifactMcpRef[];
  readonly assistantHookRefs?: readonly DynamicWorkflowArtifactAssistantHookRef[];
  readonly preferredRoutes: readonly string[];
  readonly outputKinds: readonly string[];
  readonly riskProfile?: string;
}

export interface DynamicWorkflowMaterializationNode {
  readonly nodeId: string;
  readonly agentId?: string;
  readonly tier: DynamicWorkflowMaterializationNodeTier;
  readonly role: string;
  readonly purpose: string;
  readonly source: DynamicWorkflowMaterializationNodeSource;
  readonly requiredContextKinds: readonly string[];
  readonly expectedOutput: DynamicWorkflowMaterializationExpectedOutput;
}

export interface DynamicWorkflowMaterializationEdge {
  readonly fromNodeId: string;
  readonly toNodeId: string;
  readonly handoffStrategy:
    | 'selected_context'
    | 'output_summary'
    | 'diff_summary'
    | 'review_gate'
    | 'context_request';
  readonly reason: string;
}

export interface DynamicWorkflowMaterializationPlan {
  readonly id: string;
  readonly decision: string;
  readonly nodes: readonly DynamicWorkflowMaterializationNode[];
  readonly edges: readonly DynamicWorkflowMaterializationEdge[];
  readonly policy: {
    readonly spawnBudget: number;
    readonly requiresApproval: boolean;
  };
}

export class DynamicWorkflowPreparationRefs {
  private constructor(private readonly sourceRefId: string) {}

  static fromSource(input: { readonly sourceId: string }): DynamicWorkflowPreparationRefs {
    return new DynamicWorkflowPreparationRefs(normalizePreparationSourceId(input.sourceId));
  }

  planId(): string {
    return `${this.sourceRefId}-dynwf`;
  }

  materializationId(): string {
    return `${this.sourceRefId}-dynwfmat`;
  }
}

export class DynamicWorkflowPreparationMaterial {
  private readonly roster: DynamicWorkflowAgentCandidateRoster;
  private readonly refs: DynamicWorkflowPreparationRefs;

  private constructor(input: {
    readonly roster: DynamicWorkflowAgentCandidateRoster;
    readonly refs: DynamicWorkflowPreparationRefs;
  }) {
    this.roster = input.roster;
    this.refs = input.refs;
  }

  static from(input: {
    readonly sourceId: string;
    readonly agentCandidates?: readonly DynamicWorkflowMaterializationAgentCandidate[];
  }): DynamicWorkflowPreparationMaterial {
    return new DynamicWorkflowPreparationMaterial({
      roster: DynamicWorkflowAgentCandidateRoster.fromCandidates(input.agentCandidates),
      refs: DynamicWorkflowPreparationRefs.fromSource({ sourceId: input.sourceId }),
    });
  }

  capabilityCards(): readonly DynamicWorkflowAgentCapabilityCard[] {
    return this.roster.capabilityCards();
  }

  planningCapabilityCards(): readonly DynamicWorkflowAgentCapabilityCard[] {
    return this.capabilityCards();
  }

  materializationCapabilityCards(): readonly DynamicWorkflowAgentCapabilityCard[] {
    return this.capabilityCards();
  }

  candidates(): readonly DynamicWorkflowMaterializationAgentCandidate[] {
    return this.roster.candidates();
  }

  planningCandidates(): readonly DynamicWorkflowMaterializationAgentCandidate[] {
    return this.candidates();
  }

  planId(): string {
    return this.refs.planId();
  }

  planningId(): string {
    return this.planId();
  }

  materializationId(): string {
    return this.refs.materializationId();
  }

  hasCandidates(): boolean {
    return !this.roster.empty();
  }
}

export interface DynamicWorkflowValidationFinding {
  readonly code:
    | 'missing_agent'
    | 'unknown_agent'
    | 'invalid_dynamic_agent'
    | 'spawn_budget_exceeded'
    | 'duplicate_node'
    | 'dangling_edge'
    | 'approval_required'
    | 'empty_plan';
  readonly severity: 'warning' | 'block';
  readonly message: string;
  readonly nodeId?: string;
}

export interface DynamicWorkflowValidationReport {
  readonly status: 'valid' | 'warning' | 'blocked';
  readonly findings: readonly DynamicWorkflowValidationFinding[];
  readonly acceptedNodeIds: readonly string[];
  readonly blockedNodeIds: readonly string[];
}

export interface MaterializationReadinessSnapshot {
  readonly canMaterialize: boolean;
  readonly requiresApproval: boolean;
  readonly status: DynamicWorkflowValidationReport['status'];
  readonly findings: readonly DynamicWorkflowValidationFinding[];
  readonly acceptedNodeIds: readonly string[];
  readonly blockedNodeIds: readonly string[];
}

export interface DynamicWorkflowMaterializationToolLoad {
  readonly capability: string;
  readonly status: string;
}

export interface DynamicAgentToolAllowanceSnapshot {
  readonly expectedOutput: DynamicWorkflowMaterializationExpectedOutput;
  readonly selectedTools: readonly string[];
  readonly allowedTools: readonly string[];
  readonly deniedCapabilities: readonly string[];
}

export interface DynamicAgentDescriptor {
  readonly id: string;
  readonly role: string;
  readonly purpose: string;
  readonly instructions: string;
  readonly outputContract: DynamicWorkflowMaterializationExpectedOutput;
  readonly allowedContextKinds: readonly string[];
  readonly allowedTools: readonly string[];
  readonly deniedCapabilities: readonly string[];
  readonly ttl: 'run' | 'session';
  readonly runtimeSkills?: readonly DynamicAgentRuntimeSkillDescriptor[];
}

export interface DynamicAgentRuntimeSkillDescriptor {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly instructions: string;
  readonly source: 'mission_goal_runtime';
  readonly lifetime: 'run';
  readonly missionId?: string;
  readonly goalId: string;
  readonly knowledgeRefs: readonly string[];
  readonly successEvidence: readonly string[];
  readonly stopConditions: readonly string[];
  readonly effectClaims: readonly {
    readonly resource: string;
    readonly mode: 'read' | 'write' | 'exclusive';
  }[];
}

export interface MaterializedDynamicWorkflowNode {
  readonly nodeId: string;
  readonly agentId?: string;
  readonly tier: DynamicWorkflowMaterializationNodeTier;
  readonly role: string;
  readonly label: string;
  readonly purpose: string;
  readonly instruction: string;
  readonly expectedOutput: DynamicWorkflowMaterializationExpectedOutput;
  readonly requiredContextKinds: readonly string[];
  readonly source: DynamicWorkflowMaterializationNodeSource;
  readonly providerId?: string;
  readonly model?: string;
  readonly dynamicAgent?: DynamicAgentDescriptor;
}

export interface MaterializedDynamicWorkflowPlan {
  readonly id: string;
  readonly workflowPlanId: string;
  readonly status: 'materialized' | 'blocked';
  readonly nodes: readonly MaterializedDynamicWorkflowNode[];
  readonly edges: readonly DynamicWorkflowMaterializationEdge[];
  readonly validation: DynamicWorkflowValidationReport;
}

export interface MaterializedWorkflowOverviewSnapshot {
  readonly id: string;
  readonly workflowPlanId: string;
  readonly status: MaterializedDynamicWorkflowPlan['status'];
  readonly materialized: boolean;
  readonly blocked: boolean;
  readonly nodeCount: number;
  readonly edgeCount: number;
  readonly dynamicNodeCount: number;
  readonly registeredNodeCount: number;
  readonly validationStatus: DynamicWorkflowValidationReport['status'];
  readonly findingCount: number;
  readonly nodeIds: readonly string[];
  readonly dynamicAgentIds: readonly string[];
}

const DENIED_DYNAMIC_CAPABILITIES = [
  'workspace.edit',
  'workspace_write',
  'shell.command',
  'mcp.write',
  'external.write',
] as const;

const SELECTED_TOOL_STATUSES = new Set(['selected', 'allowed', 'loaded']);

function cloneValidationFinding(
  finding: DynamicWorkflowValidationFinding,
): DynamicWorkflowValidationFinding {
  return { ...finding };
}

function cloneValidationReport(
  report: DynamicWorkflowValidationReport,
): DynamicWorkflowValidationReport {
  return {
    status: report.status,
    findings: report.findings.map(cloneValidationFinding),
    acceptedNodeIds: [...report.acceptedNodeIds],
    blockedNodeIds: [...report.blockedNodeIds],
  };
}

function cloneDynamicAgent(agent: DynamicAgentDescriptor): DynamicAgentDescriptor {
  return {
    ...agent,
    allowedContextKinds: [...agent.allowedContextKinds],
    allowedTools: [...agent.allowedTools],
    deniedCapabilities: [...agent.deniedCapabilities],
    runtimeSkills: agent.runtimeSkills?.map(skill => ({
      ...skill,
      knowledgeRefs: [...(skill.knowledgeRefs ?? [])],
      successEvidence: [...skill.successEvidence],
      stopConditions: [...skill.stopConditions],
      effectClaims: skill.effectClaims.map(claim => ({ ...claim })),
    })),
  };
}

function cloneMaterializedWorkflowNode(
  node: MaterializedDynamicWorkflowNode,
): MaterializedDynamicWorkflowNode {
  return {
    ...node,
    requiredContextKinds: [...node.requiredContextKinds],
    dynamicAgent: node.dynamicAgent ? cloneDynamicAgent(node.dynamicAgent) : undefined,
  };
}

function cloneMaterializedWorkflow(
  workflow: MaterializedDynamicWorkflowPlan,
): MaterializedDynamicWorkflowPlan {
  return {
    ...workflow,
    nodes: workflow.nodes.map(cloneMaterializedWorkflowNode),
    edges: workflow.edges.map(edge => ({ ...edge })),
    validation: cloneValidationReport(workflow.validation),
  };
}

function outputKindsFor(scope: readonly string[]): readonly string[] {
  const kinds = new Set<string>();
  const aliases: Readonly<Record<string, readonly string[]>> = {
    code: ['workspace_edit_plan'],
    front: ['workspace_edit_plan', 'design_feedback'],
    frontend: ['workspace_edit_plan', 'design_feedback'],
    backend: ['workspace_edit_plan'],
    engineer: ['workspace_edit_plan'],
    implementation: ['workspace_edit_plan'],
    risk: ['risk_review'],
    review: ['risk_review'],
    security: ['risk_review'],
    quality: ['risk_review'],
    test: ['test_plan'],
    qa: ['test_plan'],
    verification: ['test_plan'],
    design: ['design_feedback'],
    ui: ['design_feedback'],
    ux: ['design_feedback'],
    a11y: ['design_feedback'],
    accessibility: ['design_feedback'],
  };
  for (const item of scope) {
    for (const outputKind of aliases[item.toLowerCase()] ?? []) kinds.add(outputKind);
  }
  return kinds.size > 0 ? [...kinds] : ['final_answer'];
}

function validationStatus(
  findings: readonly DynamicWorkflowValidationFinding[],
): DynamicWorkflowValidationReport['status'] {
  if (findings.some(finding => finding.severity === 'block')) return 'blocked';
  if (findings.length > 0) return 'warning';
  return 'valid';
}

export class MaterializationReadiness {
  private constructor(private readonly report: DynamicWorkflowValidationReport) {}

  static from(report: DynamicWorkflowValidationReport): MaterializationReadiness {
    return new MaterializationReadiness(cloneValidationReport(report));
  }

  canMaterialize(): boolean {
    return this.report.status !== 'blocked';
  }

  requiresApproval(): boolean {
    return this.report.findings.some(finding => finding.code === 'approval_required');
  }

  acceptedNodeIds(): readonly string[] {
    return [...this.report.acceptedNodeIds];
  }

  materializedStatus(): MaterializedDynamicWorkflowPlan['status'] {
    return this.canMaterialize() ? 'materialized' : 'blocked';
  }

  snapshot(): MaterializationReadinessSnapshot {
    return {
      canMaterialize: this.canMaterialize(),
      requiresApproval: this.requiresApproval(),
      status: this.report.status,
      findings: this.report.findings.map(cloneValidationFinding),
      acceptedNodeIds: [...this.report.acceptedNodeIds],
      blockedNodeIds: [...this.report.blockedNodeIds],
    };
  }
}

export class MaterializedWorkflowOverview {
  private constructor(private readonly value: MaterializedWorkflowOverviewSnapshot) {}

  static from(workflow: MaterializedDynamicWorkflowPlan): MaterializedWorkflowOverview {
    const snapshot = cloneMaterializedWorkflow(workflow);
    const dynamicNodes = snapshot.nodes.filter(node => node.tier === 'dynamic');
    const registeredNodes = snapshot.nodes.filter(node => node.tier !== 'dynamic');
    return new MaterializedWorkflowOverview({
      id: snapshot.id,
      workflowPlanId: snapshot.workflowPlanId,
      status: snapshot.status,
      materialized: snapshot.status === 'materialized',
      blocked: snapshot.status === 'blocked',
      nodeCount: snapshot.nodes.length,
      edgeCount: snapshot.edges.length,
      dynamicNodeCount: dynamicNodes.length,
      registeredNodeCount: registeredNodes.length,
      validationStatus: snapshot.validation.status,
      findingCount: snapshot.validation.findings.length,
      nodeIds: snapshot.nodes.map(node => node.nodeId),
      dynamicAgentIds: dynamicNodes
        .map(node => node.dynamicAgent?.id)
        .filter((id): id is string => id !== undefined),
    });
  }

  id(): string {
    return this.value.id;
  }

  workflowPlanId(): string {
    return this.value.workflowPlanId;
  }

  status(): MaterializedDynamicWorkflowPlan['status'] {
    return this.value.status;
  }

  materialized(): boolean {
    return this.value.materialized;
  }

  blocked(): boolean {
    return this.value.blocked;
  }

  nodeCount(): number {
    return this.value.nodeCount;
  }

  edgeCount(): number {
    return this.value.edgeCount;
  }

  dynamicNodeCount(): number {
    return this.value.dynamicNodeCount;
  }

  registeredNodeCount(): number {
    return this.value.registeredNodeCount;
  }

  validationStatus(): DynamicWorkflowValidationReport['status'] {
    return this.value.validationStatus;
  }

  findingCount(): number {
    return this.value.findingCount;
  }

  nodeIds(): readonly string[] {
    return [...this.value.nodeIds];
  }

  dynamicAgentIds(): readonly string[] {
    return [...this.value.dynamicAgentIds];
  }

  snapshot(): MaterializedWorkflowOverviewSnapshot {
    return {
      ...this.value,
      nodeIds: this.nodeIds(),
      dynamicAgentIds: this.dynamicAgentIds(),
    };
  }
}

export class DynamicWorkflowPlanValidationOutcome {
  private constructor(private readonly reportValue: DynamicWorkflowValidationReport) {}

  static from(report: DynamicWorkflowValidationReport): DynamicWorkflowPlanValidationOutcome {
    return new DynamicWorkflowPlanValidationOutcome(cloneValidationReport(report));
  }

  status(): DynamicWorkflowValidationReport['status'] {
    return this.reportValue.status;
  }

  blocked(): boolean {
    return this.reportValue.status === 'blocked';
  }

  warning(): boolean {
    return this.reportValue.status === 'warning';
  }

  findingCount(): number {
    return this.reportValue.findings.length;
  }

  acceptedNodeIds(): readonly string[] {
    return [...this.reportValue.acceptedNodeIds];
  }

  blockedNodeIds(): readonly string[] {
    return [...this.reportValue.blockedNodeIds];
  }

  readiness(): MaterializationReadiness {
    return MaterializationReadiness.from(this.reportValue);
  }

  report(): DynamicWorkflowValidationReport {
    return cloneValidationReport(this.reportValue);
  }
}

function selectedToolCapabilities(
  toolLoads: readonly DynamicWorkflowMaterializationToolLoad[],
): readonly string[] {
  return toolLoads
    .filter(tool => SELECTED_TOOL_STATUSES.has(tool.status))
    .map(tool => tool.capability)
    .filter(capability => !DENIED_DYNAMIC_CAPABILITIES.some(denied => capability.includes(denied)));
}

function normalizePreparationSourceId(sourceId: string): string {
  const normalized = sourceId.trim();

  if (!normalized) {
    throw new Error('Dynamic workflow preparation source id is required.');
  }

  return normalized;
}

export class DynamicAgentToolAllowance {
  private constructor(private readonly value: DynamicAgentToolAllowanceSnapshot) {}

  static from(input: {
    readonly expectedOutput: DynamicWorkflowMaterializationExpectedOutput;
    readonly toolLoads: readonly DynamicWorkflowMaterializationToolLoad[];
  }): DynamicAgentToolAllowance {
    const selectedTools = selectedToolCapabilities(input.toolLoads);
    return new DynamicAgentToolAllowance({
      expectedOutput: input.expectedOutput,
      selectedTools,
      allowedTools:
        input.expectedOutput === 'workspace_edit_plan'
          ? [...new Set([...selectedTools, 'workspace.edit.proposal'])]
          : [...new Set(selectedTools)],
      deniedCapabilities: [...DENIED_DYNAMIC_CAPABILITIES],
    });
  }

  expectedOutput(): DynamicWorkflowMaterializationExpectedOutput {
    return this.value.expectedOutput;
  }

  selectedTools(): readonly string[] {
    return [...this.value.selectedTools];
  }

  allowedTools(): readonly string[] {
    return [...this.value.allowedTools];
  }

  deniedCapabilities(): readonly string[] {
    return [...this.value.deniedCapabilities];
  }

  snapshot(): DynamicAgentToolAllowanceSnapshot {
    return {
      expectedOutput: this.value.expectedOutput,
      selectedTools: this.selectedTools(),
      allowedTools: this.allowedTools(),
      deniedCapabilities: this.deniedCapabilities(),
    };
  }
}

function instructionFor(input: {
  readonly userInstruction: string;
  readonly node: DynamicWorkflowMaterializationNode;
}): string {
  return [
    `역할: ${input.node.role}`,
    `목적: ${input.node.purpose}`,
    `사용자 요청: ${input.userInstruction}`,
    `예상 산출물: ${input.node.expectedOutput}`,
    `필요 context 종류: ${input.node.requiredContextKinds.join(', ') || '명시 없음'}`,
    '전달받은 handoff package와 selected context만 근거로 판단하고, 전체 대화나 다른 agent의 내부 추론은 요구하지 마세요.',
  ].join('\n');
}

function labelFor(
  node: DynamicWorkflowMaterializationNode,
  agent?: DynamicWorkflowAgentCapabilityCard,
): string {
  if (agent) return agent.name;
  return node.role
    .split('_')
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export class DynamicWorkflowAgentCapabilityCatalog {
  static fromCandidates(
    candidates?: readonly DynamicWorkflowMaterializationAgentCandidate[],
  ): DynamicWorkflowAgentCapabilityCard[] {
    return (candidates ?? [])
      .filter(candidate => candidate.id)
      .map(candidate => {
        const scope = candidate.scope ? [...candidate.scope] : [];
        return {
          id: candidate.id,
          name: candidate.name ?? candidate.id,
          tier: candidate.tier ?? 'team',
          scope,
          description: candidate.description,
          skills: candidate.skills ? [...candidate.skills] : [],
          mcps: candidate.mcps ? [...candidate.mcps] : [],
          assistantHooks: candidate.assistantHooks ? [...candidate.assistantHooks] : [],
          ...(candidate.skillRefs?.length
            ? { skillRefs: candidate.skillRefs.map(cloneArtifactSkillRef) }
            : {}),
          ...(candidate.mcpRefs?.length
            ? { mcpRefs: candidate.mcpRefs.map(cloneArtifactMcpRef) }
            : {}),
          ...(candidate.assistantHookRefs?.length
            ? { assistantHookRefs: candidate.assistantHookRefs.map(cloneArtifactAssistantHookRef) }
            : {}),
          preferredRoutes: candidate.preferredRoutes ? [...candidate.preferredRoutes] : [],
          outputKinds: candidate.outputKinds ? [...candidate.outputKinds] : outputKindsFor(scope),
          riskProfile: candidate.riskProfile,
        };
      });
  }
}

export class DynamicWorkflowPlanValidation {
  static outcome(input: {
    readonly plan: DynamicWorkflowMaterializationPlan;
    readonly availableAgents: readonly DynamicWorkflowAgentCapabilityCard[];
    readonly allowApprovalRequired?: boolean;
  }): DynamicWorkflowPlanValidationOutcome {
    const findings: DynamicWorkflowValidationFinding[] = [];
    const nodeIds = new Set<string>();
    const duplicatedNodeIds = new Set<string>();
    const availableAgentIds = new Set(input.availableAgents.map(agent => agent.id));
    const blockedNodeIds = new Set<string>();

    if (
      input.plan.nodes.length === 0 &&
      input.plan.decision !== 'stop' &&
      input.plan.decision !== 'request_context'
    ) {
      findings.push({
        code: 'empty_plan',
        severity: 'block',
        message: '실행 가능한 workflow node가 없습니다.',
      });
    }

    if (input.plan.nodes.length > input.plan.policy.spawnBudget) {
      findings.push({
        code: 'spawn_budget_exceeded',
        severity: 'block',
        message: `workflow node ${input.plan.nodes.length}개가 spawn budget ${input.plan.policy.spawnBudget}을 초과합니다.`,
      });
    }

    for (const node of input.plan.nodes) {
      if (nodeIds.has(node.nodeId)) {
        duplicatedNodeIds.add(node.nodeId);
        blockedNodeIds.add(node.nodeId);
        findings.push({
          code: 'duplicate_node',
          severity: 'block',
          nodeId: node.nodeId,
          message: `중복 workflow node id입니다: ${node.nodeId}`,
        });
      }
      nodeIds.add(node.nodeId);

      if (node.tier === 'dynamic') {
        if (node.agentId || node.source !== 'ai-generated') {
          blockedNodeIds.add(node.nodeId);
          findings.push({
            code: 'invalid_dynamic_agent',
            severity: 'block',
            nodeId: node.nodeId,
            message: 'dynamic node는 등록 agent id를 갖지 않고 ai-generated source여야 합니다.',
          });
        }
        continue;
      }

      if (!node.agentId) {
        blockedNodeIds.add(node.nodeId);
        findings.push({
          code: 'missing_agent',
          severity: 'block',
          nodeId: node.nodeId,
          message: 'registered node에는 agentId가 필요합니다.',
        });
        continue;
      }

      if (!availableAgentIds.has(node.agentId)) {
        blockedNodeIds.add(node.nodeId);
        findings.push({
          code: 'unknown_agent',
          severity: 'block',
          nodeId: node.nodeId,
          message: `등록되지 않은 agent를 참조합니다: ${node.agentId}`,
        });
      }
    }

    for (const edge of input.plan.edges) {
      if (!nodeIds.has(edge.fromNodeId) || !nodeIds.has(edge.toNodeId)) {
        findings.push({
          code: 'dangling_edge',
          severity: 'block',
          message: `존재하지 않는 workflow node를 edge가 참조합니다: ${edge.fromNodeId} -> ${edge.toNodeId}`,
        });
      }
    }

    if (input.plan.policy.requiresApproval && !input.allowApprovalRequired) {
      findings.push({
        code: 'approval_required',
        severity: 'warning',
        message: 'workflow plan이 approval gate를 요구합니다.',
      });
    }

    const acceptedNodeIds = input.plan.nodes
      .filter(node => !blockedNodeIds.has(node.nodeId) && !duplicatedNodeIds.has(node.nodeId))
      .map(node => node.nodeId);

    return DynamicWorkflowPlanValidationOutcome.from({
      status: validationStatus(findings),
      findings,
      acceptedNodeIds,
      blockedNodeIds: [...blockedNodeIds],
    });
  }

  static evaluate(input: {
    readonly plan: DynamicWorkflowMaterializationPlan;
    readonly availableAgents: readonly DynamicWorkflowAgentCapabilityCard[];
    readonly allowApprovalRequired?: boolean;
  }): DynamicWorkflowValidationReport {
    return DynamicWorkflowPlanValidation.outcome(input).report();
  }
}

export class DynamicWorkflowPlanMaterialization {
  static materialize(input: {
    readonly id: string;
    readonly plan: DynamicWorkflowMaterializationPlan;
    readonly userInstruction: string;
    readonly toolLoads: readonly DynamicWorkflowMaterializationToolLoad[];
    readonly availableAgents: readonly DynamicWorkflowAgentCapabilityCard[];
    readonly validation: DynamicWorkflowValidationReport;
  }): MaterializedDynamicWorkflowPlan {
    const agentsById = new Map(input.availableAgents.map(agent => [agent.id, agent]));
    const readiness = MaterializationReadiness.from(input.validation);
    const acceptedNodeIds = new Set(readiness.acceptedNodeIds());
    const nodes = input.plan.nodes
      .filter(node => acceptedNodeIds.has(node.nodeId))
      .map(node =>
        DynamicWorkflowPlanMaterialization.materializedNodeFor({
          userInstruction: input.userInstruction,
          toolLoads: input.toolLoads,
          node,
          agent: node.agentId ? agentsById.get(node.agentId) : undefined,
          planId: input.plan.id,
        }),
      );
    return {
      id: input.id,
      workflowPlanId: input.plan.id,
      status: readiness.materializedStatus(),
      nodes,
      edges: input.plan.edges.filter(
        edge => acceptedNodeIds.has(edge.fromNodeId) && acceptedNodeIds.has(edge.toNodeId),
      ),
      validation: input.validation,
    };
  }

  private static materializedNodeFor(input: {
    readonly userInstruction: string;
    readonly toolLoads: readonly DynamicWorkflowMaterializationToolLoad[];
    readonly node: DynamicWorkflowMaterializationNode;
    readonly agent?: DynamicWorkflowAgentCapabilityCard;
    readonly planId: string;
  }): MaterializedDynamicWorkflowNode {
    const instruction = instructionFor({
      userInstruction: input.userInstruction,
      node: input.node,
    });
    return {
      nodeId: input.node.nodeId,
      agentId: input.node.agentId,
      tier: input.node.tier,
      role: input.node.role,
      label: labelFor(input.node, input.agent),
      purpose: input.node.purpose,
      instruction,
      expectedOutput: input.node.expectedOutput,
      requiredContextKinds: input.node.requiredContextKinds,
      source: input.node.source,
      dynamicAgent:
        input.node.tier === 'dynamic'
          ? DynamicWorkflowPlanMaterialization.dynamicAgentDescriptor({
              planId: input.planId,
              node: input.node,
              instruction,
              toolLoads: input.toolLoads,
            })
          : undefined,
    };
  }

  private static dynamicAgentDescriptor(input: {
    readonly planId: string;
    readonly node: DynamicWorkflowMaterializationNode;
    readonly instruction: string;
    readonly toolLoads: readonly DynamicWorkflowMaterializationToolLoad[];
  }): DynamicAgentDescriptor {
    const toolAllowance = DynamicAgentToolAllowance.from({
      expectedOutput: input.node.expectedOutput,
      toolLoads: input.toolLoads,
    });
    return {
      id: `dynamic-${input.planId}-${input.node.role}`,
      role: input.node.role,
      purpose: input.node.purpose,
      instructions: input.instruction,
      outputContract: input.node.expectedOutput,
      allowedContextKinds: input.node.requiredContextKinds,
      allowedTools: toolAllowance.allowedTools(),
      deniedCapabilities: toolAllowance.deniedCapabilities(),
      ttl: 'run',
    };
  }
}
