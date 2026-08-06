import { Agent } from '@strands-agents/sdk';
import type { McpClient } from '@strands-agents/sdk';
import type { BedrockModel } from '@strands-agents/sdk';
import type { OpenAIModel } from '@strands-agents/sdk/models/openai';
import type { AgentDefinition } from '../../../../domain/agent-definition/agent-definition.js';
import {
  ProviderHostEnforcementError,
  requireEmptyProviderHostMcpNames,
  requireProviderHostReady,
} from '../../../../application/model-execution/provider-host-enforcement.js';
import {
  StrictProviderHostMechanismAttestation,
  type ProviderHostMechanismAttestation,
} from '../../model-execution/provider-host-mechanism-attestation.js';
import type { WorkScopeContext } from '../openai-agents/agent-factory.js';

type StrandsAgentFactory = (
  config: ConstructorParameters<typeof Agent>[0],
) => Agent;

const defaultStrandsAgentFactory: StrandsAgentFactory = config => new Agent(config);

function failStrandsRegistration(
  reason: 'provider_host_allowlist_nonempty' | 'provider_host_registration_unverifiable',
): never {
  throw new ProviderHostEnforcementError('strands_agents_sdk', reason);
}

function ownDataValue(owner: object, key: string): unknown {
  try {
    const descriptor = Reflect.getOwnPropertyDescriptor(owner, key);
    if (!descriptor || !('value' in descriptor)) {
      failStrandsRegistration('provider_host_registration_unverifiable');
    }
    return descriptor.value;
  } catch (error) {
    if (error instanceof ProviderHostEnforcementError) throw error;
    failStrandsRegistration('provider_host_registration_unverifiable');
  }
}

function ownString(owner: object, key: string): string {
  const value = ownDataValue(owner, key);
  if (typeof value !== 'string') {
    failStrandsRegistration('provider_host_registration_unverifiable');
  }
  return value;
}

function ownModel(agent: Agent): BedrockModel | OpenAIModel {
  const value = ownDataValue(agent, 'model');
  if (typeof value !== 'object' || value === null) {
    failStrandsRegistration('provider_host_registration_unverifiable');
  }
  return value as BedrockModel | OpenAIModel;
}

function requireStrandsEmptyRegistration(agent: Agent): void {
  try {
    const clients = ownDataValue(agent, '_mcpClients');
    if (!Array.isArray(clients)) {
      failStrandsRegistration('provider_host_registration_unverifiable');
    }
    const clientLength = Reflect.getOwnPropertyDescriptor(clients, 'length');
    if (
      !clientLength ||
      !('value' in clientLength) ||
      typeof clientLength.value !== 'number'
    ) {
      failStrandsRegistration('provider_host_registration_unverifiable');
    }
    if (clientLength.value !== 0) {
      failStrandsRegistration('provider_host_allowlist_nonempty');
    }

    const registry = ownDataValue(agent, '_toolRegistry');
    if (typeof registry !== 'object' || registry === null) {
      failStrandsRegistration('provider_host_registration_unverifiable');
    }
    const tools = ownDataValue(registry, '_tools');
    if (!(tools instanceof Map)) {
      failStrandsRegistration('provider_host_registration_unverifiable');
    }
    const sizeGetter = Reflect.getOwnPropertyDescriptor(Map.prototype, 'size')?.get;
    if (!sizeGetter) {
      failStrandsRegistration('provider_host_registration_unverifiable');
    }
    if (sizeGetter.call(tools) !== 0) {
      failStrandsRegistration('provider_host_allowlist_nonempty');
    }
  } catch (error) {
    if (error instanceof ProviderHostEnforcementError) throw error;
    failStrandsRegistration('provider_host_registration_unverifiable');
  }
}

// 1단계: AgentDefinition → 기본 Strands Agent
// model은 상류 주입 — domain은 모델 선택을 모름
export const createStrandsAgent = (
  def: AgentDefinition,
  model: BedrockModel | OpenAIModel,
  mcpClients: McpClient[],
  agentFactory: StrandsAgentFactory = defaultStrandsAgentFactory,
  attestation: ProviderHostMechanismAttestation =
    new StrictProviderHostMechanismAttestation(),
): Agent => {
  requireEmptyProviderHostMcpNames('strands_mcp', mcpClients);
  requireProviderHostReady(
    attestation.attestStrandsAgents(),
    'strands_agents_sdk',
  );
  let agent: Agent;
  try {
    agent = agentFactory({
      model,
      systemPrompt: def.instructions || `You are ${def.name}. ${def.role}`,
      tools: [],
      name: def.name,
      // printer: false,  // 스트리밍 출력 비활성화
    });
  } catch {
    failStrandsRegistration('provider_host_registration_unverifiable');
  }
  requireStrandsEmptyRegistration(agent);
  return agent;
};

// 2단계: 현재 작업 범위(WorkArea scope) 적용 — systemPrompt 확장
export const withStrandsWorkScope = (
  base: Agent,
  scope: WorkScopeContext,
  agentFactory: StrandsAgentFactory = defaultStrandsAgentFactory,
  attestation: ProviderHostMechanismAttestation =
    new StrictProviderHostMechanismAttestation(),
): Agent => {
  requireStrandsEmptyRegistration(base);
  const config = {
    ...extractConfig(base),
    systemPrompt: `${extractSystemPrompt(base)}\n\n${scope.guidance}`,
  };
  requireProviderHostReady(
    attestation.attestStrandsAgents(),
    'strands_agents_sdk',
  );
  let agent: Agent;
  try {
    agent = agentFactory(config);
  } catch {
    failStrandsRegistration('provider_host_registration_unverifiable');
  }
  requireStrandsEmptyRegistration(agent);
  return agent;
};

// Agent 인스턴스에서 config를 추출하는 헬퍼
// Strands SDK Agent는 clone() 메서드를 제공하지 않으므로 재생성 방식 사용
const extractConfig = (agent: Agent): ConstructorParameters<typeof Agent>[0] => ({
  model: ownModel(agent),
  systemPrompt: extractSystemPrompt(agent),
  tools: [],
  name: ownString(agent, 'name'),
});

const extractSystemPrompt = (agent: Agent): string =>
  ownString(agent, 'systemPrompt');
