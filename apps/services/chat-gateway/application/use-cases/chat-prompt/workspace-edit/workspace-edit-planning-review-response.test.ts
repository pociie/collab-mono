import { describe, expect, it, vi } from 'vitest';
import type {
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  WorkspaceEditPlan,
} from '../../../../domain/prompt-run/index.js';
import {
  WorkspaceEditPlanningReviewResponse,
} from './workspace-edit-planning-review-response.js';

const subAgentRun: SubAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: 'Workspace edit',
  purpose: 'plan edit',
  instruction: 'Edit files',
  status: 'running',
  contextRefs: [],
  createdAt: 1,
};

const plan: WorkspaceEditPlan = {
  summary: 'README 수정',
  files: [{
    path: 'README.md',
    action: 'update',
    content: '# Updated',
  }],
};

describe('WorkspaceEditPlanningReviewResponse', () => {
  it('publishes planning review preparation as a sub-agent structured output', () => {
    const client = { emit: vi.fn() };
    const reviewedSubAgent = {
      ...subAgentRun,
      output: {
        kind: 'structured' as const,
        summary: '워크스페이스 파일 작성 계획을 생성하고 동적 워크플로 검토를 준비했습니다.',
      },
    };
    const runs = {
      updateSubAgentRun: vi.fn(() => reviewedSubAgent),
    };

    const result = WorkspaceEditPlanningReviewResponse.from({
      client,
      runs: runs as never,
    }).publish({
      subAgentRun,
      policyMode: 'proposalOnly',
      plan,
      routeExecutionAuthority: {
        authority: 'approval_before_write',
        requiresWorkspaceApproval: true,
        requiresHumanDecision: true,
        expectedArtifacts: [],
        requiredCapabilities: ['agent.writer'],
        missingContextKinds: [],
        coordinationSurfaceIds: ['permission'],
        reasons: ['route requires write approval'],
      },
    });

    expect(result).toBe(reviewedSubAgent);
    expect(runs.updateSubAgentRun).toHaveBeenCalledWith(client, subAgentRun, expect.objectContaining({
      output: expect.objectContaining({
        kind: 'structured',
        summary: '워크스페이스 파일 작성 계획을 생성하고 동적 워크플로 검토를 준비했습니다.',
        data: expect.objectContaining({
          policyMode: 'proposalOnly',
          plan,
          routeExecutionAuthority: expect.objectContaining({
            authority: 'approval_before_write',
            requiresWorkspaceApproval: true,
          }),
        }),
      }),
    }));
  });
});
