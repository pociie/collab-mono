export type PromptRunShadowWorkstream =
  | 'planning'
  | 'design'
  | 'implementation'
  | 'frontend_implementation'
  | 'backend_implementation'
  | 'review';

export type PromptRunShadowCapabilityId =
  | 'model_inference'
  | 'context_retrieval'
  | 'workspace_read'
  | 'artifact_write'
  | 'workspace_write'
  | 'command_execute'
  | 'network_access'
  | 'mcp_use'
  | 'agent_dispatch'
  | 'agent_delegate'
  | 'validation_execute'
  | 'commit_create'
  | 'pr_integrate'
  | 'external_action'
  | 'session_observe'
  | 'session_control';

export interface PromptRunShadowCapabilityRequest {
  readonly capabilityId: PromptRunShadowCapabilityId;
  readonly requirement: 'required' | 'optional';
  readonly evidenceRefs: readonly string[];
}
