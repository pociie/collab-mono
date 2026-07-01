import type { HandoffInputData } from '@openai/agents';
import type { ContextStrategy } from '../../../../domain/workflow-declaration/workflow-spec.js';

// ContextStrategy → HandoffInputFilter (input_filter 역할)
// full_mission: 컨텍스트 전체를 그대로 전달
// 나머지: 최근 N개 항목만 전달 (token 예산에 따라 슬라이딩)
const TOKEN_WINDOW: Record<ContextStrategy, number | null> = {
  recent_outputs: 10,
  token_8k:       20,
  token_16k:      40,
  token_32k:      80,
  full_mission:   null,  // 무제한
};

export const buildContextFilter = (
  strategy: ContextStrategy,
): ((input: HandoffInputData) => HandoffInputData) => {
  const limit = TOKEN_WINDOW[strategy];
  if (limit === null) return input => input;

  return (input: HandoffInputData): HandoffInputData => ({
    ...input,
    preHandoffItems: input.preHandoffItems.slice(-limit),
  });
};
