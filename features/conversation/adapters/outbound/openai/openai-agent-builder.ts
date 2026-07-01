import type { AgentKind } from '../../../domain/execution/execution.js';

export type OpenAIAgentConfig = {
  model: string;
  name: string;
  instructions: string;
  tools: string[];
};

/**
 * AgentKind와 WorkflowStep 정보를 바탕으로 OpenAI Agent 설정 객체를 생성한다.
 * @stub OpenAI SDK 의존성 설치 후 구현 필요
 */
export const buildAgentConfig = (
  _kind: AgentKind,
  _instructions: string,
  _tools: string[],
): OpenAIAgentConfig => {
  throw new Error('Not implemented: requires @openai/agents or openai SDK');
};
