import { Agent } from '@strands-agents/sdk';
import type { McpClient } from '@strands-agents/sdk';
import type { BedrockModel } from '@strands-agents/sdk';
import type { OpenAIModel } from '@strands-agents/sdk/models/openai';
import type { AgentDefinition } from '../../../../domain/agent-definition/agent-definition.js';
import type { WorkScopeContext } from '../openai-agents/agent-factory.js';

// 1단계: AgentDefinition → 기본 Strands Agent
// model은 상류 주입 — domain은 모델 선택을 모름
export const createStrandsAgent = (
  def: AgentDefinition,
  model: BedrockModel | OpenAIModel,
  mcpClients: McpClient[],
): Agent =>
  new Agent({
    model,
    systemPrompt: def.instructions || `You are ${def.name}. ${def.role}`,
    tools: [...mcpClients],
    name: def.name,
    // printer: false,  // 스트리밍 출력 비활성화
  });

// 2단계: 현재 작업 범위(WorkArea scope) 적용 — systemPrompt 확장
export const withStrandsWorkScope = (
  base: Agent,
  scope: WorkScopeContext,
): Agent =>
  new Agent({
    ...extractConfig(base),
    systemPrompt: `${extractSystemPrompt(base)}\n\n${scope.guidance}`,
  });

// Agent 인스턴스에서 config를 추출하는 헬퍼
// Strands SDK Agent는 clone() 메서드를 제공하지 않으므로 재생성 방식 사용
const extractConfig = (agent: Agent): ConstructorParameters<typeof Agent>[0] => ({
  model: (agent as unknown as { model: BedrockModel | OpenAIModel }).model,
  systemPrompt: extractSystemPrompt(agent),
  tools: (agent as unknown as { tools: McpClient[] }).tools ?? [],
  name: agent.name,
});

const extractSystemPrompt = (agent: Agent): string =>
  (agent as unknown as { systemPrompt?: string }).systemPrompt ?? '';
