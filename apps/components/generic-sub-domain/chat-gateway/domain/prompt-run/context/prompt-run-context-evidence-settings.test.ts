import { describe, expect, it } from 'vitest';
import type { PromptRunContextEvidenceInspectionTrace } from './prompt-run-context-evidence-inspection-types.js';
import {
  contextEvidenceSettingsFromTraces,
  fallbackEvidenceSources,
  isPromptRunContextEvidenceCandidateKind,
} from './prompt-run-context-evidence-settings.js';

function trace(detail?: unknown): PromptRunContextEvidenceInspectionTrace {
  return {
    id: 'trace-1',
    runId: 'orch-1',
    runKind: 'orchestrator',
    ts: 1000,
    type: 'routing_decision',
    status: 'success',
    summary: 'routing',
    detail,
  };
}

describe('context evidence settings', () => {
  it('uses fallback evidence sources when traces do not configure resolvers', () => {
    expect(contextEvidenceSettingsFromTraces([])).toBe(fallbackEvidenceSources);
  });

  it('keeps the latest valid trace-provided resolver settings', () => {
    const settings = contextEvidenceSettingsFromTraces([
      trace({
        contextEvidenceSettings: {
          plan: [{ kind: 'workspace_directory', label: 'Old plans', path: 'old/plan' }],
        },
      }),
      trace({
        contextEvidenceSettings: {
          plan: [
            {
              kind: 'workspace_file',
              label: 'Current plan',
              path: 'docs/plan/current.md',
              confidence: 0.93,
              policyStatus: 'allowed',
              budgetStatus: 'within_budget',
            },
          ],
          invalid: [{ kind: 'unknown', label: 'ignore me' }],
        },
      }),
    ]);

    expect(settings).toEqual({
      plan: [
        {
          kind: 'workspace_file',
          label: 'Current plan',
          path: 'docs/plan/current.md',
          sourceRef: undefined,
          collection: undefined,
          confidence: 0.93,
          policyStatus: 'allowed',
          budgetStatus: 'within_budget',
        },
      ],
    });
  });

  it('recognizes supported evidence candidate kinds', () => {
    expect(isPromptRunContextEvidenceCandidateKind('routing_knowledge')).toBe(true);
    expect(isPromptRunContextEvidenceCandidateKind('unknown')).toBe(false);
  });
});
