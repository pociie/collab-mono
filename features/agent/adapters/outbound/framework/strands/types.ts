import type { Agent } from '@strands-agents/sdk';
import type { Graph } from '@strands-agents/sdk/multiagent';
import type { Swarm } from '@strands-agents/sdk/multiagent';
import type { MCPServerConfig } from '../openai-agents/types.js';
import type { AgentRuntimeContext, WorkflowStreamEvent, GuardedWorkflowResult } from '../openai-agents/types.js';

export type { MCPServerConfig, AgentRuntimeContext, WorkflowStreamEvent, GuardedWorkflowResult };

// Strands 전용 모델 설정 — domain은 모델을 알지 못한다
export type StrandsModelConfig =
  | {
      readonly provider: 'bedrock';
      readonly modelId: string;
      readonly region?: string;
      readonly maxTokens?: number;
    }
  | {
      readonly provider: 'openai';
      readonly modelId?: string;
      readonly maxTokens?: number;
    };

// 컴파일된 오케스트레이션 — Graph 또는 Swarm
export type CompiledOrchestration =
  | { strategy: 'graph'; orchestrator: Graph; entryAgentId: string }
  | { strategy: 'swarm'; orchestrator: Swarm; entryAgentId: string };

export type CompiledStrandsWorkflow = {
  orchestration: CompiledOrchestration;
  agentMap: Map<string, Agent>;
  close: () => Promise<void>;
};
