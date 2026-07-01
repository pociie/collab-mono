export type HarnessMetricId =
  | 'docs.compile_errors'
  | 'docs.compile_warnings'
  | 'docs.fallback_ids'
  | 'docs.anchor_content_hash_changed'
  | 'docs.missing_source_anchors'
  | 'docs.compile_time_ms'
  | 'mission.hierarchy_diagnostics'
  | 'mission.sequence_cycle'
  | 'mission.inferred_edge_ratio'
  | 'mission.lineage_depth'
  | 'mission.pre_deploy_goal_edits'
  | 'mission.clean_deploy_ratio'
  | 'goal.completion_ratio'
  | 'goal.rejected_ratio'
  | 'goal.waiting_feedback_count'
  | 'goal.feedback_resolution_time_ms'
  | 'goal.workspace_materialization_failure'
  | 'goal.avg_steps_per_goal'
  | 'goal.no_adjustment_completion_ratio'
  | 'workflow.needs_review_ratio'
  | 'workflow.proposal_validation_failures'
  | 'workflow.avg_prompt_runs_per_step'
  | 'workflow.avg_evidence_per_step'
  | 'workflow.no_adjustment_step_ratio'
  | 'workflow.interaction_kind_distribution'
  | 'workflow.feedback_resolution_rate'
  | 'workflow.evidence_missing_refs_ratio'
  | 'workflow.alias_normalization_failures'
  | 'workflow.low_confidence_ratio'
  | 'workflow.confidence_recovery_rate'
  | 'workflow.consensus_approval_ratio'
  | 'workflow.consensus_dissent_count'
  | 'workflow.handoff_package_gap_ratio'
  | 'workflow.runtime_hook_block_rate'
  | 'workflow.runtime_hook_avg_duration_ms'
  | 'workflow.approval_gate_ratio'
  | 'workflow.context_budget_warning_rate'
  | 'workflow.unresolved_skill_ref_count'
  | 'workflow.risky_mcp_approval_ratio';

export type MetricGate = 'Correctness' | 'Harness Behavior' | 'Safety' | 'Efficiency';
export type MetricMod  = 'DOCS' | 'MISSION' | 'GOAL' | 'WORKFLOW';

const DEFAULT_SIGNAL_COLLECTION_MODULES: readonly MetricMod[] = [
  'DOCS',
  'MISSION',
  'GOAL',
  'WORKFLOW',
];

const DEFAULT_SIGNAL_COLLECTION_LOOKBACK_DAYS = 7;

export type HarnessMetricConfig = {
  readonly id: HarnessMetricId;
  readonly gate: MetricGate;
  readonly mod: MetricMod;
  readonly label: string;
  readonly defaultWarnThreshold: string;
  enabled: boolean;
  warnThresholdOverride?: string;
};

export interface HarnessMetricConfigurationUpdate {
  readonly id: HarnessMetricId;
  readonly enabled: boolean;
  readonly warnThresholdOverride?: string;
}

export interface HarnessMetricConfigurationChangesSnapshot {
  readonly updatedIds: readonly HarnessMetricId[];
  readonly updatedCount: number;
}

export class HarnessMetricConfigurationChanges {
  private constructor(private readonly updatedIdsValue: readonly HarnessMetricId[]) {}

  static from(updatedIds: readonly HarnessMetricId[]): HarnessMetricConfigurationChanges {
    return new HarnessMetricConfigurationChanges([...updatedIds]);
  }

  updatedIds(): readonly HarnessMetricId[] {
    return [...this.updatedIdsValue];
  }

  updatedCount(): number {
    return this.updatedIdsValue.length;
  }

  hasChanges(): boolean {
    return this.updatedIdsValue.length > 0;
  }

  snapshot(): HarnessMetricConfigurationChangesSnapshot {
    return {
      updatedIds: this.updatedIds(),
      updatedCount: this.updatedCount(),
    };
  }
}

export interface HarnessMetricSelectionSnapshot {
  readonly metricIds: readonly HarnessMetricId[];
  readonly metrics: readonly HarnessMetricConfig[];
  readonly metricCount: number;
}

export interface HarnessSignalCollectionScopeSnapshot {
  readonly modules: readonly MetricMod[];
  readonly metricIds: readonly HarnessMetricId[];
  readonly since: Date;
}

export class HarnessSignalCollectionScope {
  private constructor(
    private readonly modulesValue: readonly MetricMod[],
    private readonly metricIdsValue: readonly HarnessMetricId[],
    private readonly sinceValue: Date,
  ) {
    this.sinceValue = new Date(sinceValue.getTime());
  }

  static from(input: {
    readonly modules?: readonly MetricMod[];
    readonly metricIds: readonly HarnessMetricId[];
    readonly capturedAt?: Date;
    readonly lookbackDays?: number;
  }): HarnessSignalCollectionScope {
    return new HarnessSignalCollectionScope(
      [...(input.modules ?? DEFAULT_SIGNAL_COLLECTION_MODULES)],
      [...input.metricIds],
      calculateSince(input.capturedAt ?? new Date(), input.lookbackDays ?? DEFAULT_SIGNAL_COLLECTION_LOOKBACK_DAYS),
    );
  }

  modules(): readonly MetricMod[] {
    return [...this.modulesValue];
  }

  metricIds(): readonly HarnessMetricId[] {
    return [...this.metricIdsValue];
  }

  since(): Date {
    return new Date(this.sinceValue.getTime());
  }

  snapshot(): HarnessSignalCollectionScopeSnapshot {
    return {
      modules: this.modules(),
      metricIds: this.metricIds(),
      since: this.since(),
    };
  }
}

export class HarnessMetricSelection {
  private constructor(private readonly metricsValue: readonly HarnessMetricConfig[]) {}

  static from(metrics: readonly HarnessMetricConfig[]): HarnessMetricSelection {
    return new HarnessMetricSelection(metrics.map(cloneHarnessMetricConfig));
  }

  isEmpty(): boolean {
    return this.metricsValue.length === 0;
  }

  metricCount(): number {
    return this.metricsValue.length;
  }

  metricIds(): readonly HarnessMetricId[] {
    return this.metricsValue.map(metric => metric.id);
  }

  metrics(): readonly HarnessMetricConfig[] {
    return this.metricsValue.map(cloneHarnessMetricConfig);
  }

  signalCollectionScope(input?: {
    readonly capturedAt?: Date;
    readonly lookbackDays?: number;
    readonly modules?: readonly MetricMod[];
  }): HarnessSignalCollectionScope {
    return HarnessSignalCollectionScope.from({
      modules: input?.modules,
      metricIds: this.metricIds(),
      capturedAt: input?.capturedAt,
      lookbackDays: input?.lookbackDays,
    });
  }

  snapshot(): HarnessMetricSelectionSnapshot {
    return {
      metricIds: this.metricIds(),
      metrics: this.metrics(),
      metricCount: this.metricCount(),
    };
  }
}

export class HarnessMetricCatalog {
  private readonly configsValue: HarnessMetricConfig[];

  private constructor(configs: readonly HarnessMetricConfig[]) {
    this.configsValue = configs.map(cloneHarnessMetricConfig);
  }

  static rehydrate(configs: readonly HarnessMetricConfig[]): HarnessMetricCatalog {
    return new HarnessMetricCatalog(configs);
  }

  applyConfiguration(updates: readonly HarnessMetricConfigurationUpdate[]): HarnessMetricConfigurationChanges {
    const updatedIds: HarnessMetricId[] = [];

    for (const config of this.configsValue) {
      const update = this.updateFor(config.id, updates);
      if (!update) continue;
      config.enabled = update.enabled;
      config.warnThresholdOverride = update.warnThresholdOverride;
      updatedIds.push(config.id);
    }

    return HarnessMetricConfigurationChanges.from(updatedIds);
  }

  enabledMetrics(): readonly HarnessMetricConfig[] {
    return this.enabledMetricSelection().metrics();
  }

  enabledMetricSelection(): HarnessMetricSelection {
    return HarnessMetricSelection.from(this.enabledConfigs());
  }

  snapshot(): readonly HarnessMetricConfig[] {
    return this.configsValue.map(cloneHarnessMetricConfig);
  }

  private updateFor(
    metricId: HarnessMetricId,
    updates: readonly HarnessMetricConfigurationUpdate[],
  ): HarnessMetricConfigurationUpdate | undefined {
    return this.matchingUpdate(metricId, updates);
  }

  private enabledConfigs(): readonly HarnessMetricConfig[] {
    return this.configsValue.filter(config => config.enabled);
  }

  private matchingUpdate(
    metricId: HarnessMetricId,
    updates: readonly HarnessMetricConfigurationUpdate[],
  ): HarnessMetricConfigurationUpdate | undefined {
    return updates.find(update => update.id === metricId);
  }
}

const cloneHarnessMetricConfig = (config: HarnessMetricConfig): HarnessMetricConfig => ({
  ...config,
});

const calculateSince = (capturedAt: Date, lookbackDays: number): Date => {
  const since = new Date(capturedAt);
  since.setUTCDate(since.getUTCDate() - lookbackDays);
  return since;
};

export const DEFAULT_HARNESS_METRICS: HarnessMetricConfig[] = [
  { id: 'docs.compile_errors',              gate: 'Correctness',    mod: 'DOCS',     label: 'compile 오류 수',             defaultWarnThreshold: '≥ 1',    enabled: true  },
  { id: 'docs.compile_warnings',            gate: 'Correctness',    mod: 'DOCS',     label: 'compile 경고 수',             defaultWarnThreshold: '≥ 3',    enabled: true  },
  { id: 'docs.fallback_ids',                gate: 'Correctness',    mod: 'DOCS',     label: 'fallback ID 적용 수',          defaultWarnThreshold: '≥ 3',    enabled: true  },
  { id: 'docs.anchor_content_hash_changed', gate: 'Harness Behavior', mod: 'DOCS',   label: 'anchor contentHash 변경',     defaultWarnThreshold: '≥ 1',    enabled: true  },
  { id: 'docs.missing_source_anchors',      gate: 'Correctness',    mod: 'DOCS',     label: 'sourceAnchor 누락 Mission',   defaultWarnThreshold: '≥ 1',    enabled: false },
  { id: 'docs.compile_time_ms',             gate: 'Efficiency',     mod: 'DOCS',     label: 'compile 소요 시간(ms)',        defaultWarnThreshold: '≥ 300',  enabled: true  },
  { id: 'mission.hierarchy_diagnostics',    gate: 'Correctness',    mod: 'MISSION',  label: 'hierarchy 오류',              defaultWarnThreshold: '≥ 1',    enabled: true  },
  { id: 'mission.sequence_cycle',           gate: 'Safety',         mod: 'MISSION',  label: 'sequence cycle 발생',         defaultWarnThreshold: '즉시 경고', enabled: true },
  { id: 'mission.inferred_edge_ratio',      gate: 'Correctness',    mod: 'MISSION',  label: 'inferred edge 비율',          defaultWarnThreshold: '≥ 0.5',  enabled: true  },
  { id: 'mission.lineage_depth',            gate: 'Harness Behavior', mod: 'MISSION', label: 'Mission lineage 깊이',       defaultWarnThreshold: '≥ 3',    enabled: true  },
  { id: 'mission.pre_deploy_goal_edits',    gate: 'Harness Behavior', mod: 'MISSION', label: '배포 전 Goal 수정 횟수',      defaultWarnThreshold: '≥ 5',    enabled: true  },
  { id: 'mission.clean_deploy_ratio',       gate: 'Correctness',    mod: 'MISSION',  label: 'clean 배포 비율',             defaultWarnThreshold: '< 0.8',  enabled: true  },
  { id: 'goal.completion_ratio',            gate: 'Correctness',    mod: 'GOAL',     label: 'Goal 완료율',                 defaultWarnThreshold: '< 0.8',  enabled: true  },
  { id: 'goal.rejected_ratio',              gate: 'Correctness',    mod: 'GOAL',     label: 'rejected Goal 비율',          defaultWarnThreshold: '≥ 0.15', enabled: false },
  { id: 'goal.waiting_feedback_count',      gate: 'Harness Behavior', mod: 'GOAL',   label: 'waiting_feedback 진입 횟수',  defaultWarnThreshold: '≥ 2',    enabled: true  },
  { id: 'goal.feedback_resolution_time_ms', gate: 'Efficiency',     mod: 'GOAL',     label: 'feedback 해결 소요 시간(ms)', defaultWarnThreshold: '≥ 1800000', enabled: true },
  { id: 'goal.workspace_materialization_failure', gate: 'Correctness', mod: 'GOAL',  label: 'Workspace materialization 실패', defaultWarnThreshold: '≥ 1', enabled: true },
  { id: 'goal.avg_steps_per_goal',          gate: 'Harness Behavior', mod: 'GOAL',   label: 'Goal당 평균 step 수',          defaultWarnThreshold: '≥ 10',   enabled: true  },
  { id: 'goal.no_adjustment_completion_ratio', gate: 'Efficiency',  mod: 'GOAL',     label: '조정 없이 완료된 Goal 비율',  defaultWarnThreshold: '< 0.5',  enabled: true  },
  { id: 'workflow.needs_review_ratio',       gate: 'Correctness',   mod: 'WORKFLOW', label: 'needs_review 비율',            defaultWarnThreshold: '≥ 0.1',  enabled: true  },
  { id: 'workflow.proposal_validation_failures', gate: 'Correctness', mod: 'WORKFLOW', label: 'proposal 검증 실패',        defaultWarnThreshold: '≥ 1',    enabled: true  },
  { id: 'workflow.avg_prompt_runs_per_step', gate: 'Harness Behavior', mod: 'WORKFLOW', label: 'step당 prompt 실행 수',    defaultWarnThreshold: '≥ 2',    enabled: true  },
  { id: 'workflow.avg_evidence_per_step',    gate: 'Harness Behavior', mod: 'WORKFLOW', label: 'step당 evidence 수',       defaultWarnThreshold: '≥ 1',    enabled: true  },
  { id: 'workflow.no_adjustment_step_ratio', gate: 'Efficiency',    mod: 'WORKFLOW', label: '조정 없이 완료된 step 비율',  defaultWarnThreshold: '< 0.5',  enabled: true  },
  { id: 'workflow.interaction_kind_distribution', gate: 'Harness Behavior', mod: 'WORKFLOW', label: 'interaction kind 분포', defaultWarnThreshold: 'qa_review ≥ 0.8', enabled: false },
  { id: 'workflow.feedback_resolution_rate', gate: 'Safety',        mod: 'WORKFLOW', label: 'feedback 해결률',             defaultWarnThreshold: '< 0.85', enabled: true  },
  { id: 'workflow.evidence_missing_refs_ratio', gate: 'Safety',     mod: 'WORKFLOW', label: 'evidence beforeRef 누락 비율', defaultWarnThreshold: '≥ 0.3', enabled: true  },
  { id: 'workflow.alias_normalization_failures', gate: 'Correctness', mod: 'WORKFLOW', label: 'alias 정규화 실패',         defaultWarnThreshold: '≥ 1',    enabled: false },
  { id: 'workflow.low_confidence_ratio', gate: 'Harness Behavior', mod: 'WORKFLOW', label: 'low confidence 비율', defaultWarnThreshold: '≥ 0.3', enabled: true },
  { id: 'workflow.confidence_recovery_rate', gate: 'Efficiency', mod: 'WORKFLOW', label: 'confidence 회복률', defaultWarnThreshold: '< 0.5', enabled: true },
  { id: 'workflow.consensus_approval_ratio', gate: 'Safety', mod: 'WORKFLOW', label: 'consensus 승인 필요 비율', defaultWarnThreshold: '≥ 0.2', enabled: true },
  { id: 'workflow.consensus_dissent_count', gate: 'Correctness', mod: 'WORKFLOW', label: 'consensus dissent 수', defaultWarnThreshold: '≥ 1', enabled: true },
  { id: 'workflow.handoff_package_gap_ratio', gate: 'Correctness', mod: 'WORKFLOW', label: 'handoff package 누락 비율', defaultWarnThreshold: '≥ 0.1', enabled: true },
  { id: 'workflow.runtime_hook_block_rate', gate: 'Safety', mod: 'WORKFLOW', label: 'runtime hook 차단 비율', defaultWarnThreshold: '≥ 0.1', enabled: true },
  { id: 'workflow.runtime_hook_avg_duration_ms', gate: 'Efficiency', mod: 'WORKFLOW', label: 'runtime hook 평균 실행 시간(ms)', defaultWarnThreshold: '≥ 100', enabled: true },
  { id: 'workflow.approval_gate_ratio', gate: 'Safety', mod: 'WORKFLOW', label: 'approval gate 반복 비율', defaultWarnThreshold: '≥ 0.3', enabled: true },
  { id: 'workflow.context_budget_warning_rate', gate: 'Efficiency', mod: 'WORKFLOW', label: 'context budget 경고 비율', defaultWarnThreshold: '≥ 0.2', enabled: true },
  { id: 'workflow.unresolved_skill_ref_count', gate: 'Correctness', mod: 'WORKFLOW', label: 'unresolved skill ref 수', defaultWarnThreshold: '≥ 1', enabled: true },
  { id: 'workflow.risky_mcp_approval_ratio', gate: 'Safety', mod: 'WORKFLOW', label: 'risky MCP 승인 필요 비율', defaultWarnThreshold: '≥ 0.1', enabled: true },
];
