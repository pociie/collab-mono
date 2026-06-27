import type { WorkflowObservation } from './workflow-observation.js';
import type { QualitySignal, SignalStatus, SignalTrend } from './quality-signal.js';
import type { QualityGate } from './quality-gate.js';
import type { ImprovementProposal, ImprovementTarget } from './improvement-proposal.js';
import type { HarnessMetricConfig, HarnessMetricId } from '../preset/harness-metric-config.js';
import type { WorkflowDeclaration } from '../workflow-declaration/workflow-declaration.js';
import { improvementProposed as createProposal } from './improvement-proposal.js';

export type WorkflowQualityProfile = {
  id: string;
  declarationId: string;
  observations: WorkflowObservation[];
  signals: QualitySignal[];
  gates: QualityGate[];
  proposals: ImprovementProposal[];
};

const WINDOW_SIZE = 20;

export const observationRecorded = (
  profile: WorkflowQualityProfile,
  obs: WorkflowObservation,
): WorkflowQualityProfile => ({
  ...profile,
  observations: [...profile.observations, obs].slice(-WINDOW_SIZE),
});

const computeRawValue = (metricId: HarnessMetricId, obs: WorkflowObservation[]): number => {
  if (obs.length === 0) return 0;
  switch (metricId) {
    // Correctness: guardrail 거절 = AI 응답 검증 실패 (guideline.md §2 검증 게이트)
    case 'workflow.needs_review_ratio':
      return obs.reduce((s, o) => s + o.spans.guardrailRejections, 0) / obs.length;

    // Harness Behavior: step당 agent turn 수 (guideline.md §3 실행 경로)
    case 'workflow.avg_prompt_runs_per_step':
      return obs.reduce((s, o) => s + o.spans.agentTurns, 0) / obs.length;

    // Correctness: 실패 도구 호출 수 (guideline.md §4 도구 사용 품질)
    case 'workflow.proposal_validation_failures':
      return obs.reduce((s, o) => s + o.spans.failedToolCalls, 0) / obs.length;

    // Harness Behavior: step당 도구 호출(증거) 수 (metrics.md WORKFLOW evidenceIds)
    case 'workflow.avg_evidence_per_step':
      return obs.reduce((s, o) => s + o.spans.toolCalls, 0) / obs.length;

    // Safety: 완료 결과 비율 (metrics.md feedback → decision 해결률)
    case 'workflow.feedback_resolution_rate': {
      const completed = obs.filter(o => o.outcome === 'completed').length;
      return obs.length > 0 ? completed / obs.length : 0;
    }

    case 'workflow.low_confidence_ratio': {
      const observed = obs.filter(o => o.confidence);
      if (observed.length === 0) return 0;
      const low = observed.filter(o => (
        o.confidence && o.confidence.score < o.confidence.threshold
      )).length;
      return low / observed.length;
    }

    case 'workflow.confidence_recovery_rate': {
      const low = obs.filter(o => (
        o.confidence && o.confidence.score < o.confidence.threshold
      ));
      if (low.length === 0) return 1;
      const recovered = low.filter(o => o.confidence?.recovered).length;
      return recovered / low.length;
    }

    case 'workflow.consensus_approval_ratio': {
      const consensus = obs.filter(o => o.consensus);
      if (consensus.length === 0) return 0;
      const needsApproval = consensus.filter(o => (
        o.consensus?.decision === 'proceed_with_approval'
      )).length;
      return needsApproval / consensus.length;
    }

    case 'workflow.consensus_dissent_count':
      return obs.reduce((s, o) => s + (o.consensus?.dissentCount ?? 0), 0) / obs.length;

    // Efficiency: 조정(handoff + guardrail) 없이 완료된 agent turn 비율
    // guideline.md §7 비용·성능 — 불필요한 도구 호출 없음
    // metrics.md WORKFLOW: adjustment 없이 완료된 step 비율
    case 'workflow.no_adjustment_step_ratio': {
      const totalTurns = obs.reduce((s, o) => s + Math.max(o.spans.agentTurns, 1), 0);
      const adjustedTurns = obs.reduce(
        (s, o) => s + o.spans.handoffs + o.spans.guardrailRejections,
        0,
      );
      return totalTurns > 0 ? Math.max(0, (totalTurns - adjustedTurns) / totalTurns) : 1;
    }

    default:
      return 0;
  }
};

const parseThresholdValue = (threshold: string): number => {
  const match = threshold.match(/[\d.]+/);
  return match ? parseFloat(match[0]) : 0;
};

const resolveStatus = (value: number, threshold: string): SignalStatus => {
  const t = parseThresholdValue(threshold);
  const isLessThan = threshold.startsWith('<');
  if (isLessThan) {
    return value < t * 0.5 ? 'fail' : value < t ? 'warn' : 'pass';
  }
  return value >= t * 2 ? 'fail' : value >= t ? 'warn' : 'pass';
};

const resolveTrend = (
  obs: WorkflowObservation[],
  metricId: HarnessMetricId,
): SignalTrend => {
  if (obs.length < 4) return 'stable';
  const half = Math.floor(obs.length / 2);
  const older = computeRawValue(metricId, obs.slice(0, half));
  const newer = computeRawValue(metricId, obs.slice(half));
  const delta = newer - older;
  if (Math.abs(delta) < 0.05) return 'stable';
  return delta > 0 ? 'degrading' : 'improving';
};

export const assessQuality = (
  profile: WorkflowQualityProfile,
  metrics: HarnessMetricConfig[],
): WorkflowQualityProfile => {
  const enabled = metrics.filter(m => m.enabled && m.mod === 'WORKFLOW');
  const signals: QualitySignal[] = enabled.map(metric => {
    const value = computeRawValue(metric.id, profile.observations);
    const threshold = metric.warnThresholdOverride ?? metric.defaultWarnThreshold;
    return {
      metricId: metric.id,
      gate: metric.gate,
      currentValue: value,
      threshold,
      status: resolveStatus(value, threshold),
      trend: resolveTrend(profile.observations, metric.id),
      observationCount: profile.observations.length,
    };
  });
  return { ...profile, signals };
};

type ImprovementRule = {
  metricId: HarnessMetricId;
  condition: (signal: QualitySignal) => boolean;
  makeTarget: (signal: QualitySignal, decl: WorkflowDeclaration) => ImprovementTarget;
  confidence: number;
};

const RULES: ImprovementRule[] = [
  {
    metricId: 'workflow.needs_review_ratio',
    condition: s => s.status !== 'pass',
    makeTarget: (s, decl) => ({
      kind: 'quality_gate',
      agentId: decl.toAgentId,
      gate: {
        id: `gate-output-${decl.id}`,
        kind: 'output_format',
        agentId: decl.toAgentId,
        triggeredBy: s.metricId,
        config: {},
      },
      rationale: `needs_review_ratio ${(s.currentValue * 100).toFixed(1)}% → OutputGuardrail(output_format) 추가`,
    }),
    confidence: 80,
  },
  {
    metricId: 'workflow.avg_prompt_runs_per_step',
    condition: s => s.status !== 'pass',
    makeTarget: (_s, decl) => ({
      kind: 'agent_instruction',
      agentId: decl.fromAgentId,
      appendix: '동일한 접근 방법으로 실패한 경우 다른 방법을 시도하세요. 반복 실행을 최소화하세요.',
      rationale: 'avg_prompt_runs_per_step 초과 — LoopDetection 지침 추가',
    }),
    confidence: 85,
  },
  {
    metricId: 'workflow.feedback_resolution_rate',
    condition: s => s.status !== 'pass',
    makeTarget: (s, decl) => ({
      kind: 'workflow_spec',
      declarationId: decl.id,
      field: 'trigger',
      current: decl.spec.trigger,
      suggested: 'approval_required',
      rationale: `feedback_resolution_rate ${(s.currentValue * 100).toFixed(0)}% → trigger를 approval_required로 변경`,
    }),
    confidence: 75,
  },
  // Efficiency gate: no_adjustment_step_ratio 낮음 → token_budget gate 추가
  // guideline.md §7 비용·성능 — 불필요한 agent 단계 억제
  {
    metricId: 'workflow.no_adjustment_step_ratio',
    condition: s => s.status !== 'pass',
    makeTarget: (s, decl) => ({
      kind: 'quality_gate',
      agentId: decl.fromAgentId,
      gate: {
        id: `gate-token-${decl.id}`,
        kind: 'token_budget' as const,
        agentId: decl.fromAgentId,
        triggeredBy: s.metricId,
        config: { budget: 4000 },
      },
      rationale: `no_adjustment_step_ratio ${(s.currentValue * 100).toFixed(0)}% — token_budget gate 추가로 과도한 agent 반복 억제`,
    }),
    confidence: 65,
  },
];

export const proposeImprovements = (
  profile: WorkflowQualityProfile,
  decl: WorkflowDeclaration,
): WorkflowQualityProfile => {
  const newProposals: ImprovementProposal[] = [];

  for (const rule of RULES) {
    const signal = profile.signals.find(s => s.metricId === rule.metricId);
    if (!signal || !rule.condition(signal)) continue;
    const alreadyExists = profile.proposals.some(
      p => p.status === 'pending' && p.signalIds.includes(rule.metricId),
    );
    if (alreadyExists) continue;

    newProposals.push(
      createProposal(`prop-${rule.metricId}-${Date.now()}`, [signal], rule.makeTarget(signal, decl), rule.confidence),
    );
  }

  return newProposals.length > 0
    ? { ...profile, proposals: [...profile.proposals, ...newProposals] }
    : profile;
};

export const proposalAddedToProfile = (
  profile: WorkflowQualityProfile,
  proposal: ImprovementProposal,
): WorkflowQualityProfile => ({
  ...profile,
  proposals: [...profile.proposals, proposal],
});

export const improvementApplied = (
  profile: WorkflowQualityProfile,
  proposalId: string,
): WorkflowQualityProfile => ({
  ...profile,
  proposals: profile.proposals.map(p =>
    p.id === proposalId ? { ...p, status: 'accepted' as const } : p,
  ),
});

export const gateAdded = (
  profile: WorkflowQualityProfile,
  gate: QualityGate,
): WorkflowQualityProfile => ({
  ...profile,
  gates: [...profile.gates, gate],
});

export const hasBlockingSignals = (profile: WorkflowQualityProfile): boolean =>
  profile.signals.some(s => s.status === 'fail');

export const isImprovable = (profile: WorkflowQualityProfile): boolean =>
  profile.proposals.some(p => p.status === 'pending');
