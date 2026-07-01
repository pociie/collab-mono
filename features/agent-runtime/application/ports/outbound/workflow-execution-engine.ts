// WorkflowExecutionEngine 아웃바운드 포트
// 프레임워크 의존 없음 — OpenAI / Strands 양쪽 어댑터가 구조적 타입으로 만족
// engine.ts composition root에서 구현체를 외부 주입한다

import type { WorkflowObservation } from '../../../domain/quality/index.js';

// 컨텍스트 아이템 — 미션 실행 시 에이전트에게 제공되는 참조 정보
export type WorkflowContextItem = {
  missionId: string;
  name: string;
  detail: string;
  use: string;
  prior: boolean;
};

export type WorkflowExecutionRef = {
  requestId: string;
  requestLabel: string;
  requestExcerpt: string;
  taskId?: string;
  taskLabel?: string;
};

// 실행 컨텍스트 — engine에 전달되는 실행 시점 입력
export type WorkflowExecutionContext = {
  missionId: string;
  workAreaIds: string[];
  contextItems?: WorkflowContextItem[];
  declarationId?: string;
  executionRef?: WorkflowExecutionRef;
};

// 도메인 수준 스트리밍 이벤트
// OpenAI WorkflowStreamEvent / Strands AgentStreamEvent 양쪽과 구조적으로 호환
export type WorkflowExecutionEvent =
  | { kind: 'agent_started';     agentId: string; executionRef?: WorkflowExecutionRef }
  | { kind: 'text_delta';        agentId: string; delta: string; executionRef?: WorkflowExecutionRef }
  | { kind: 'reasoning_delta';   agentId: string; delta: string; executionRef?: WorkflowExecutionRef }
  | { kind: 'tool_called';       agentId: string; toolName: string; executionRef?: WorkflowExecutionRef }
  | { kind: 'handoff_initiated'; fromAgentId: string; toAgentId: string; executionRef?: WorkflowExecutionRef }
  | { kind: 'approval_required'; declarationId: string; executionRef?: WorkflowExecutionRef }
  | { kind: 'policy_exceeded';   reason: 'max_coordination' | 'max_session_wait'; executionRef?: WorkflowExecutionRef }
  | { kind: 'workflow_completed'; finalOutput: string; executionRef?: WorkflowExecutionRef };

// 실행 결과 — GuardedWorkflowResult와 구조적으로 호환
export type WorkflowRunResult =
  | { kind: 'completed';         finalOutput: string }
  | { kind: 'policy_exceeded';   reason: 'max_coordination' | 'max_session_wait' }
  | { kind: 'approval_required'; declarationId: string };

// 아웃바운드 포트 인터페이스
// 구현체(OpenAI/Strands 어댑터)는 engine.ts에서 외부 주입된다
//
// 관찰(WorkflowObservation) 수집은 포트 메서드가 아니라
// createOpenAIWorkflowEngine / createStrandsWorkflowEngine의 onObservation
// 콜백으로 처리한다 — composition root가 recordWorkflowObservation use-case와 연결
export interface WorkflowExecutionEngine {
  stream(
    entryInput: string,
    ctx: WorkflowExecutionContext,
  ): AsyncIterable<WorkflowExecutionEvent>;

  run(
    entryInput: string,
    ctx: WorkflowExecutionContext,
  ): Promise<WorkflowRunResult>;
}

// 미래 NestJS 모듈 등록 시 사용할 Provider Token
// Phase 2 (apps/services/agent NestJS 이관) 시점에 아래 패턴으로 등록한다:
//
//   @Module({
//     providers: [
//       {
//         provide: WORKFLOW_ENGINE_TOKEN,
//         useFactory: (cfg: WorkflowEngineConfig): WorkflowExecutionEngine =>
//           cfg.type === 'openai'
//             ? createOpenAIWorkflowEngine({ ...cfg.openai, onObservation })
//             : createStrandsWorkflowEngine({ ...cfg.strands, onObservation }),
//         inject: [WORKFLOW_ENGINE_CONFIG],
//       },
//     ],
//   })
//   export class AgentModule {}
//
// 현재(In-process / Worker Thread)는 engine.ts의 createAgentComposition()이
// 팩토리 함수 주입 방식으로 동일 역할을 수행한다. (AD-10 참고)
export const WORKFLOW_ENGINE_TOKEN = 'WORKFLOW_ENGINE_TOKEN' as const;

// WorkflowObservation은 이 포트에서 재사용하기 위해 re-export
export type { WorkflowObservation };
