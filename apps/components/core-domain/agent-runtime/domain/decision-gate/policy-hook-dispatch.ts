export type PolicyHookEvent =
  | 'before_context_assembly'
  | 'before_subagent_start'
  | 'before_tool_use'
  | 'after_tool_result'
  | 'before_workspace_edit'
  | 'before_response_commit'
  | 'after_run_completed';

export type PolicyHookDecisionKind = 'allow' | 'block' | 'modify' | 'warn';

export interface PolicyHookRuntimeDispatchSelection<T> {
  beforeSubagentStart(): T;
  beforeToolUse(): T;
  afterToolResult(): T;
}

export interface PolicyHookDecisionSnapshot {
  readonly hookName: string;
  readonly event: PolicyHookEvent;
  readonly decision: PolicyHookDecisionKind;
  readonly reason?: string;
  readonly requiredApproval?: string;
  readonly traceLabels: readonly string[];
}

export type PolicyHookDecisionCounts = Readonly<Record<PolicyHookDecisionKind, number>>;

export interface PolicyHookDispatchSummarySnapshot {
  readonly event: PolicyHookEvent;
  readonly hookCount: number;
  readonly durationMs: number;
  readonly decisions: PolicyHookDecisionCounts;
  readonly blocked: number;
  readonly warnings: number;
  readonly modified: number;
}

export interface PolicyHookDispatchSnapshot {
  readonly event: PolicyHookEvent;
  readonly decisions: readonly PolicyHookDecisionSnapshot[];
  readonly summary: PolicyHookDispatchSummarySnapshot;
}

export interface PolicyHookCatalogItem {
  readonly event: PolicyHookEvent;
}

export class PolicyHookDispatchEvent {
  private constructor(private readonly eventValue: PolicyHookEvent) {}

  static from(event: PolicyHookEvent): PolicyHookDispatchEvent {
    return new PolicyHookDispatchEvent(event);
  }

  selectRuntimeDispatch<T>(selection: PolicyHookRuntimeDispatchSelection<T>): T {
    if (this.eventValue === 'before_subagent_start') return selection.beforeSubagentStart();
    if (this.eventValue === 'before_tool_use') return selection.beforeToolUse();
    if (this.eventValue === 'after_tool_result') return selection.afterToolResult();

    throw new Error(`Unsupported runtime policy hook event: ${this.eventValue}`);
  }

  event(): PolicyHookEvent {
    return this.eventValue;
  }
}

export class PolicyHookCatalog<TItem extends PolicyHookCatalogItem> {
  private constructor(private readonly itemsValue: readonly TItem[]) {}

  static from<TItem extends PolicyHookCatalogItem>(
    items: readonly TItem[],
  ): PolicyHookCatalog<TItem> {
    return new PolicyHookCatalog(items.map(item => ({ ...item })));
  }

  refs(input?: {
    readonly event?: PolicyHookEvent;
  }): readonly TItem[] {
    if (!input?.event) return this.all();
    return this.forEvent(input.event);
  }

  forEvent(event: PolicyHookEvent): readonly TItem[] {
    return this.itemsValue
      .filter(item => item.event === event)
      .map(item => ({ ...item }));
  }

  all(): readonly TItem[] {
    return this.itemsValue.map(item => ({ ...item }));
  }
}

export class PolicyHookDecision {
  private constructor(private readonly value: PolicyHookDecisionSnapshot) {}

  static from(input: PolicyHookDecisionSnapshot): PolicyHookDecision {
    return new PolicyHookDecision({
      hookName: input.hookName,
      event: input.event,
      decision: input.decision,
      reason: input.reason,
      requiredApproval: input.requiredApproval,
      traceLabels: [...input.traceLabels],
    });
  }

  kind(): PolicyHookDecisionKind {
    return this.value.decision;
  }

  blocks(): boolean {
    return this.kind() === 'block';
  }

  warns(): boolean {
    return this.kind() === 'warn';
  }

  modifies(): boolean {
    return this.kind() === 'modify';
  }

  snapshot(): PolicyHookDecisionSnapshot {
    return {
      ...this.value,
      traceLabels: [...this.value.traceLabels],
    };
  }
}

export class PolicyHookDispatch {
  private constructor(
    private readonly eventValue: PolicyHookEvent,
    private readonly decisionsValue: readonly PolicyHookDecision[],
    private readonly durationMsValue: number,
  ) {}

  static from(input: {
    readonly event: PolicyHookEvent;
    readonly decisions: readonly PolicyHookDecisionSnapshot[];
    readonly durationMs?: number;
  }): PolicyHookDispatch {
    return new PolicyHookDispatch(
      input.event,
      input.decisions.map(PolicyHookDecision.from),
      Math.max(0, input.durationMs ?? 0),
    );
  }

  decisions(): readonly PolicyHookDecisionSnapshot[] {
    return this.decisionsValue.map(decision => decision.snapshot());
  }

  summary(): PolicyHookDispatchSummarySnapshot {
    const tally = PolicyHookDecisionTally.from(this.decisionsValue);
    const counts = tally.counts();
    return {
      event: this.eventValue,
      hookCount: tally.decisionCount(),
      durationMs: this.durationMsValue,
      decisions: counts,
      blocked: tally.blocked(),
      warnings: tally.warnings(),
      modified: tally.modified(),
    };
  }

  snapshot(): PolicyHookDispatchSnapshot {
    return {
      event: this.eventValue,
      decisions: this.decisions(),
      summary: this.summary(),
    };
  }

}

class PolicyHookDecisionTally {
  private constructor(private readonly decisionsValue: readonly PolicyHookDecision[]) {}

  static from(decisions: readonly PolicyHookDecision[]): PolicyHookDecisionTally {
    return new PolicyHookDecisionTally(decisions.map(decision => PolicyHookDecision.from(decision.snapshot())));
  }

  decisionCount(): number {
    return this.decisionsValue.length;
  }

  blocked(): number {
    return this.counts().block;
  }

  warnings(): number {
    return this.counts().warn;
  }

  modified(): number {
    return this.counts().modify;
  }

  counts(): PolicyHookDecisionCounts {
    const counts: Record<PolicyHookDecisionKind, number> = {
      allow: 0,
      block: 0,
      modify: 0,
      warn: 0,
    };

    for (const decision of this.decisionsValue) {
      counts[decision.kind()] += 1;
    }

    return counts;
  }
}
