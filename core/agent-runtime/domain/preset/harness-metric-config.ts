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
  | 'workflow.consensus_dissent_count';

export type MetricGate = 'Correctness' | 'Harness Behavior' | 'Safety' | 'Efficiency';
export type MetricMod  = 'DOCS' | 'MISSION' | 'GOAL' | 'WORKFLOW';

export type HarnessMetricConfig = {
  readonly id: HarnessMetricId;
  readonly gate: MetricGate;
  readonly mod: MetricMod;
  readonly label: string;
  readonly defaultWarnThreshold: string;
  enabled: boolean;
  warnThresholdOverride?: string;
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
];
