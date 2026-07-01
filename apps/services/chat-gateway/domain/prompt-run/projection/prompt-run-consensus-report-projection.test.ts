import { describe, expect, it } from 'vitest';
import {
  consensusReportFromTrace,
  PromptRunConsensusReportProjection,
} from './prompt-run-consensus-report-projection.js';

describe('PromptRunConsensusReportProjection', () => {
  it('accepts valid consensus trace detail', () => {
    expect(PromptRunConsensusReportProjection.fromTrace({
      detail: {
        agreementScore: 0.82,
        quorumStatus: 'met',
        dissentCount: 1,
        unresolvedRisks: ['approval required', 42],
        decision: 'proceed_with_approval',
        recommendations: ['ask user', false],
      },
    })).toEqual({
      agreementScore: 0.82,
      quorumStatus: 'met',
      dissentCount: 1,
      unresolvedRisks: ['approval required'],
      decision: 'proceed_with_approval',
      recommendations: ['ask user'],
    });
  });

  it('defaults malformed optional fields without accepting invalid required fields', () => {
    expect(consensusReportFromTrace({
      detail: {
        agreementScore: 0.4,
        quorumStatus: 'unknown',
        decision: 'invalid',
      },
    })).toEqual({
      agreementScore: 0.4,
      quorumStatus: 'not_met',
      dissentCount: 0,
      unresolvedRisks: [],
      decision: 'request_context',
      recommendations: [],
    });
    expect(consensusReportFromTrace({ detail: { decision: 'proceed' } })).toBeUndefined();
    expect(consensusReportFromTrace(undefined)).toBeUndefined();
  });
});
