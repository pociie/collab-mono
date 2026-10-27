import { describe, expect, it } from 'vitest';
import { buildSettledChatPromptHistory } from './chat-prompt-history';

describe('buildSettledChatPromptHistory', () => {
  it('excludes every in-flight exchange and failed assistant output', () => {
    const history = buildSettledChatPromptHistory(
      [
        { role: 'user', content: '완료된 질문', requestRef: { id: 'settled' } },
        {
          role: 'assistant',
          content: '완료된 답변',
          requestRef: { id: 'settled' },
          streamState: 'completed',
        },
        { role: 'user', content: '첫 동시 요청', requestRef: { id: 'pending-1' } },
        {
          role: 'assistant',
          content: '첫 요청 생성 중',
          requestRef: { id: 'pending-1' },
          streamState: 'running',
        },
        { role: 'user', content: '둘째 동시 요청', requestRef: { id: 'pending-2' } },
        {
          role: 'assistant',
          content: '응답 생성 실패',
          requestRef: { id: 'failed' },
          streamState: 'failed',
        },
        { role: 'system', content: '내부 상태' },
      ],
      ['pending-1', 'pending-2'],
    );

    expect(history).toEqual([
      { role: 'user', content: '완료된 질문' },
      { role: 'assistant', content: '완료된 답변' },
    ]);
  });
});
