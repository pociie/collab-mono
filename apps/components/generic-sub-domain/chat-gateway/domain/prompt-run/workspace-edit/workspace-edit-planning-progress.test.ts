import { describe, expect, it } from 'vitest';
import { WorkspaceEditPlanningProgress } from '../index.js';

describe('WorkspaceEditPlanningProgress', () => {
  it('projects workspace edit planning start as execution traces without synthetic reasoning', () => {
    const progress = WorkspaceEditPlanningProgress.started({
      runId: 'sub-1',
      workspacePath: '/workspace/app',
      routeExecutionAuthority: {
        authority: 'approval_before_write',
        requiresWorkspaceApproval: true,
      },
    });

    expect(progress).not.toHaveProperty('reasoningDelta');
    expect(progress.clientTraceEvent).toEqual({
      type: 'step',
      label: '워크스페이스 파일 작성 계획을 생성하는 중',
      content: '/workspace/app',
    });
    expect(progress.runTrace).toEqual({
      runId: 'sub-1',
      runKind: 'sub_agent',
      type: 'file_plan',
      status: 'running',
      summary: '워크스페이스 파일 작성 계획을 생성하는 중입니다.',
      detail: {
        routeExecutionAuthority: {
          authority: 'approval_before_write',
          requiresWorkspaceApproval: true,
        },
      },
    });
  });

  it('projects completed workspace edit planning with file action summaries', () => {
    const progress = WorkspaceEditPlanningProgress.completed({
      runId: 'sub-1',
      plan: {
        summary: '대시보드 파일을 갱신합니다.',
        files: [
          { path: 'src/app.ts', action: 'update' },
          { path: 'src/new.ts', action: 'create' },
        ],
      },
    });

    expect(progress).not.toHaveProperty('reasoningDelta');
    expect(progress.clientTraceEvent).toEqual({
      type: 'workspace_edit_plan',
      summary: '대시보드 파일을 갱신합니다.',
      fileCount: 2,
    });
    expect(progress.runTrace).toEqual({
      runId: 'sub-1',
      runKind: 'sub_agent',
      type: 'file_plan',
      status: 'success',
      summary: '2개 파일 작성 계획을 생성했습니다.',
      detail: [
        { path: 'src/app.ts', action: 'update' },
        { path: 'src/new.ts', action: 'create' },
      ],
    });
  });
});
