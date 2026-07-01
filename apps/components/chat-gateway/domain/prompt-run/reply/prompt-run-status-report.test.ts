import { describe, expect, it } from 'vitest';
import {
  PromptRunStatusReport,
} from './prompt-run-status-report.js';
import type {
  PromptRunPublicStatusViewSnapshot,
} from './prompt-run-public-status-view.js';

describe('PromptRunStatusReport', () => {
  it('describes status report model system guidance', () => {
    expect(PromptRunStatusReport.systemGuidance()).toEqual([
      '당신은 Collab Orchestrator의 상태 보고 sub-agent입니다.',
      '제공된 snapshot 밖의 작업 상태는 추측하지 마세요.',
    ]);
  });

  it('describes the status report sub-agent run from run status evidence', () => {
    expect(PromptRunStatusReport.runDescription()).toEqual({
      label: '작업 상태 보고',
      purpose: '현재 Orchestrator/Sub-agent run registry를 확인해 사용자에게 설명합니다.',
      instruction: 'RunStatusSnapshot만 근거로 현재 진행 중인 작업, 최근 완료/실패 작업, sub-agent 지시와 trace를 설명하세요.',
    });
  });

  it('renders a status report instruction from public run status only', () => {
    const instruction = PromptRunStatusReport.instructionFor(publicStatusView());

    expect(instruction).toContain('아래 PublicStatusView만 근거로 현재 Collab 작업 상태를 설명하세요.');
    expect(instruction).toContain('"activeOrchestratorRuns": 1');
  });
});

function publicStatusView(): PromptRunPublicStatusViewSnapshot {
  const now = '2026-07-01T00:00:00.000Z';
  return {
    now,
    counts: {
      activeOrchestratorRuns: 1,
      activeSubAgentRuns: 0,
      pendingApprovals: 0,
      activeNegotiations: 0,
      recentCompleted: 0,
      recentFailed: 0,
    },
    activeTasks: [],
    pendingApprovals: [],
    activeNegotiations: [],
    contextEvidence: {
      schemaVersion: 1,
      generatedAt: now,
      source: 'runtime_inspection',
      summary: {
        requirementCount: 0,
        missingRequirementCount: 0,
        partialRequirementCount: 0,
        satisfiedRequirementCount: 0,
        candidateCount: 0,
        loadedCandidateCount: 0,
        activeContextRequestCount: 0,
        staleNegotiationCount: 0,
        manifestSnapshotCount: 0,
        runTraceEventCount: 0,
        contextRequestedCount: 0,
      },
      requirements: [],
      candidates: [],
      resolutions: [],
      coordinations: [],
      activeNegotiations: [],
      eventSummary: {},
      actions: [],
    },
    recentCompleted: [],
    recentFailed: [],
  };
}
