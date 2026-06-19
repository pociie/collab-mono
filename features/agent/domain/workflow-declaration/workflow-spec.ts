export type TriggerCondition =
  | 'approved_event_only'
  | 'approval_required'
  | 'upstream_complete'
  | 'blocking_issue'
  | 'always';

export type ContextStrategy =
  | 'recent_outputs'
  | 'token_8k'
  | 'token_16k'
  | 'token_32k'
  | 'full_mission';

export type WorkflowSpec = {
  readonly trigger: TriggerCondition;
  readonly context: ContextStrategy;
  readonly autoRoute: boolean;
};

export const defaultWorkflowSpec: WorkflowSpec = {
  trigger: 'approved_event_only',
  context: 'recent_outputs',
  autoRoute: true,
};
