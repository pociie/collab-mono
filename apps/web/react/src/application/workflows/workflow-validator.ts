import type { WorkflowPlan } from '@collab/feature-agent-runtime/read-model';
import type {
  MergedWorkflowStep,
  TeamAgentSettingsDto,
} from '@collab/team-contracts';

export interface WorkflowWarning {
  kind: 'scope_gap' | 'no_harness_flow' | 'low_confidence' | 'cycle_detected';
  message: string;
  goalId?: string;
}

export interface WorkflowValidationResult {
  valid: boolean;
  warnings: WorkflowWarning[];
  blockedSteps: MergedWorkflowStep[];
}

export function validateWorkflowPlan(
  plan: WorkflowPlan,
  mergedSteps: MergedWorkflowStep[],
  _team: TeamAgentSettingsDto,
): WorkflowValidationResult {
  const warnings: WorkflowWarning[] = plan.warnings.map(w => ({
    kind:    w.kind,
    message: w.message,
    goalId:  w.goalId,
  }));
  const blockedSteps: MergedWorkflowStep[] = [];

  // ── DAG cycle check ───────────────────────────────────────────────────────
  const hasCycle = detectCycle(mergedSteps);
  if (hasCycle) {
    warnings.push({ kind: 'cycle_detected', message: '워크플로에 순환 의존성이 감지됐습니다.' });
  }

  // ── Collect blocked steps ─────────────────────────────────────────────────
  for (const step of mergedSteps) {
    if (step.validationStatus === 'blocked') {
      blockedSteps.push(step);
    }
  }

  // ── Low confidence ────────────────────────────────────────────────────────
  if (plan.confidence < 0.6) {
    warnings.push({
      kind: 'low_confidence',
      message: `AI 생성 신뢰도가 낮습니다 (${Math.round(plan.confidence * 100)}%). 각 단계를 검토하세요.`,
    });
  }

  return {
    valid: blockedSteps.length === 0 && !hasCycle,
    warnings,
    blockedSteps,
  };
}

function detectCycle(steps: MergedWorkflowStep[]): boolean {
  const goalIds = new Set(steps.map(s => s.goalId));
  const visited = new Set<string>();
  const inStack = new Set<string>();

  function dfs(goalId: string): boolean {
    if (inStack.has(goalId)) return true;
    if (visited.has(goalId)) return false;

    visited.add(goalId);
    inStack.add(goalId);

    const step = steps.find(s => s.goalId === goalId);
    for (const dep of step?.parallelWith ?? []) {
      if (goalIds.has(dep) && dfs(dep)) return true;
    }

    inStack.delete(goalId);
    return false;
  }

  for (const step of steps) {
    if (!visited.has(step.goalId) && dfs(step.goalId)) return true;
  }
  return false;
}
