import { describe, expect, it } from 'vitest';
import { createRouteInstructionRequestUseCase } from '../application/use-cases/route-instruction-request-use-case.js';

describe('RouteInstructionRequestUseCase', () => {
  const useCase = createRouteInstructionRequestUseCase();

  it('creates a request ref and routes status requests', () => {
    expect(useCase.conduct({
      content: '지금 작업 상태 알려줘',
      requestRefId: 'req-1',
    })).toEqual({
      intent: { kind: 'status_requested' },
      route: 'status_query',
      requestRef: { id: 'req-1', label: '요청', excerpt: '지금 작업 상태 알려줘' },
    });
  });

  it('routes workspace change only when a workspace path is available', () => {
    expect(useCase.conduct({
      content: 'README 문서를 작성해줘',
      requestRefId: 'req-2',
      workspacePath: '/workspace',
    }).route).toBe('workspace_edit_plan');

    expect(useCase.conduct({
      content: 'README 문서를 작성해줘',
      requestRefId: 'req-3',
    }).route).toBe('model_response');
  });

  it('preserves externally supplied request refs', () => {
    expect(useCase.conduct({
      content: '설명해줘',
      requestRefId: 'req-new',
      requestRef: { id: 'req-existing', label: '기존 요청', excerpt: '설명' },
    }).requestRef).toEqual({ id: 'req-existing', label: '기존 요청', excerpt: '설명' });
  });
});
