import { useMemo, useState } from 'react';
import { useChatRuntimeStore, selectDynamicWorkflow } from '@/lib/chat-client/chat-runtime-store';
import type { DynamicWorkflowNode } from '@/lib/chat-client/chat-runtime-store';
import type {
  ApprovalRequestDto,
  ChatTraceEventDto,
} from '@/lib/chat-client/chat-session-contract';
import {
  DiffPatchView,
  RuntimeTraceItem,
} from '@/pages/workspace/components/chat/RuntimeTraceItem';
import styles from '@/pages/workspace/workspace.module.css';

// ── 런타임 상태 메타 ────────────────────────────────────────────────────────────

const STATUS_META: Record<string, { label: string; color: string }> = {
  queued: { label: '대기열', color: 'var(--fg-subtle)' },
  running: { label: '작업 진행 중', color: 'var(--primary)' },
  waiting_approval: { label: '승인 대기', color: 'var(--warn)' },
  completed: { label: '완료', color: 'var(--success)' },
  failed: { label: '실패', color: 'var(--danger)' },
  cancelled: { label: '중단', color: 'var(--fg-subtle)' },
};

function statusMeta(status: string): { label: string; color: string } {
  return STATUS_META[status] ?? STATUS_META.running;
}

function approvalDecisionSummary(approval: ApprovalRequestDto): string | undefined {
  const decisions = approval.detail?.decisions ?? [];
  if (!decisions.length && !approval.detail?.consensus) return undefined;
  const consensus = approval.detail?.consensus
    ? `consensus ${approval.detail.consensus.decision} ${Math.round(approval.detail.consensus.agreementScore * 100)}%`
    : undefined;
  const runtimeHooks = decisions.filter(decision => decision.kind === 'runtime_policy_hook').length;
  const capabilityCount = decisions.filter(
    decision => decision.kind !== 'context' && decision.kind !== 'consensus',
  ).length;
  return (
    [
      consensus,
      runtimeHooks ? `${runtimeHooks} hooks` : undefined,
      capabilityCount ? `${capabilityCount} capabilities` : undefined,
    ]
      .filter(Boolean)
      .join(' · ') || undefined
  );
}

const TRACE_TYPE_META: Record<string, string> = {
  file_plan: '편집 계획',
  file_edit: '파일 수정',
  tool_call: '도구 호출',
  tool_result: '도구 결과',
  web_fetch: '웹 요청',
  verification: '검증',
  handoff: '핸드오프',
  continuation_loaded: '이어받기 상태',
  handoff_package_created: '핸드오프 패키지',
  handoff_context_filtered: '핸드오프 컨텍스트 필터',
  handoff_revision_recorded: '핸드오프 리비전',
  handoff_reload_loaded: '핸드오프 리로드 적용',
  handoff_reload_deferred: '핸드오프 리로드 보류',
  handoff_reload_requested: '핸드오프 리로드 요청',
  guardrail: '가드레일',
  context_assembly: '컨텍스트 조립',
  runtime_tools_projected: '런타임 도구 투영',
  context_inspection: '컨텍스트 점검',
  context_compaction: '컨텍스트 축약',
  context_sufficiency: '컨텍스트 충분성',
  confidence: '실행 신뢰도',
  dynamic_workflow_plan: '동적 워크플로 계획',
  consensus: 'Agent 합의',
  model_started: '모델 실행',
  reasoning_delta: '추론',
  output_created: '산출물 생성',
  instruction_created: '지시 생성',
  routing_decision: '라우팅 결정',
  context_resolved: '컨텍스트 연결',
  error: '오류',
};

function traceToStepEvent(event: { type: string; summary: string }): ChatTraceEventDto {
  return { type: 'step', label: TRACE_TYPE_META[event.type] ?? event.type, content: event.summary };
}

// ── 에이전트 상세 (우측) ────────────────────────────────────────────────────────

function AgentDetailView({ node }: { node: DynamicWorkflowNode | undefined }) {
  const approvals = useChatRuntimeStore(s => s.approvalRequests);
  const runTraceEvents = useChatRuntimeStore(s => s.runTraceEvents);
  const resolveApproval = useChatRuntimeStore(s => s.resolveApproval);
  const cancelRun = useChatRuntimeStore(s => s.cancelRun);

  if (!node) {
    return (
      <div className={styles.agentDetailPane}>
        <div className={styles.agentInProgressNote}>
          <span style={{ color: 'var(--fg-subtle)', fontSize: 12 }}>
            활성화된 sub-agent가 없습니다.
          </span>
        </div>
      </div>
    );
  }

  const meta = statusMeta(node.status);
  const approval = Object.values(approvals).find(
    item => item.subAgentRunId === node.id && item.status === 'pending',
  );
  const traces = (runTraceEvents[node.id] ?? []).slice(-4);
  const instruction = node.instruction.replace(/\s+/g, ' ').trim();

  return (
    <div className={styles.agentDetailPane}>
      {/* 헤더 */}
      <div className={styles.agentDetailHeader}>
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            flexShrink: 0,
            background: `color-mix(in srgb, ${meta.color} 18%, transparent)`,
            border: `1.5px solid ${meta.color}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 20,
          }}
        >
          🤖
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--fg)' }}>{node.label}</div>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              marginTop: 3,
              padding: '2px 8px',
              borderRadius: 999,
              background: `color-mix(in srgb, ${meta.color} 18%, transparent)`,
              color: meta.color,
              fontSize: 11,
              fontWeight: 600,
            }}
          >
            <span
              style={{
                width: 5,
                height: 5,
                borderRadius: '50%',
                background: meta.color,
                animation:
                  node.isActive && node.status !== 'queued'
                    ? 'pulseDot 1s ease-in-out infinite'
                    : 'none',
              }}
            />
            {meta.label}
          </span>
        </div>
        {node.isActive && cancelRun && (
          <button
            type="button"
            className={styles.activePlanTagAction}
            onClick={() => cancelRun(node.id)}
          >
            중단
          </button>
        )}
      </div>

      {/* 승인 대기 카드 */}
      {approval && (
        <div className={styles.agentDetailTaskCard}>
          <div className={styles.approvalCard}>
            <div className={styles.approvalCardMain}>
              <span className={styles.approvalCardTitle}>{approval.title}</span>
              <span className={styles.approvalCardSummary}>
                {approval.summary}
                {approval.files?.length ? ` · ${approval.files.length}개 파일` : ''}
              </span>
              {approvalDecisionSummary(approval) && (
                <span className={styles.approvalCardSummary}>
                  {approvalDecisionSummary(approval)}
                </span>
              )}
            </div>
            <div className={styles.approvalCardActions}>
              <button
                type="button"
                className={styles.approvalRejectBtn}
                onClick={() => resolveApproval?.(approval.id, false)}
                disabled={!resolveApproval}
              >
                거부
              </button>
              <button
                type="button"
                className={styles.approvalApproveBtn}
                onClick={() => resolveApproval?.(approval.id, true)}
                disabled={!resolveApproval}
              >
                승인
              </button>
            </div>
          </div>
          {/* 승인 대상 코드 변경 미리보기 */}
          {(approval.files ?? []).slice(0, 5).map(file => (
            <div key={`${approval.id}-${file.path}`} style={{ marginTop: 6 }}>
              <div
                style={{
                  fontSize: 10,
                  fontFamily: 'var(--font-mono, monospace)',
                  color: 'var(--fg-muted)',
                  marginBottom: 2,
                }}
              >
                {file.action === 'create' ? '신규' : '수정'} · {file.path}
              </div>
              {file.patch && <DiffPatchView patch={file.patch} />}
            </div>
          ))}
        </div>
      )}

      {/* 지시 / 목적 */}
      <div className={styles.agentDetailTaskCard}>
        <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--fg-subtle)', marginBottom: 4 }}>
          작업 지시
        </div>
        <div
          style={{
            fontSize: 12,
            color: 'var(--fg)',
            lineHeight: 1.5,
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
          }}
        >
          {instruction || node.purpose}
        </div>
      </div>

      {/* 최근 trace */}
      {traces.length > 0 && (
        <div className={styles.agentDetailTaskCard}>
          <div
            style={{ fontSize: 11, fontWeight: 800, color: 'var(--fg-subtle)', marginBottom: 4 }}
          >
            최근 작업
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {traces.map((trace, i) => (
              <RuntimeTraceItem key={`${node.id}-trace-${i}`} event={traceToStepEvent(trace)} />
            ))}
          </div>
        </div>
      )}

      {/* 진행 중 표시 */}
      {node.isActive && node.status === 'running' && traces.length === 0 && (
        <div className={styles.agentInProgressNote}>
          <span>⟳</span>
          <span>에이전트가 작업 중입니다…</span>
        </div>
      )}
    </div>
  );
}

// ── 메인 컴포넌트 ────────────────────────────────────────────────────────────────

export function ActiveAgentPanel() {
  const subAgentRuns = useChatRuntimeStore(s => s.subAgentRuns);
  const orchestratorRuns = useChatRuntimeStore(s => s.orchestratorRuns);
  const fadingRunIds = useChatRuntimeStore(s => s.fadingRunIds);
  const approvals = useChatRuntimeStore(s => s.approvalRequests);

  const dynamicWorkflow = useMemo(
    () => selectDynamicWorkflow({ subAgentRuns, orchestratorRuns, fadingRunIds }),
    [subAgentRuns, orchestratorRuns, fadingRunIds],
  );
  const nodes = dynamicWorkflow.nodes;

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const selected =
    nodes.find(n => n.id === selectedNodeId) ?? nodes.find(n => n.isActive) ?? nodes[0];

  const pendingCount = nodes.filter(node =>
    Object.values(approvals).some(a => a.subAgentRunId === node.id && a.status === 'pending'),
  ).length;

  if (nodes.length === 0) {
    return (
      <div className={styles.subagentMonitor}>
        <div className={styles.agentListPane}>
          <div className={styles.agentListHeader}>
            <span className={styles.agentListHeaderTitle}>Active Agents</span>
          </div>
          <div className={styles.agentListBody}>
            <div className={styles.agentInProgressNote}>
              <span style={{ color: 'var(--fg-subtle)', fontSize: 12 }}>
                현재 활성화된 sub-agent가 없습니다.
              </span>
            </div>
          </div>
        </div>
        <AgentDetailView node={undefined} />
      </div>
    );
  }

  return (
    <div className={styles.subagentMonitor}>
      {/* ── 좌측: 활성 에이전트 목록 ── */}
      <div className={styles.agentListPane}>
        <div className={styles.agentListHeader}>
          <span className={styles.agentListHeaderTitle}>Active Agents</span>
        </div>

        <div className={styles.agentListBody}>
          {nodes.map(node => {
            const meta = statusMeta(node.status);
            const isSelected = selected?.id === node.id;
            const isPulse = node.isActive && node.status !== 'queued';
            const hasApproval = Object.values(approvals).some(
              a => a.subAgentRunId === node.id && a.status === 'pending',
            );
            const itemClass = [
              styles.agentListItem,
              isSelected ? styles.agentListItemSelected : '',
              node.isFading ? styles.agentItemExit : styles.agentItemEnter,
            ]
              .filter(Boolean)
              .join(' ');

            return (
              <button
                key={node.id}
                type="button"
                className={itemClass}
                onClick={() => setSelectedNodeId(node.id)}
              >
                {/* 아바타 */}
                <div style={{ position: 'relative', width: 32, height: 32, flexShrink: 0 }}>
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 9,
                      background: `color-mix(in srgb, ${meta.color} 20%, transparent)`,
                      border: `1.5px solid ${meta.color}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 15,
                      boxShadow: isPulse
                        ? `0 0 0 3px color-mix(in srgb, ${meta.color} 18%, transparent)`
                        : 'none',
                    }}
                  >
                    🤖
                  </div>
                  <span
                    style={{
                      position: 'absolute',
                      bottom: -1,
                      right: -1,
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: meta.color,
                      border: '2px solid var(--bg-elev-1)',
                      animation: isPulse ? 'pulseDot 1s ease-in-out infinite' : 'none',
                    }}
                  />
                </div>

                {/* 라벨 + 상태 */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--fg)' }}>
                    {node.label}
                  </div>
                  <div
                    style={{
                      fontSize: 10.5,
                      color: 'var(--fg-subtle)',
                      marginTop: 1,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {node.purpose}
                  </div>
                </div>

                {/* 승인 필요 배지 */}
                {hasApproval && (
                  <span
                    style={{
                      padding: '2px 6px',
                      borderRadius: 999,
                      fontSize: 10,
                      fontWeight: 700,
                      background: 'color-mix(in srgb, var(--warn) 16%, transparent)',
                      color: 'var(--warn)',
                      flexShrink: 0,
                    }}
                  >
                    승인 필요
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {pendingCount > 0 && (
          <div className={styles.agentListFooter}>
            <span style={{ fontSize: 11, color: 'var(--warn)' }}>
              {pendingCount}개 에이전트 승인 필요
            </span>
          </div>
        )}
      </div>

      {/* ── 우측: 에이전트 상세 ── */}
      <AgentDetailView node={selected} />
    </div>
  );
}
