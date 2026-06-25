import type {
  WorkAreaRole,
  CollabAgentEntry,
  ModelProvider,
  LocalWorkflowDeclaration,
} from '@collab/service-team';

// Re-export shared contracts so consumers can import from a single location.
export type {
  WorkAreaRole,
  TeamAgentPolicy,
  LocalAgentDefinition,
  CollabAgentEntry,
  ModelProvider,
  TeamAgentSettingsDto,
  LocalWorkflowDeclaration,
  ConfidenceLowConfidenceAction,
  ConfidencePolicy,
  PersonalAgentOverride,
  ModelAuthEntry,
  PersonalAgentSettingsDto,
  StepContextDto,
  WorkflowPlanTrigger,
  WorkflowPlanGate,
  WorkflowPlanStep,
  WorkflowWarning,
  WorkflowPlan,
  WorkflowValidationStatus,
  MergedWorkflowStep,
} from '@collab/service-team';

// ── YAML file envelope (server-only) ─────────────────────────────────────────

export interface CollabAgentsFile {
  kind: 'collab-agents';
  version: number;
  defaultModel: string;
  modelProviders: ModelProvider[];
  agents: CollabAgentEntry[];
  workflows: LocalWorkflowDeclaration[];
}
