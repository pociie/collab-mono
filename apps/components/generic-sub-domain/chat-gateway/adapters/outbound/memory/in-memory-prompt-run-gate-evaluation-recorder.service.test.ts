import { describe, expect, it } from 'vitest';
import { InMemoryPromptRunGateEvaluationRecorderService } from './in-memory-prompt-run-gate-evaluation-recorder.service.js';

describe('InMemoryPromptRunGateEvaluationRecorderService', () => {
  it('keeps only fixed-capacity immutable redacted projections and joins runtime by request ref', () => {
    const recorder = new InMemoryPromptRunGateEvaluationRecorderService(1);
    const scope = Object.freeze({
      requestRefId: 'req-1',
      requestedMode: 'development_open' as const,
      effectiveMode: 'development_open' as const,
      campaignId: 'campaign-opaque-1',
      scopeStatus: 'matched' as const,
      reasons: Object.freeze(['gate_campaign_scope_matched']),
      observedAt: 2_000,
    });
    recorder.recordConversation({
      scope,
      evaluation: {
        posture: 'development_open',
        evaluatedDecision: 'allow',
        effectiveDecision: 'allow',
        wouldBlock: false,
        rules: [
          {
            ruleId: 'route-ready',
            evaluatedDecision: 'allow',
            effectiveDecision: 'allow',
            hardSafety: false,
            wouldBlock: false,
          },
        ],
      },
    });
    recorder.recordRuntime({
      scope,
      runId: 'run-1',
      evaluation: {
        posture: 'development_open',
        rules: [
          {
            ruleId: 'runtime.posture.development_open_empty_allowlist',
            target: 'posture',
            strength: 'development_gate',
            evaluatedDecision: 'allow',
            effectiveDecision: 'allow',
            wouldBlock: false,
            observedAt: 2_000,
          },
        ],
      } as never,
    });

    const records = (
      recorder as unknown as {
        records: Map<string, unknown>;
      }
    ).records;
    const retained = records.get('req-1');
    expect(records.size).toBe(1);
    expect(Object.isFrozen(retained)).toBe(true);
    expect(JSON.stringify(retained)).not.toMatch(
      /forbidden|prompt|workspaceRoot|approvedRoots|rollback|actor|reason prose/,
    );

    recorder.recordConversation({
      scope: { ...scope, requestRefId: 'req-2' },
      evaluation: {
        posture: 'enforced',
        evaluatedDecision: 'block',
        effectiveDecision: 'block',
        wouldBlock: false,
        rules: [],
      },
    });
    expect(records.has('req-1')).toBe(false);
    expect(records.has('req-2')).toBe(true);
  });
});
