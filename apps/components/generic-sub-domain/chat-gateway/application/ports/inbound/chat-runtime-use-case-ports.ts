import type {
  ContextRequestIntent,
  ContextSufficiencyVerdict,
  DynamicAgentDescriptor,
  DynamicWorkflowAgentCandidate,
  EvaluateHandoffEvidenceGate,
  EvaluateContextSufficiency,
  EvaluateContextSufficiencyInput,
  DynamicWorkflowConsensusMergeDecision,
  DynamicWorkflowExpectedOutput,
  DeriveRuntimeExecutionProfile,
  DeriveRuntimeExecutionProfileInput,
  DerivedRuntimeExecutionProfile,
  EvaluateRuntimeModeTransition,
  EvaluateRuntimeModeTransitionInput,
  GenerateAgentReply,
  GenerateStructuredOutput,
  MaterializedDynamicWorkflowPlan,
  MergeDynamicWorkflowConsensus,
  NegotiationResolutionAction,
  NegotiationSession,
  NegotiationSessionKind,
  NormalizeRuntimeWorkstreamCapability,
  PrepareDynamicWorkflowExecution,
  PrepareCompanionAgentTurn,
  ProjectAgentConsensusOutputs,
  RecordWorkflowObservation,
  PrepareRuntimeExecution,
  RuntimeExecutionPreparation,
  RuntimeExecutionPreparationInput,
  PrepareRuntimeModeModelExecution,
  PrepareRuntimeModeModelExecutionInput,
  PreparedRuntimeModeModelExecution,
  OpenRuntimeRouteSession,
  CloseRuntimeRouteSession,
  RuntimeRouteSession,
  RuntimeCapabilityId,
  RuntimeCapabilityRequest,
  RuntimeWorkstreamCapability,
  HarnessExecutionMode,
  RunNegotiationSession,
  ValidateAgentConsensus,
} from '@collab/feature-agent-runtime/inbound';
export const PREPARE_RUNTIME_EXECUTION = Symbol('PREPARE_RUNTIME_EXECUTION');
export const PREPARE_COMPANION_AGENT_TURN = Symbol('PREPARE_COMPANION_AGENT_TURN');
export const PREPARE_DYNAMIC_WORKFLOW_EXECUTION = Symbol('PREPARE_DYNAMIC_WORKFLOW_EXECUTION');
export const MERGE_DYNAMIC_WORKFLOW_CONSENSUS = Symbol('MERGE_DYNAMIC_WORKFLOW_CONSENSUS');
export const RUN_NEGOTIATION_SESSION = Symbol('RUN_NEGOTIATION_SESSION');
export const DERIVE_RUNTIME_EXECUTION_PROFILE = Symbol('DERIVE_RUNTIME_EXECUTION_PROFILE');
export const PREPARE_RUNTIME_MODE_MODEL_EXECUTION = Symbol('PREPARE_RUNTIME_MODE_MODEL_EXECUTION');
export const EVALUATE_RUNTIME_MODE_TRANSITION = Symbol('EVALUATE_RUNTIME_MODE_TRANSITION');
export const NORMALIZE_RUNTIME_WORKSTREAM_CAPABILITY = Symbol(
  'NORMALIZE_RUNTIME_WORKSTREAM_CAPABILITY',
);

export type {
  ContextRequestIntent,
  ContextSufficiencyVerdict,
  DynamicAgentDescriptor,
  DynamicWorkflowAgentCandidate,
  EvaluateHandoffEvidenceGate,
  EvaluateContextSufficiency,
  EvaluateContextSufficiencyInput,
  DynamicWorkflowConsensusMergeDecision,
  DynamicWorkflowExpectedOutput,
  DeriveRuntimeExecutionProfile,
  DeriveRuntimeExecutionProfileInput,
  DerivedRuntimeExecutionProfile,
  EvaluateRuntimeModeTransition,
  EvaluateRuntimeModeTransitionInput,
  GenerateAgentReply,
  GenerateStructuredOutput,
  MaterializedDynamicWorkflowPlan,
  MergeDynamicWorkflowConsensus,
  NegotiationResolutionAction,
  NegotiationSession,
  NegotiationSessionKind,
  NormalizeRuntimeWorkstreamCapability,
  PrepareCompanionAgentTurn,
  ProjectAgentConsensusOutputs,
  RecordWorkflowObservation,
  PrepareDynamicWorkflowExecution,
  PrepareRuntimeExecution,
  RuntimeExecutionPreparation,
  RuntimeExecutionPreparationInput,
  PrepareRuntimeModeModelExecution,
  PrepareRuntimeModeModelExecutionInput,
  PreparedRuntimeModeModelExecution,
  OpenRuntimeRouteSession,
  CloseRuntimeRouteSession,
  RuntimeRouteSession,
  RuntimeCapabilityId,
  RuntimeCapabilityRequest,
  RuntimeWorkstreamCapability,
  HarnessExecutionMode,
  RunNegotiationSession,
  ValidateAgentConsensus,
};

export type RuntimeModeModelPreparationInput = PrepareRuntimeModeModelExecutionInput;
export type RuntimeModeModelPreparationResult = PreparedRuntimeModeModelExecution;
export type RuntimeModeModelPreparationReady = Extract<
  RuntimeModeModelPreparationResult,
  { readonly status: 'ready' }
>;
export type RuntimeModeModelProviderId = RuntimeModeModelPreparationReady['providerId'];
