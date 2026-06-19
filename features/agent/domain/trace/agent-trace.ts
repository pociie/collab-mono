// 런타임(Codex / OpenAI Agents SDK / Claude Agent SDK / Strands)에 무관한 정규화 트레이스 이벤트
// 각 어댑터가 이 타입으로 번역 → AgentTraceRepository에 저장 → UI "Worked for" 패널에 표시

export type AgentTraceEvent =
  | { kind: 'reasoning_step'; agentId: string; summary: string; ts: number }
  | { kind: 'plan_update';    agentId: string; plan: string;    ts: number }
  | { kind: 'tool_call';      agentId: string; toolName: string; args?: unknown;
      status: 'pending' | 'success' | 'failed'; ts: number }
  | { kind: 'file_change';    path: string; changeType: 'created' | 'modified' | 'deleted'; ts: number }
  | { kind: 'web_search';     query: string; ts: number }
  | { kind: 'agent_message';  agentId: string; content: string; ts: number }
  | { kind: 'handoff';        fromAgentId: string; toAgentId: string; ts: number };

// 한 workflow run의 누적 트레이스 값 타입
export type AgentExecutionTrace = {
  readonly runId: string;
  readonly events: readonly AgentTraceEvent[];
  readonly isStreaming: boolean;
  readonly startedAt: number;
  readonly completedAt?: number;
};

// 순수 빌더 함수 — 불변 값 반환
export const createTrace = (runId: string): AgentExecutionTrace => ({
  runId,
  events: [],
  isStreaming: true,
  startedAt: Date.now(),
});

export const appendTraceEvent = (
  trace: AgentExecutionTrace,
  event: AgentTraceEvent,
): AgentExecutionTrace => ({
  ...trace,
  events: [...trace.events, event],
});

export const completeTrace = (trace: AgentExecutionTrace): AgentExecutionTrace => ({
  ...trace,
  isStreaming: false,
  completedAt: Date.now(),
});
