import type {
  ConsensusReport,
} from '../runtime/prompt-run-runtime-snapshots.js';

export interface PromptRunConsensusTraceCandidate {
  readonly detail?: unknown;
}

export class PromptRunConsensusReportProjection {
  static fromTrace(
    trace: PromptRunConsensusTraceCandidate | undefined,
  ): ConsensusReport | undefined {
    const detail = trace?.detail;
    if (!detail || typeof detail !== 'object') return undefined;
    const maybe = detail as {
      agreementScore?: unknown;
      quorumStatus?: unknown;
      dissentCount?: unknown;
      unresolvedRisks?: unknown;
      decision?: unknown;
      recommendations?: unknown;
    };
    if (typeof maybe.agreementScore !== 'number' || typeof maybe.decision !== 'string') return undefined;
    return {
      agreementScore: maybe.agreementScore,
      quorumStatus: quorumStatusFrom(maybe.quorumStatus),
      dissentCount: typeof maybe.dissentCount === 'number' ? maybe.dissentCount : 0,
      unresolvedRisks: stringsFrom(maybe.unresolvedRisks),
      decision: decisionFrom(maybe.decision),
      recommendations: stringsFrom(maybe.recommendations),
    };
  }
}

export function consensusReportFromTrace(
  trace: PromptRunConsensusTraceCandidate | undefined,
): ConsensusReport | undefined {
  return PromptRunConsensusReportProjection.fromTrace(trace);
}

function quorumStatusFrom(value: unknown): ConsensusReport['quorumStatus'] {
  return value === 'met' || value === 'not_met' ? value : 'not_met';
}

function decisionFrom(value: string): ConsensusReport['decision'] {
  return value === 'proceed' ||
    value === 'proceed_with_approval' ||
    value === 'request_context' ||
    value === 'stop'
    ? value
    : 'request_context';
}

function stringsFrom(value: unknown): readonly string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}
