// WebSocket 인바운드 어댑터 포트 — chat 실시간 스트리밍 계약
//
// 장기 목표(AD-4): chat 저장소를 Redis로 교체 + WebSocket 실시간 스트리밍
//
// 라이브러리 선택 시 이 포트를 구현하는 어댑터를 추가한다:
//   ws (Node.js 네이티브, 경량)
//   socket.io (방·브로드캐스트 추상화 포함)
//   Hono WebSocket (Vite dev server 친화적)
//
// 클라이언트 ↔ 서버 메시지 프로토콜은 이 파일에서 정의한다.
// 실제 WebSocket 핸들러(upgrade, connection 이벤트)는 어댑터 구현체가 담당한다.
import type { AdjustmentResponse } from '../../../domain/execution/adjustment-surface.js';

// ──────────────────────────────────────────────────────────────────────────────
// 클라이언트 → 서버 (Inbound)
// ──────────────────────────────────────────────────────────────────────────────

export type WsInMessage =
  | {
      kind: 'open_session';
      channelId: string;
      userId: string;
    }
  | {
      kind: 'send_instruction';
      channelId: string;
      content: string;
      authorId: string;
      exchangeId: string;
      executionId: string;
      childChannelId?: string;
    }
  | {
      kind: 'submit_adjustment';
      adjustmentId: string;
      executionId: string;
      responderId: string;
      response: AdjustmentResponse;
    }
  | {
      kind: 'halt_execution';
      channelId: string;
      executionId: string;
    };

// ──────────────────────────────────────────────────────────────────────────────
// 서버 → 클라이언트 (Outbound)
// ──────────────────────────────────────────────────────────────────────────────

export type WsOutMessage =
  // 세션 초기화 완료
  | { kind: 'session_opened'; channelId: string }
  // 인스트럭션 수신 — 실행 시작
  | { kind: 'instruction_accepted'; channelId: string; executionId: string }
  | { kind: 'instruction_forked';   parentChannelId: string; childChannelId: string; executionId: string }
  // 워크플로우 실행 스트리밍 이벤트 (WorkflowStreamEvent 미러)
  | { kind: 'agent_started';     agentId: string }
  | { kind: 'text_delta';        agentId: string; delta: string }
  | { kind: 'tool_called';       agentId: string; toolName: string }
  | { kind: 'handoff_initiated'; fromAgentId: string; toAgentId: string }
  | { kind: 'adjustment_requested'; adjustmentId: string; executionId: string }
  | { kind: 'workflow_completed';   executionId: string; finalOutput: string }
  // 조정 제출 완료
  | { kind: 'adjustment_settled'; adjustmentId: string }
  // 에러
  | { kind: 'error'; code: string; message: string };

// ──────────────────────────────────────────────────────────────────────────────
// 어댑터 포트
// ──────────────────────────────────────────────────────────────────────────────

// WebSocket 연결 컨텍스트 — 어댑터가 전달하는 소켓 추상화
export type WsConnection = {
  id:    string;
  send:  (msg: WsOutMessage) => void;
  close: () => void;
};

// 어댑터 포트 인터페이스 — composition root가 use case들을 주입해 구현한다
export interface WebSocketStreamHandler {
  onConnect(connection: WsConnection): void;
  onMessage(connection: WsConnection, message: WsInMessage): Promise<void>;
  onDisconnect(connectionId: string): void;
}
