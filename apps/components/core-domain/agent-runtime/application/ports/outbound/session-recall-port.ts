// Chat 세션 원문/recall 저장소의 outbound 포트.
//
// features/agent-runtime(로컬 런타임)가 소유하는 능력이지만, 도메인/use-case는 SQLite 구현을
// 알지 않고 이 포트로만 append/recall을 요청한다. 모든 메서드는 향후 서버/로컬 분리 시
// transport 경계로 승격될 수 있도록 비동기(Promise) 시그니처를 유지한다.
//
// 설계 문서: resources/plan/context-engineering-session-store.md

import type {
  RuntimeSessionAgentBindingSnapshot,
  RuntimeSessionAssignmentSnapshot,
  RuntimeSessionCompositionSnapshot,
  RuntimeSessionDecisionSnapshot,
  RuntimeSessionEventSnapshot,
  RuntimeSessionOwnershipClaimSnapshot,
  RuntimeSessionState,
} from '../../../domain/runtime-session/runtime-work-session.js';

export type SessionRunKind = 'orchestrator' | 'sub_agent';

export type SessionRecallKind = 'message' | 'run_output' | 'trace' | 'manifest_context';

export interface EnsureSessionInput {
  readonly sessionId: string;
  readonly teamId?: string;
  readonly projectId?: string;
  readonly workspacePath?: string;
  readonly createdAt: number;
}

export interface AppendMessageInput {
  readonly sessionId: string;
  readonly messageId: string;
  readonly requestRefId?: string;
  readonly role: 'user' | 'assistant';
  readonly content: string;
  readonly createdAt: number;
  readonly parentMessageId?: string;
}

export interface AppendRunInput {
  readonly sessionId: string;
  readonly runId: string;
  readonly requestRefId?: string;
  readonly kind: SessionRunKind;
  readonly status: string;
  readonly agentLabel?: string;
  // sub-agent 위임 지시 / orchestrator 사용자 지시. @ 참조 recall 시 렌더에 사용.
  readonly instruction?: string;
  readonly manifestSnapshotId?: string;
  readonly createdAt: number;
  // run의 최종 산출물 요약. FTS recall 대상(run_output)이 된다.
  readonly outputSummary?: string;
}

// run 생성 후 산출물이 확정됐을 때 output_summary를 갱신하고 run_output recall을 인덱싱한다.
export interface AppendRunOutputInput {
  readonly sessionId: string;
  readonly runId: string;
  readonly source: string;
  readonly summary: string;
  readonly content?: string;
  readonly createdAt: number;
}

export interface AppendTraceInput {
  readonly sessionId: string;
  readonly traceId: string;
  readonly runId: string;
  readonly type: string;
  readonly status?: string;
  readonly summary: string;
  readonly detail?: unknown;
  readonly createdAt: number;
}

export interface AppendManifestInput {
  readonly sessionId: string;
  readonly manifestSnapshotId: string;
  readonly runId: string;
  readonly provider?: string;
  readonly model?: string;
  // 모델 입력에 실제로 들어간 컨텍스트 항목들(label/excerpt). FTS recall 대상(manifest_context).
  readonly loadedContext?: unknown;
  readonly handoff?: unknown;
  readonly budgetReport?: unknown;
  readonly createdAt: number;
}

export interface SessionRecallSearchInput {
  readonly sessionId?: string;
  readonly query: string;
  readonly kinds?: readonly SessionRecallKind[];
  readonly limit?: number;
}

export interface SessionRecallHit {
  readonly kind: SessionRecallKind;
  readonly refId: string;
  readonly sessionId: string;
  readonly runId?: string;
  readonly excerpt: string;
  // WorkflowAgentPanel Context Stack 출처 표기에 쓰는 사람이 읽는 label.
  readonly source: string;
  readonly createdAt: number;
}

// append-only 기록 면.
export interface SessionLogAppend {
  ensureSession(input: EnsureSessionInput): Promise<void>;
  appendMessage(input: AppendMessageInput): Promise<void>;
  appendRun(input: AppendRunInput): Promise<void>;
  appendRunOutput(input: AppendRunOutputInput): Promise<void>;
  updateRunStatus(runId: string, status: string): Promise<void>;
  appendTrace(input: AppendTraceInput): Promise<void>;
  appendManifest(input: AppendManifestInput): Promise<void>;
  appendComposition(input: RuntimeSessionCompositionSnapshot): Promise<void>;
  appendAgentBinding(input: RuntimeSessionAgentBindingSnapshot): Promise<void>;
  appendAssignment(input: RuntimeSessionAssignmentSnapshot): Promise<void>;
  updateAssignmentStatus(assignmentId: string, status: string, updatedAt: string): Promise<void>;
  appendOwnershipClaim(input: RuntimeSessionOwnershipClaimSnapshot): Promise<void>;
  appendDecision(input: RuntimeSessionDecisionSnapshot): Promise<void>;
  appendSessionEvent(input: RuntimeSessionEventSnapshot): Promise<void>;
  updateSessionState(
    sessionId: string,
    state: RuntimeSessionState,
    updatedAt: string,
  ): Promise<void>;
}

// @ 참조(orchestrator_run / sub_agent_run)를 durable storage에서 복원한 스냅샷.
export interface RunRecallSnapshot {
  readonly runId: string;
  readonly kind: SessionRunKind;
  readonly agentLabel?: string;
  readonly instruction?: string;
  readonly outputSummary?: string;
  readonly outputContent?: string;
  // orchestrator run 전용: 연결된 사용자/assistant 메시지
  readonly userInstruction?: string;
  readonly finalAnswer?: string;
}

// FTS 검색 면. 원문 + 주변 run metadata를 함께 반환한다(LLM 요약 아님).
export interface SessionRecallQuery {
  search(input: SessionRecallSearchInput): Promise<readonly SessionRecallHit[]>;
  // @ 참조된 run을 runId로 복원한다. in-memory hot cache가 비었을 때의 fallback.
  getRunRecall(runId: string): Promise<RunRecallSnapshot | null>;
}

export type SessionRecallPort = SessionLogAppend & SessionRecallQuery;
