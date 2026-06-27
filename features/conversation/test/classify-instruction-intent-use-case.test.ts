import { describe, expect, it } from 'vitest';
import { createClassifyInstructionIntentUseCase } from '../application/use-cases/classify-instruction-intent-use-case.js';

describe('ClassifyInstructionIntentUseCase', () => {
  const useCase = createClassifyInstructionIntentUseCase();

  it('작업 상태 문의를 status_requested로 해석한다', () => {
    expect(useCase.conduct({ content: '지금 진행 중인 작업 상태 알려줘' })).toEqual({
      kind: 'status_requested',
    });
  });

  it('파일 작성 요청을 workspace_change_requested로 해석한다', () => {
    expect(useCase.conduct({ content: 'README 예제 문서를 작성해줘' })).toEqual({
      kind: 'workspace_change_requested',
    });
  });

  it('일반 질문은 reply_requested로 해석한다', () => {
    expect(useCase.conduct({ content: '이 설계의 장단점을 설명해줘' })).toEqual({
      kind: 'reply_requested',
    });
  });
});
