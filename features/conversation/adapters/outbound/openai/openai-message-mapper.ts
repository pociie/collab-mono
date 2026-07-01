import type { ConversationTurn } from '../../../domain/memory/memory.js';

export type OpenAIMessage = {
  role: 'user' | 'assistant' | 'system';
  content: string;
};

/**
 * ConversationTurn 목록을 OpenAI messages 배열로 변환한다.
 * @stub OpenAI SDK 의존성 설치 후 구현 필요
 */
export const toOpenAIMessages = (
  _turns: ReadonlyArray<ConversationTurn>,
): OpenAIMessage[] => {
  throw new Error('Not implemented: requires @openai/agents or openai SDK');
};
