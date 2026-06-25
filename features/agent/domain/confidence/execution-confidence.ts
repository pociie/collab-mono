import type { ConfidenceDimensionId, ConfidenceDimensionScore } from './confidence-dimension.js';

export type ExecutionConfidenceDecision =
  | 'single_agent'
  | 'execute_with_review'
  | 'request_context'
  | 'spawn_agents'
  | 'request_approval'
  | 'stop';

export type ExecutionTaskClass =
  | 'simple_answer'
  | 'document_draft'
  | 'ui_design'
  | 'code_change'
  | 'storage_schema'
  | 'security_sensitive';

export interface ExecutionTaskProfile {
  readonly id?: string;
  readonly taskClass?: ExecutionTaskClass;
  readonly threshold?: number;
  readonly spawnBudgetHint?: number;
  readonly labels?: readonly string[];
}

export interface ExecutionConfidenceReport {
  readonly score: number;
  readonly threshold: number;
  readonly decision: ExecutionConfidenceDecision;
  readonly dimensions: Readonly<Record<ConfidenceDimensionId, ConfidenceDimensionScore>>;
  readonly spawnBudget: number;
  readonly recommendedAgents: readonly string[];
  readonly requiredApprovals: readonly string[];
  readonly missingContext: readonly string[];
  readonly risks: readonly string[];
  readonly traceSummary: string;
}

export const DEFAULT_CONFIDENCE_THRESHOLDS: Readonly<Record<ExecutionTaskClass, number>> = {
  simple_answer:      0.55,
  document_draft:     0.60,
  ui_design:          0.65,
  code_change:        0.75,
  storage_schema:     0.80,
  security_sensitive: 0.85,
};

export const DEFAULT_SPAWN_BUDGETS: Readonly<Record<ExecutionTaskClass, number>> = {
  simple_answer:      1,
  document_draft:     2,
  ui_design:          2,
  code_change:        3,
  storage_schema:     4,
  security_sensitive: 5,
};

