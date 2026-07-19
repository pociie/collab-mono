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

export interface WorkflowSpecBehaviorSnapshot {
  readonly requiresApproval: boolean;
  readonly passesFullContext: boolean;
  readonly requiresUpstreamCompletion: boolean;
  readonly prefersDynamicRouting: boolean;
  readonly allowsAutoRouting: boolean;
}

export class WorkflowSpecBehavior {
  private constructor(private readonly value: WorkflowSpecBehaviorSnapshot) {}

  static from(spec: WorkflowSpec): WorkflowSpecBehavior {
    return new WorkflowSpecBehavior({
      requiresApproval: spec.trigger === 'approval_required',
      passesFullContext: spec.context === 'full_mission',
      requiresUpstreamCompletion: spec.trigger === 'upstream_complete',
      prefersDynamicRouting: spec.trigger === 'always',
      allowsAutoRouting: spec.autoRoute,
    });
  }

  requiresApproval(): boolean {
    return this.value.requiresApproval;
  }

  passesFullContext(): boolean {
    return this.value.passesFullContext;
  }

  requiresUpstreamCompletion(): boolean {
    return this.value.requiresUpstreamCompletion;
  }

  prefersDynamicRouting(): boolean {
    return this.value.prefersDynamicRouting;
  }

  allowsAutoRouting(): boolean {
    return this.value.allowsAutoRouting;
  }

  snapshot(): WorkflowSpecBehaviorSnapshot {
    return { ...this.value };
  }
}

export class WorkflowSpecModel {
  private constructor(private readonly spec: WorkflowSpec) {}

  static from(spec: WorkflowSpec): WorkflowSpecModel {
    return new WorkflowSpecModel({ ...spec });
  }

  static default(): WorkflowSpecModel {
    return new WorkflowSpecModel(defaultWorkflowSpec);
  }

  behavior(): WorkflowSpecBehavior {
    return WorkflowSpecBehavior.from(this.spec);
  }

  requiresApproval(): boolean {
    return this.behavior().requiresApproval();
  }

  isFullContextPass(): boolean {
    return this.behavior().passesFullContext();
  }

  requiresUpstreamCompletion(): boolean {
    return this.behavior().requiresUpstreamCompletion();
  }

  prefersDynamicRouting(): boolean {
    return this.behavior().prefersDynamicRouting();
  }

  allowsAutoRouting(): boolean {
    return this.behavior().allowsAutoRouting();
  }

  merge(partial: Partial<WorkflowSpec>): WorkflowSpecModel {
    return new WorkflowSpecModel({ ...this.spec, ...partial });
  }

  toSnapshot(): WorkflowSpec {
    return { ...this.spec };
  }
}
