import { describe, expect, it } from 'vitest';
import {
  WorkspaceEditPlanningReviewPreparation,
} from '../index.js';

describe('WorkspaceEditPlanningReviewPreparation', () => {
  it('preserves a generated workspace edit plan for dynamic workflow review', () => {
    const preparation = WorkspaceEditPlanningReviewPreparation.from({
      policyMode: 'proposalOnly',
      plan: {
        summary: 'README를 수정합니다.',
        files: [{ path: 'README.md', action: 'update' }],
      },
      routeExecutionAuthority: {
        authority: 'approval_before_write',
      },
    });

    expect(preparation.subAgentPatch()).toEqual({
      output: {
        kind: 'structured',
        summary: '워크스페이스 파일 작성 계획을 생성하고 동적 워크플로 검토를 준비했습니다.',
        data: {
          policyMode: 'proposalOnly',
          plan: {
            summary: 'README를 수정합니다.',
            files: [{ path: 'README.md', action: 'update' }],
          },
          routeExecutionAuthority: {
            authority: 'approval_before_write',
          },
        },
      },
    });
  });
});
