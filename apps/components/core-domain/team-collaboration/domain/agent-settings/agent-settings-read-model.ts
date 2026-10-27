import type { WorkAreaRole } from '../work-area/work-area-read-model.js';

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

export interface StepContextDto {
  goalId: string;
  goalTitle: string;
  agentId: string;
  agentRole: WorkAreaRole;
  index: number;
}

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

export const DEFAULT_MODEL_PROVIDERS: readonly ModelProvider[] = [
  {
    id: 'claude',
    kind: 'anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    models: ['claude-sonnet-4-6', 'claude-opus-4-8', 'claude-haiku-4-5-20251001'],
  },
  {
    id: 'codex',
    kind: 'openai',
    models: ['codex-mini-latest', 'o3', 'o4-mini'],
  },
  {
    id: 'ollama',
    kind: 'ollama',
    models: ['gemma4:31b-cloud'],
  },
] as const;

export function defaultModelProviders(): ModelProvider[] {
  return DEFAULT_MODEL_PROVIDERS.map(provider => ({
    ...provider,
    models: [...provider.models],
  }));
}
