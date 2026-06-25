import type {
  ConfidenceDimensionId,
  ConfidenceDimensionScore,
} from '../../domain/confidence/confidence-dimension.js';
import { CONFIDENCE_DIMENSION_WEIGHTS } from '../../domain/confidence/confidence-dimension.js';
import type {
  ExecutionConfidenceDecision,
  ExecutionConfidenceReport,
  ExecutionTaskClass,
} from '../../domain/confidence/execution-confidence.js';
import {
  DEFAULT_CONFIDENCE_THRESHOLDS,
  DEFAULT_SPAWN_BUDGETS,
} from '../../domain/confidence/execution-confidence.js';
import type {
  EvaluateExecutionConfidence,
  EvaluateExecutionConfidenceInput,
} from '../ports/inbound/evaluate-execution-confidence.js';

const AMBIGUOUS_WORDS = [
  '적절히',
  '알아서',
  '좋게',
  '깔끔하게',
  '적당히',
  '유연하게',
  '대충',
];

const RISK_WORDS = [
  '삭제',
  '배포',
  '마이그레이션',
  '스키마',
  '인증',
  '권한',
  '토큰',
  '보안',
  '저장소',
  '동기화',
];

function clamp(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function taskClass(input: EvaluateExecutionConfidenceInput): ExecutionTaskClass {
  if (input.task?.taskClass) return input.task.taskClass;
  if (input.workAreaIds?.some(id => ['front', 'back', 'data', 'devops'].includes(id))) {
    return 'code_change';
  }
  if (input.workAreaIds?.includes('design')) return 'ui_design';
  if (input.workAreaIds?.includes('doc')) return 'document_draft';
  return 'simple_answer';
}

function dimension(
  id: ConfidenceDimensionId,
  score: number,
  reasons: readonly string[],
): ConfidenceDimensionScore {
  return {
    id,
    score: round(clamp(score)),
    weight: CONFIDENCE_DIMENSION_WEIGHTS[id],
    reasons,
  };
}

function ambiguity(input: EvaluateExecutionConfidenceInput): ConfidenceDimensionScore {
  const reasons: string[] = [];
  const text = input.userInstruction.trim();
  let score = 0.92;
  if (text.length < 8) {
    score -= 0.25;
    reasons.push('요청 문장이 짧아 의도를 확정하기 어렵습니다.');
  }
  const ambiguousHits = AMBIGUOUS_WORDS.filter(word => text.includes(word));
  if (ambiguousHits.length > 0) {
    score -= Math.min(0.3, ambiguousHits.length * 0.1);
    reasons.push(`모호한 표현 포함: ${ambiguousHits.join(', ')}`);
  }
  if (input.task?.labels?.length) {
    score += 0.05;
    reasons.push('작업 label이 함께 제공되었습니다.');
  }
  return dimension('ambiguity', score, reasons);
}

function domainComplexity(input: EvaluateExecutionConfidenceInput): ConfidenceDimensionScore {
  const reasons: string[] = [];
  const areas = new Set(input.workAreaIds ?? []);
  let score = 0.9;
  if (areas.size >= 3) {
    score -= 0.2;
    reasons.push(`여러 작업 범주가 섞여 있습니다: ${[...areas].join(', ')}`);
  }
  if (input.agentCandidates && input.agentCandidates.length > 2) {
    score -= 0.1;
    reasons.push('후보 agent가 많아 역할 분리가 필요할 수 있습니다.');
  }
  if (taskClass(input) === 'storage_schema' || taskClass(input) === 'security_sensitive') {
    score -= 0.15;
    reasons.push('저장소/보안 계열 작업은 전문 검토가 필요합니다.');
  }
  return dimension('domainComplexity', score, reasons);
}

function risk(input: EvaluateExecutionConfidenceInput): ConfidenceDimensionScore {
  const reasons: string[] = [];
  let score = 0.9;
  const hits = RISK_WORDS.filter(word => input.userInstruction.includes(word));
  if (hits.length > 0) {
    score -= Math.min(0.35, hits.length * 0.08);
    reasons.push(`위험 키워드 포함: ${hits.join(', ')}`);
  }
  if (input.toolPolicy?.workspaceEdit === 'allowed') {
    score -= 0.12;
    reasons.push('워크스페이스 직접 수정 권한이 활성화되어 있습니다.');
  }
  if (input.toolPolicy?.shellCommand === 'allowed') {
    score -= 0.12;
    reasons.push('Shell 실행 권한이 넓게 열려 있습니다.');
  }
  if (taskClass(input) === 'security_sensitive') {
    score -= 0.2;
    reasons.push('보안/권한 작업은 승인 게이트가 필요합니다.');
  }
  return dimension('risk', score, reasons);
}

function contextSufficiency(input: EvaluateExecutionConfidenceInput): ConfidenceDimensionScore {
  const reasons: string[] = [];
  let score = 0.88;
  const inspection = input.contextInspectionReport;
  if (inspection?.status === 'warning') {
    score -= 0.18;
    reasons.push(inspection.traceSummary);
  }
  if (inspection?.status === 'insufficient') {
    score -= 0.38;
    reasons.push(inspection.traceSummary);
  }
  if (input.contextSufficiencyVerdict?.status === 'insufficient') {
    score -= 0.22;
    reasons.push('LLM context reviewer가 컨텍스트 부족을 보고했습니다.');
  }
  if (!input.runtimeManifest?.loadedContextCount && taskClass(input) !== 'simple_answer') {
    score -= 0.14;
    reasons.push('작업 컨텍스트 항목 수가 확인되지 않습니다.');
  }
  if (input.sessionRecallSummary) {
    score += 0.04;
    reasons.push('세션 recall 요약이 제공되었습니다.');
  }
  return dimension('contextSufficiency', score, reasons);
}

function executionReadiness(input: EvaluateExecutionConfidenceInput): ConfidenceDimensionScore {
  const reasons: string[] = [];
  let score = 0.86;
  if (!input.runtimeManifest?.model) {
    score -= 0.18;
    reasons.push('실행 모델 정보가 없습니다.');
  }
  if (!input.runtimeManifest?.workspacePath && taskClass(input) !== 'simple_answer') {
    score -= 0.18;
    reasons.push('워크스페이스 경로가 없습니다.');
  }
  if (input.toolPolicy?.providerNativeTools === 'allowed') {
    score -= 0.08;
    reasons.push('Provider native tools가 활성화되어 Collab Tool Runtime과 충돌할 수 있습니다.');
  }
  return dimension('executionReadiness', score, reasons);
}

function verifiability(input: EvaluateExecutionConfidenceInput): ConfidenceDimensionScore {
  const reasons: string[] = [];
  const signals = input.verificationSignals;
  let score = 0.62;
  if (signals?.hasTests) {
    score += 0.16;
    reasons.push('테스트 실행 신호가 있습니다.');
  }
  if (signals?.hasDiff) {
    score += 0.1;
    reasons.push('변경 diff를 검증할 수 있습니다.');
  }
  if (signals?.hasOutputContract) {
    score += 0.08;
    reasons.push('출력 계약이 있습니다.');
  }
  if (signals?.hasReviewCriteria) {
    score += 0.08;
    reasons.push('리뷰 기준이 있습니다.');
  }
  if (!signals && taskClass(input) !== 'simple_answer') {
    score -= 0.12;
    reasons.push('검증 신호가 제공되지 않았습니다.');
  }
  return dimension('verifiability', score, reasons);
}

function weightedScore(dimensions: Readonly<Record<ConfidenceDimensionId, ConfidenceDimensionScore>>): number {
  return round(
    Object.values(dimensions).reduce((sum, entry) => sum + entry.score * entry.weight, 0),
  );
}

function approvalReasons(input: EvaluateExecutionConfidenceInput, dimensions: Readonly<Record<ConfidenceDimensionId, ConfidenceDimensionScore>>): string[] {
  const approvals: string[] = [];
  if (dimensions.risk.score < 0.55) approvals.push('risk_gate');
  if (input.toolPolicy?.workspaceEdit === 'allowed') approvals.push('workspace_edit');
  if (input.toolPolicy?.shellCommand === 'allowed') approvals.push('shell_command');
  if (taskClass(input) === 'security_sensitive') approvals.push('security_sensitive');
  return [...new Set(approvals)];
}

function decide(input: EvaluateExecutionConfidenceInput, score: number, threshold: number, approvals: readonly string[]): ExecutionConfidenceDecision {
  const inspection = input.contextInspectionReport;
  if (inspection?.status === 'insufficient') return 'request_context';
  if (approvals.length > 0 && score < 0.85) return 'request_approval';
  if (score >= Math.max(0.85, threshold)) return 'single_agent';
  if (score >= threshold) return 'execute_with_review';
  if ((input.agentCandidates?.length ?? 0) > 1) return 'spawn_agents';
  return 'request_context';
}

function recommendedAgents(input: EvaluateExecutionConfidenceInput, decision: ExecutionConfidenceDecision): string[] {
  if (decision === 'single_agent') return [];
  const candidates = input.agentCandidates ?? [];
  if (decision === 'spawn_agents') return candidates.slice(0, 3).map(agent => agent.id);
  if (decision === 'execute_with_review') {
    return candidates.filter(agent => agent.role === 'review' || agent.scope?.includes('review')).map(agent => agent.id);
  }
  return [];
}

function missingContext(input: EvaluateExecutionConfidenceInput): string[] {
  return [
    ...(input.contextInspectionReport?.missingContext.map(finding => finding.message) ?? []),
    ...(input.contextSufficiencyVerdict?.missingContextCandidates ?? []),
  ];
}

function risks(input: EvaluateExecutionConfidenceInput): string[] {
  return [
    ...(input.contextInspectionReport?.riskyContext.map(finding => finding.message) ?? []),
    ...(input.contextInspectionReport?.misplacedContext.map(finding => finding.message) ?? []),
  ];
}

export function createEvaluateExecutionConfidenceUseCase(): EvaluateExecutionConfidence {
  return {
    conduct(input: EvaluateExecutionConfidenceInput): ExecutionConfidenceReport {
      const task = taskClass(input);
      const threshold = input.task?.threshold ?? DEFAULT_CONFIDENCE_THRESHOLDS[task];
      const dimensions = {
        ambiguity:          ambiguity(input),
        domainComplexity:   domainComplexity(input),
        risk:               risk(input),
        contextSufficiency: contextSufficiency(input),
        executionReadiness: executionReadiness(input),
        verifiability:      verifiability(input),
      } satisfies Readonly<Record<ConfidenceDimensionId, ConfidenceDimensionScore>>;
      const score = weightedScore(dimensions);
      const requiredApprovals = approvalReasons(input, dimensions);
      const decision = decide(input, score, threshold, requiredApprovals);
      const spawnBudget = input.task?.spawnBudgetHint ?? DEFAULT_SPAWN_BUDGETS[task];

      return {
        score,
        threshold,
        decision,
        dimensions,
        spawnBudget,
        recommendedAgents: recommendedAgents(input, decision),
        requiredApprovals,
        missingContext: missingContext(input),
        risks: risks(input),
        traceSummary: `Confidence ${score.toFixed(2)} / threshold ${threshold.toFixed(2)} → ${decision}`,
      };
    },
  };
}

