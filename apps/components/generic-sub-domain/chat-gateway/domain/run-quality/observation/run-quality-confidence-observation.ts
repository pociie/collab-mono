import type { WorkflowObservation } from '../snapshot/run-quality-runtime-snapshots.js';
import type {
  RunQualityStatus,
  RunQualityTrace,
} from './run-quality-observation-types.js';

export function confidenceObservation(
  trace: RunQualityTrace | undefined,
  outcome: WorkflowObservation['outcome'],
): WorkflowObservation['confidence'] {
  if (!trace || !trace.detail || typeof trace.detail !== 'object') return undefined;
  const detail = trace.detail as {
    score?: unknown;
    threshold?: unknown;
    decision?: unknown;
    lowConfidenceAction?: unknown;
  };
  if (typeof detail.score !== 'number' || typeof detail.threshold !== 'number') return undefined;
  const wasLow = detail.score < detail.threshold;
  return {
    score: detail.score,
    threshold: detail.threshold,
    decision: typeof detail.decision === 'string' ? detail.decision : 'unknown',
    lowConfidenceAction: typeof detail.lowConfidenceAction === 'string'
      ? detail.lowConfidenceAction
      : undefined,
    recovered: wasLow ? outcome === 'completed' : undefined,
  };
}

export function consensusObservation(trace: RunQualityTrace | undefined): WorkflowObservation['consensus'] {
  if (!trace || !trace.detail || typeof trace.detail !== 'object') return undefined;
  const detail = trace.detail as {
    agreementScore?: unknown;
    quorumStatus?: unknown;
    dissentCount?: unknown;
    decision?: unknown;
  };
  if (typeof detail.agreementScore !== 'number') return undefined;
  return {
    agreementScore: detail.agreementScore,
    quorumStatus: typeof detail.quorumStatus === 'string' ? detail.quorumStatus : 'unknown',
    dissentCount: typeof detail.dissentCount === 'number' ? detail.dissentCount : 0,
    decision: typeof detail.decision === 'string' ? detail.decision : 'unknown',
  };
}

export function outcomeForRunStatus(status: RunQualityStatus): WorkflowObservation['outcome'] {
  if (status === 'completed') return 'completed';
  if (status === 'waiting_context') return 'context_required';
  if (status === 'waiting_approval') return 'approval_required';
  if (status === 'failed' || status === 'cancelled') return 'error';
  return 'policy_exceeded';
}
