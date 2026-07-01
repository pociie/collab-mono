// OpenAI Agents SDK 런타임 타입 정의
// @openai/agents SDK 어댑터에서 사용하는 공유 타입

import type { WorkflowObservation } from '../../../../domain/quality/workflow-observation.js';

// 워크플로우 전반에 흐르는 런타임 컨텍스트
// AgentDefinition에 없는 실행 시점 정보를 담는다
export type WorkflowContextItem = {
  missionId: string;
  name: string;
  detail: string;
  use: string;
  prior: boolean;
};

export type AgentRuntimeContext = {
  missionId: string;
  workAreaIds: string[];
  contextItems: WorkflowContextItem[];
  coordinationCount: number;
  sessionStartedAt: Date;
};

// SDK 스트리밍 이벤트 → Collab 도메인 이벤트
export type WorkflowStreamEvent =
  | { kind: 'agent_started';      agentId: string }
  | { kind: 'text_delta';         agentId: string; delta: string }
  | { kind: 'reasoning_delta';    agentId: string; delta: string }
  | { kind: 'tool_called';        agentId: string; toolName: string }
  | { kind: 'handoff_initiated';  fromAgentId: string; toAgentId: string }
  | { kind: 'approval_required';  declarationId: string }
  | { kind: 'policy_exceeded';    reason: 'max_coordination' | 'max_session_wait' }
  | { kind: 'workflow_completed'; finalOutput: string };

export type GuardedWorkflowResult =
  | { kind: 'completed';         finalOutput: string }
  | { kind: 'policy_exceeded';   reason: 'max_coordination' | 'max_session_wait' }
  | { kind: 'approval_required'; declarationId: string };

// MCP 연결 설정 — 도메인은 이름만 참조, transport는 상류 주입
export type MCPServerConfig =
  | {
      name: string;
      transport: 'stdio';
      command: string;
      args: string[];
      env?: Record<string, string>;
    }
  | {
      name: string;
      transport: 'streamable-http';
      url: string;
      headers?: Record<string, string>;
    };

// WorkflowObservation 누적 빌더 (TracingProcessor 내부 사용)
export type ObservationBuilder = {
  runId: string;
  declarationId: string;
  capturedAt: Date;
  agentTurns: number;
  toolCalls: number;
  failedToolCalls: number;
  handoffs: number;
  guardrailRejections: number;
  totalTokens: number;
  durationMs: number;
  reasoningSteps: number;
  outcome: WorkflowObservation['outcome'];
};
