import { describe, expect, it } from 'vitest';
import {
  WorkspaceEditAccessBoundary,
} from '../index.js';

describe('WorkspaceEditAccessBoundary', () => {
  it('describes a blocked workspace edit request as a domain boundary', () => {
    const routeExecutionAuthority = {
      authority: 'plan_only',
      reasons: ['runtime tool policy disables workspace edits'],
    } as const;
    const boundary = WorkspaceEditAccessBoundary.blockedByExecutionAuthority(routeExecutionAuthority);

    expect(WorkspaceEditAccessBoundary.runDescription()).toEqual({
      label: '워크스페이스 파일 작성 권한 확인',
      purpose: '선택한 모델 권한에 따라 파일 수정 요청을 처리할 수 있는지 확인합니다.',
    });
    expect(boundary.reply()).toContain('워크스페이스 수정이 비활성화');
    expect(boundary.subAgentOutput()).toEqual({
      kind: 'text',
      summary: '워크스페이스 수정 권한이 비활성화되어 작업을 중단했습니다.',
      content: boundary.reply(),
      data: { routeExecutionAuthority },
    });
    expect(boundary.subAgentPatch({ completedAt: 12345 })).toEqual({
      status: 'completed',
      completedAt: 12345,
      output: {
        kind: 'text',
        summary: '워크스페이스 수정 권한이 비활성화되어 작업을 중단했습니다.',
        content: boundary.reply(),
        data: { routeExecutionAuthority },
      },
    });
    expect(boundary.trace()).toEqual({
      type: 'guardrail',
      status: 'success',
      summary: 'runtime tool policy disables workspace edits',
      detail: routeExecutionAuthority,
    });
    expect(boundary.runTrace({ runId: 'sub-1' })).toEqual({
      runId: 'sub-1',
      runKind: 'sub_agent',
      type: 'guardrail',
      status: 'success',
      summary: 'runtime tool policy disables workspace edits',
      detail: routeExecutionAuthority,
    });
  });

  it('keeps a fallback trace summary when the runtime policy has no explicit reasons', () => {
    const boundary = WorkspaceEditAccessBoundary.blockedByRuntimePolicy({
      reasons: [],
    });

    expect(boundary.trace().summary).toBe(
      '워크스페이스 파일 작성 route contract가 실행 정책으로 구체화되었습니다.',
    );
  });
});
