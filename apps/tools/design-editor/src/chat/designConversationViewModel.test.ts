import { describe, expect, it } from 'vitest';
import { designConversationActionState } from './designConversationViewModel';

describe('design conversation view model', () => {
  it('keeps general messaging available without a selected target', () => {
    const state = designConversationActionState({
      draft: '정보 밀도를 어떻게 정리하면 좋을까?',
      transportState: 'ready',
      generationState: 'idle',
      targetSelected: false,
      targetCompatible: false,
    });

    expect(state.canSendMessage).toBe(true);
    expect(state.canGenerateConcepts).toBe(false);
    expect(state.generationGuidance).toContain('일반 디자인 대화는 계속');
  });

  it('enables generation only for a compatible selection and non-empty brief', () => {
    expect(
      designConversationActionState({
        draft: '대비와 정보 계층을 개선해줘.',
        transportState: 'ready',
        generationState: 'idle',
        targetSelected: true,
        targetCompatible: true,
      }),
    ).toMatchObject({
      canSendMessage: true,
      canGenerateConcepts: true,
    });

    expect(
      designConversationActionState({
        draft: '   ',
        transportState: 'ready',
        generationState: 'idle',
        targetSelected: true,
        targetCompatible: true,
      }),
    ).toMatchObject({
      canSendMessage: false,
      canGenerateConcepts: false,
    });
  });

  it('keeps provider unavailability distinct from conversation availability', () => {
    const state = designConversationActionState({
      draft: '실행 가능한 시안을 만들어줘.',
      transportState: 'ready',
      generationState: 'unavailable',
      targetSelected: true,
      targetCompatible: true,
    });

    expect(state.canSendMessage).toBe(true);
    expect(state.canGenerateConcepts).toBe(true);
    expect(state.generationGuidance).toContain('참고 이미지 생성은 현재 사용할 수 없습니다');
    expect(state.messageGuidance).toContain('소스를 변경하지 않습니다');
  });

  it('blocks actions while connecting or generating', () => {
    expect(
      designConversationActionState({
        draft: '방향을 더 찾아줘.',
        transportState: 'connecting',
        generationState: 'idle',
        targetSelected: true,
        targetCompatible: true,
      }),
    ).toMatchObject({
      canSendMessage: false,
      canGenerateConcepts: false,
    });

    expect(
      designConversationActionState({
        draft: '방향을 더 찾아줘.',
        transportState: 'ready',
        generationState: 'generating',
        targetSelected: true,
        targetCompatible: true,
      }),
    ).toMatchObject({
      canSendMessage: false,
      canGenerateConcepts: false,
    });
  });

  it('blocks messages and generation until the durable conversation revision is hydrated', () => {
    expect(
      designConversationActionState({
        draft: '대화를 시작해줘.',
        hydrationState: 'loading',
        transportState: 'idle',
        generationState: 'idle',
        targetSelected: true,
        targetCompatible: true,
      }),
    ).toMatchObject({
      canSendMessage: false,
      canGenerateConcepts: false,
      messageGuidance: expect.stringContaining('revision'),
    });

    expect(
      designConversationActionState({
        draft: '대화를 시작해줘.',
        hydrationState: 'failed',
        transportState: 'idle',
        generationState: 'idle',
        targetSelected: true,
        targetCompatible: true,
      }),
    ).toMatchObject({
      canSendMessage: false,
      canGenerateConcepts: false,
      messageGuidance: expect.stringContaining('동기화하지 못했습니다'),
    });
  });
});
