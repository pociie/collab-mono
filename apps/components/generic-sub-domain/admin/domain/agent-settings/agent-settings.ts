// ── Agent settings DTOs shared between server and client ─────────────────────

export type WorkAreaRole =
  | 'plan'
  | 'design'
  | 'front'
  | 'back'
  | 'data'
  | 'devops'
  | 'review'
  | 'doc';

export interface TeamAgentPolicy {
  allowModelOverride: boolean;
  allowInstructionAppend: boolean;
  requiresApproval: boolean;
  preferredModel: string;
  preferredProvider?: string;
}

export interface LocalAgentDefinition {
  id: string;
  name?: string;
  tier: 'team' | 'personal';
  scope: string[];
  instructions?: string;
  skills?: string[];
  mcps?: string[];
  initScript?: string;
}

export interface CollabAgentEntry {
  agent: LocalAgentDefinition;
  policy: TeamAgentPolicy;
}

export interface ModelProvider {
  id: string;
  kind: 'anthropic' | 'openai' | 'ollama';
  baseUrl?: string;
  models: string[];
}

export interface WorkflowAIToolPolicy {
  executionProfile?: 'strict' | 'guided' | 'loosePersonal';
  webSearch?: 'disabled' | 'allowed';
  browserFetch?: 'disabled' | 'allowed';
  fileRead?: 'disabled' | 'workspaceOnly' | 'allowedRoots';
  shellCommand?: 'disabled' | 'readOnly' | 'allowed';
  workspaceEdit?: 'disabled' | 'proposalOnly' | 'allowed';
  providerNativeTools?: 'disabled' | 'allowed';
  approvedRoots?: string[];
  blockedPatterns?: string[];
}

export interface TeamAgentSettingsDto {
  teamId: string;
  defaultModel: string;
  modelProviders: ModelProvider[];
  entries: CollabAgentEntry[];
  declarations: LocalWorkflowDeclaration[];
  contextEvidence?: Record<string, readonly ContextEvidenceSource[]>;
}

export type ConfidenceLowConfidenceAction =
  | 'request_context'
  | 'add_review_agent'
  | 'request_approval'
  | 'stop';

export interface ConfidencePolicy {
  threshold: number;
  spawnBudgetHint: number;
  lowConfidenceAction: ConfidenceLowConfidenceAction;
}

export interface LocalWorkflowDeclaration {
  id: string;
  fromAgentId: string;
  toAgentId: string;
  spec: { trigger: string; context: string; autoRoute: boolean };
  policy: { maxSessionWait: string; maxCoordination: number };
  confidencePolicy?: ConfidencePolicy;
  markdown?: string;
}

export interface ContextEvidenceSource {
  kind:
    | 'workspace_setting'
    | 'workspace_file'
    | 'workspace_directory'
    | 'attached_file'
    | 'runtime_inspection'
    | 'runtime_manifest'
    | 'trace_event'
    | 'quality_profile'
    | 'metric_report'
    | 'routing_knowledge'
    | 'coordination_response';
  label: string;
  path?: string;
  sourceRef?: string;
  collection?: string;
  confidence?: number;
  policyStatus?: 'allowed' | 'needs_approval' | 'blocked';
  budgetStatus?: 'within_budget' | 'compact_required' | 'over_budget';
}

export interface PersonalAgentOverride {
  agentRole: WorkAreaRole;
  preferredModel?: string;
  preferredProvider?: string;
  additionalInstructions?: string;
}

export interface ModelAuthEntry {
  providerId: string;
  connectionRef?: string;
  selectedModel?: string;
  reasoningEffort?: 'low' | 'medium' | 'high';
  toolPolicy?: WorkflowAIToolPolicy;
  connectionMethod?: 'apiKey' | 'cli' | 'cloudSignin' | 'localHttp';
  credentialStatus?:
    | 'ready'
    | 'not_authenticated'
    | 'missing'
    | 'invalid'
    | 'unavailable'
    | 'unknown'
    | 'migration_required';
  capabilities?: Array<
    'text.generate' | 'code.generate' | 'image.generate' | 'image.edit' | 'image.evaluate'
  >;
  availableModels?: string[];
  /** Server-attested revision of the provider/account model catalog. */
  modelCatalogRevision?: string;
  authenticated?: boolean;
  /** @deprecated Write-only compatibility input. Public read responses redact this field. */
  apiKey?: string;
  baseUrl?: string;
  organization?: string;
  checkedAt?: string;
}

export interface PersonalAgentSettingsDto {
  userId: string;
  overrides: PersonalAgentOverride[];
  modelAuth: ModelAuthEntry[];
}

// ── Workflow step context (sent to server for AI modification parsing) ─────────

export interface StepContextDto {
  goalId: string;
  goalTitle: string;
  agentId: string;
  agentRole: WorkAreaRole;
  index: number;
}

// ── WorkflowPlan types ────────────────────────────────────────────────────────

export type WorkflowPlanTrigger = 'always' | 'upstream_complete' | 'approval_required';
export type WorkflowPlanGate = 'auto' | 'confirm';
export type WorkflowPatternId =
  | 'pipeline'
  | 'fan_out_fan_in'
  | 'expert_pool'
  | 'generator_validator'
  | 'supervisor'
  | 'hierarchical_delegation';

export interface WorkflowPatternDecision {
  workflowPattern: WorkflowPatternId;
  coordinationPolicyRef: string;
  topologyRequirement: 'architecture_only' | 'architecture_and_swarm';
  aggregationOwnerAgentId?: string;
  rationale: string;
  activationEvidence: string[];
  rejectedPatternIds: WorkflowPatternId[];
}

export interface WorkflowPlanStep {
  goalId: string;
  agentId: string;
  agentRole: WorkAreaRole;
  parallelWith: string[];
  trigger: WorkflowPlanTrigger;
  decisionGate: WorkflowPlanGate;
  harnessFlowId?: string;
  reasoning: string;
}

export interface WorkflowWarning {
  kind: 'scope_gap' | 'no_harness_flow' | 'low_confidence' | 'cycle_detected';
  message: string;
  goalId?: string;
}

export interface WorkflowPlan {
  missionId: string;
  generatedAt: string;
  source: 'llm' | 'fallback' | 'manual';
  reasoning: string;
  steps: WorkflowPlanStep[];
  confidence: number;
  risks: string[];
  warnings: WorkflowWarning[];
  workflowPatternDecision?: WorkflowPatternDecision;
}

export type WorkflowValidationStatus = 'approved' | 'approval_required' | 'blocked';

export interface MergedWorkflowStep {
  goalId: string;
  goalTitle: string;
  agentRole: WorkAreaRole;
  agentId: string;
  model: string;
  provider: string;
  systemPrompt: string;
  trigger: WorkflowPlanTrigger;
  requiresApproval: boolean;
  maxCoordination: number;
  parallelWith: string[];
  validationStatus: WorkflowValidationStatus;
  isModelOverridden: boolean;
  policySource: 'team' | 'personal';
}
