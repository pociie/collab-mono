import { describe, expect, it } from 'vitest';
import {
  PromptRunArtifactOverrideProjection,
} from '../index.js';

describe('PromptRunArtifactOverrideProjection', () => {
  it('projects compiled artifact override diagnostics into a guardrail trace', () => {
    expect(PromptRunArtifactOverrideProjection.guardrailTraceStep({
      runId: 'orch-1',
      runKind: 'orchestrator',
      overrideSource: 'compiled-artifact-overrides-team-settings',
      artifactBundle: {
        source: 'dist/runtime-artifacts.json',
        scope: 'personal',
        generatedAt: '2026-01-01T00:00:00.000Z',
      },
      diagnostics: [{
        agentId: 'writer',
        fields: ['instructions', 'skills'],
        source: 'compiled-artifact-overrides-team-settings',
      }],
    })).toMatchObject({
      kind: 'emit',
      trace: {
        runId: 'orch-1',
        runKind: 'orchestrator',
        type: 'guardrail',
        status: 'running',
        summary: 'compiled artifact가 team settings와 다른 agent 1개를 우선 적용했습니다.',
        detail: {
          overrideSource: 'compiled-artifact-overrides-team-settings',
          source: 'dist/runtime-artifacts.json',
          scope: 'personal',
          generatedAt: '2026-01-01T00:00:00.000Z',
          mismatches: [{
            agentId: 'writer',
            fields: ['instructions', 'skills'],
          }],
        },
      },
    });
  });

  it('skips artifact override traces when there are no diagnostics', () => {
    expect(PromptRunArtifactOverrideProjection.guardrailTraceStep({
      runId: 'orch-1',
      runKind: 'orchestrator',
      overrideSource: 'compiled-artifact-overrides-team-settings',
      diagnostics: [],
    })).toEqual({
      kind: 'skip',
      reason: 'no_diagnostics',
    });
  });
});
