export type PromptRunShadowWorkstream =
  | 'planning'
  | 'design'
  | 'implementation'
  | 'frontend_implementation'
  | 'backend_implementation'
  | 'review';

export type PromptRunShadowCapabilityId =
  | 'model.generate'
  | 'artifact.session.write'
  | 'workspace.read'
  | 'workspace.write'
  | 'tool.local.read'
  | 'agent.reviewer.dispatch'
  | 'agent.worker.dispatch'
  | 'external.destructive';

export interface PromptRunShadowCapabilityRequest {
  readonly capabilityId: PromptRunShadowCapabilityId;
  readonly requirement: 'required' | 'optional';
  readonly evidenceRefs: readonly string[];
}
