import { describe, expect, it } from 'vitest';
import { createClassifyInstructionIntentUseCase } from '../application/use-cases/classify-instruction-intent-use-case.js';
import {
  InstructionIntentDecision,
  InstructionSignals,
  isWorkspaceChangeInstruction,
} from '../domain/input/instruction-intent.js';

describe('ClassifyInstructionIntentUseCase', () => {
  const useCase = createClassifyInstructionIntentUseCase();

  it('exposes instruction signals and intent decision as objects without changing the use case result', () => {
    const content = 'docs/README.md 문서를 작성해줘';
    const signals = InstructionSignals.from(content);

    expect(signals.toProfile()).toEqual(expect.objectContaining({
      targetType: 'document',
      targetRefs: ['docs/README.md'],
    }));
    const decision = InstructionIntentDecision.withSignals(signals);

    expect(decision.summary().toSnapshot()).toEqual({
      kind: 'workspace_change_requested',
      writePermission: 'granted',
      targetType: 'document',
      targetRefs: ['docs/README.md'],
      statusInquiry: false,
      workspaceChange: true,
    });
    expect(decision.toIntent()).toEqual(useCase.conduct({ content }));
    expect(isWorkspaceChangeInstruction(content)).toBe(true);
  });

  it('작업 상태 문의를 phrase set으로 고정 분류하지 않는다', () => {
    expect(useCase.conduct({ content: '지금 진행 중인 작업 상태 알려줘' })).toEqual(expect.objectContaining({
      kind: 'reply_requested',
      writePermission: 'not_applicable',
    }));
  });

  it('파일 작성 요청을 workspace_change_requested로 해석한다', () => {
    expect(useCase.conduct({ content: 'README 예제 문서를 작성해줘' })).toEqual(expect.objectContaining({
      kind: 'workspace_change_requested',
      writePermission: 'granted',
      targetType: 'document',
    }));
  });

  it('React 화면 구현 요청을 workspace_change_requested로 해석한다', () => {
    expect(useCase.conduct({ content: 'harness observer metric을 보여주는 React 화면을 만들어줘' })).toEqual(expect.objectContaining({
      kind: 'workspace_change_requested',
      writePermission: 'granted',
      targetType: 'ui',
    }));
  });

  it('초안을 완성하라는 UI 작업 요청을 workspace_change_requested로 해석한다', () => {
    expect(useCase.conduct({
      content: 'apps/web/metrix-observer 안의 현재 초안을 기준으로 Harness/Observer Metrics 운영 앱을 완성해줘',
    })).toEqual(expect.objectContaining({
      kind: 'workspace_change_requested',
      writePermission: 'granted',
      targetType: 'ui',
    }));
  });

  it('쓰기 금지는 의미 phrase와 무관하게 read-only surface로 해석한다', () => {
    expect(useCase.conduct({ content: '코드는 수정하지 말고 어떻게 개선하면 좋을지 계획만 알려줘' })).toEqual(expect.objectContaining({
      kind: 'reply_requested',
      writePermission: 'denied',
    }));
  });

  it('현재 파일을 수정해달라는 요청은 상태 문의로 오해하지 않는다', () => {
    expect(useCase.conduct({ content: '현재 파일을 수정해줘' })).toEqual(expect.objectContaining({
      kind: 'workspace_change_requested',
      writePermission: 'granted',
    }));
  });

  it('이어서 진행하라는 표현만으로 workflow management로 고정하지 않는다', () => {
    expect(useCase.conduct({ content: '아까 하던 작업을 이어서 진행해줘' })).toEqual(expect.objectContaining({
      kind: 'workspace_change_requested',
      writePermission: 'granted',
    }));
  });

  it('승인 대기 run 재개 요청은 workflow 의미 route로 고정하지 않는다', () => {
    expect(useCase.conduct({ content: '승인 대기 중인 run을 재개해줘' })).toEqual(expect.objectContaining({
      kind: 'reply_requested',
      writePermission: 'not_applicable',
    }));
  });

  it('일반 질문은 reply_requested로 해석한다', () => {
    expect(useCase.conduct({ content: '이 설계의 장단점을 설명해줘' }).kind).toBe('reply_requested');
  });
});
