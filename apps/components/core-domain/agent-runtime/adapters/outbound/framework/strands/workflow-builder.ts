import { Graph, Swarm } from '@strands-agents/sdk/multiagent';
import type { Agent } from '@strands-agents/sdk';
import type { AgentDefinition } from '../../../../domain/agent-definition/agent-definition.js';
import type { WorkflowDeclaration } from '../../../../domain/workflow-declaration/workflow-declaration.js';
import { classifyRoutingStrategy, findEntryAgentId } from '../../../../domain/workflow-declaration/workflow-routing.js';
import type { CompiledOrchestration } from './types.js';

// Graph — 결정적 DAG (sequential 전략)
export const buildGraph = (
  declarations: WorkflowDeclaration[],
  agents: Map<string, Agent>,
): Graph => {
  const nodes = [...agents.values()];
  const edges: [string, string][] = declarations.map(d => [d.fromAgentId, d.toAgentId]);

  return new Graph({ nodes, edges });
};

// Swarm — 모델 주도 동적 라우팅 (dynamic 전략)
export const buildSwarm = (
  declarations: WorkflowDeclaration[],
  agentDefs: AgentDefinition[],
  agents: Map<string, Agent>,
  maxSteps: number,
): Swarm => {
  const nodes = [...agents.values()];
  // 도메인 라우팅 함수 사용: inbound 없는 에이전트 = entry
  const entryId = findEntryAgentId(declarations, agentDefs) ?? [...agents.keys()][0];

  return new Swarm({ nodes, start: entryId, maxSteps });
};

// WorkflowDeclaration[] + agentMap → CompiledOrchestration
export const buildOrchestration = (
  declarations: WorkflowDeclaration[],
  agentDefs: AgentDefinition[],
  agents: Map<string, Agent>,
  maxCoordination: number | 'unlimited',
): CompiledOrchestration => {
  // 도메인 라우팅 함수 사용
  const strategy = classifyRoutingStrategy(declarations);
  const entryId  = findEntryAgentId(declarations, agentDefs) ?? [...agents.keys()][0];
  const maxSteps = maxCoordination === 'unlimited' ? Infinity : maxCoordination * 5;

  if (strategy === 'sequential') {
    return { strategy: 'graph', orchestrator: buildGraph(declarations, agents), entryAgentId: entryId };
  } else {
    return { strategy: 'swarm', orchestrator: buildSwarm(declarations, agentDefs, agents, maxSteps), entryAgentId: entryId };
  }
};
