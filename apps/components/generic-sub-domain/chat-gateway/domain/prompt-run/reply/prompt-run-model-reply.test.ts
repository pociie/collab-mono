import { describe, expect, it } from 'vitest';
import {
  PromptRunModelReply,
} from '../index.js';

describe('PromptRunModelReply', () => {
  it('describes a claimed agent model reply run', () => {
    const description = PromptRunModelReply.from({
      agent: {
        agent: {
          id: 'responder',
          name: 'Responder',
        },
      },
      workAreaIds: ['general'],
    }).description();

    expect(description).toEqual({
      label: 'Responder',
      purpose: 'Responder가 general 범주의 요청을 처리합니다.',
    });
  });

  it('uses fallback language when no agent is claimed', () => {
    const description = PromptRunModelReply.from({
      workAreaIds: [],
    }).description();

    expect(description).toEqual({
      label: '모델 응답 생성',
      purpose: '사용자 요청과 명시 컨텍스트를 바탕으로 답변을 생성합니다.',
    });
  });

  it('uses an agent id and general work area when display details are absent', () => {
    const description = PromptRunModelReply.from({
      agent: {
        agent: {
          id: 'responder',
        },
      },
      workAreaIds: [],
    }).description();

    expect(description).toEqual({
      label: '모델 응답 생성',
      purpose: 'responder가 일반 범주의 요청을 처리합니다.',
    });
  });
});
