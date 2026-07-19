import { handoff, type Agent } from '@openai/agents';
import type { Handoff, TextOutput } from '@openai/agents';
import type { WorkflowDeclaration } from '../../../../domain/workflow-declaration/workflow-declaration.js';
import type { AgentRuntimeContext } from './types.js';
import { buildContextFilter } from './context-filter.js';

// WorkflowDeclaration 배열 + 컴파일된 에이전트 맵 → handoff() 연결 목록
// fromAgentId별로 그룹핑해서 각 Agent에 주입할 handoffs를 반환한다
export const buildHandoffs = (
  declarations: WorkflowDeclaration[],
  agentMap: Map<string, Agent<AgentRuntimeContext>>,
): Map<string, Handoff<AgentRuntimeContext, TextOutput>[]> => {
  const result = new Map<string, Handoff<AgentRuntimeContext, TextOutput>[]>();

  for (const decl of declarations) {
    const toAgent = agentMap.get(decl.toAgentId);
    if (!toAgent) continue;

    const inputFilter = decl.spec.trigger === 'approval_required'
      ? undefined  // approval_required: 필터 없음, execution-policy-guard가 처리
      : buildContextFilter(decl.spec.context);

    const h = handoff(toAgent, {
      ...(inputFilter ? { inputFilter } : {}),
    }) as Handoff<AgentRuntimeContext, TextOutput>;

    const existing = result.get(decl.fromAgentId) ?? [];
    result.set(decl.fromAgentId, [...existing, h]);
  }

  return result;
};
