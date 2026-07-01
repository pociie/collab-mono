import type { ExecutionConfidenceDecision, ExecutionTaskClass } from '../domain/index.js';
import type { ContextRequestIntent } from './ports/inbound/inspect-context.js';
import type { ChatRuntimeContextRef } from './chat-runtime-context.js';

export type ChatRuntimeConfidenceLowAction =
  | 'request_context'
  | 'add_review_agent'
  | 'request_approval'
  | 'stop';

export function inferChatRuntimeTaskClass(input: {
  readonly intent?: ContextRequestIntent;
  readonly agentScope?: readonly string[];
  readonly contextRefs?: readonly ChatRuntimeContextRef[];
}): ExecutionTaskClass {
  if (input.intent === 'workspace_edit') return 'code_change';
  const scope = new Set(input.agentScope ?? []);
  if (scope.has('design')) return 'ui_design';
  if (scope.has('doc')) return 'document_draft';
  if (scope.has('data') || scope.has('devops')) return 'storage_schema';
  const text = (input.contextRefs ?? [])
    .map(ref => ref.kind === 'mission_doc' ? `${ref.label} ${ref.excerpt ?? ''}` : ref.kind)
    .join(' ');
  if (/인증|권한|보안|토큰|삭제|배포/.test(text)) return 'security_sensitive';
  return input.intent === 'status_query' ? 'simple_answer' : 'code_change';
}

export function traceStatusForConfidenceDecision(
  decision: ExecutionConfidenceDecision | string,
): 'running' | 'success' | 'failed' {
  if (decision === 'single_agent') return 'success';
  if (decision === 'stop' || decision === 'request_context') return 'failed';
  return 'running';
}

function confidenceLowActionLabel(action: ChatRuntimeConfidenceLowAction | undefined): string {
  if (action === 'request_context') return '추가 컨텍스트 요청';
  if (action === 'add_review_agent') return 'Review Agent 추가';
  if (action === 'request_approval') return '사용자 승인 요청';
  if (action === 'stop') return '실행 중단 권고';
  return '정책 미지정';
}

export function confidenceTransitionSummary(input: {
  readonly score: number;
  readonly threshold: number;
  readonly decision: ExecutionConfidenceDecision | string;
  readonly action?: ChatRuntimeConfidenceLowAction;
  readonly recommendedAgents?: readonly string[];
}): string {
  const score = Math.round(input.score * 100);
  const threshold = Math.round(input.threshold * 100);
  const action = confidenceLowActionLabel(input.action);
  const agents = input.recommendedAgents?.length
    ? ` · 후보 ${input.recommendedAgents.join(', ')}`
    : '';
  return `신뢰도 ${score}%가 기준 ${threshold}%보다 낮아 ${action}로 전환합니다.${agents}`;
}
