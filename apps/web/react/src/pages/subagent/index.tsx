'use client';

import { useMemo } from 'react';
import type { PageProps } from '@/pages/types';
import {
  LayoutPlaceholder,
  PageHeader,
} from '@/features/display/ui/index';
import {
  AgentScopeMonitorSection,
  MissionHarnessInspectionSection,
} from '@/pages/subagent/sections';
import { useChatRuntimeStore } from '@/lib/chat-client/chat-runtime-store';
import { DiffPatchView, RuntimeTraceItem } from '@/pages/workspace/components/chat/RuntimeTraceItem';
import { useChatSession } from '@/lib/chat-client';
import { useWorkspaceMissionUiStore } from '@/stores/workspace-mission-ui-store';
import type {
  ApprovalRequestDto,
  SubAgentRunDto,
  OrchestratorRunDto,
  RunTraceEventDto,
  ChatTraceEventDto,
} from '@/lib/chat-client/chat-session-contract';
import pageStyles from '@/pages/page-layout.module.css';
import styles from '@/pages/subagent/subagent.module.css';

function isActiveRuntimeStatus(status: string): boolean {
  return status === 'queued' || status === 'running' || status === 'waiting_approval';
}

function statusLabel(status: string): string {
  if (status === 'waiting_approval') return '승인 대기';
  if (status === 'running') return '작업 중';
  if (status === 'queued') return '대기열';
  if (status === 'completed') return '완료';
  if (status === 'failed') return '실패';
  if (status === 'cancelled') return '중단';
  return status;
}

function approvalForRun(
  approvals: ApprovalRequestDto[],
  run: SubAgentRunDto,
): ApprovalRequestDto | undefined {
  return approvals.find(approval => (
    approval.subAgentRunId === run.id && approval.status === 'pending'
  ));
}

function isWorkspaceEditRun(
  run: SubAgentRunDto,
  approval: ApprovalRequestDto | undefined,
): boolean {
  return approval?.action === 'workspace_edit' || run.output?.kind === 'workspace_edit';
}

const FILE_ACTION_LABEL: Record<string, { label: string; color: string }> = {
  create: { label: '추가', color: 'var(--success)' },
  update: { label: '수정', color: 'var(--primary)' },
};

function AgentRailCard({
  run,
  approval,
  isWorkspaceEdit,
}: {
  run: SubAgentRunDto;
  approval: ApprovalRequestDto | undefined;
  isWorkspaceEdit: boolean;
}) {
  const isWaiting = run.status === 'waiting_approval';
  return (
    <div className={`${styles.agent} ${isWaiting ? styles.agentActive : ''}`}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 2 }}>
        <strong style={{ flex: 1, minWidth: 0 }}>{run.label}</strong>
        {isWorkspaceEdit && (
          <span style={{
            flexShrink: 0,
            padding: '1px 5px',
            borderRadius: 4,
            fontSize: 9,
            fontWeight: 800,
            background: 'color-mix(in srgb, var(--warn) 14%, var(--bg-elev-1))',
            color: 'var(--warn)',
          }}>
            워크스페이스
          </span>
        )}
      </div>
      <span>{statusLabel(run.status)}</span>
      <span>{run.providerId ?? 'model'}{run.model ? ` · ${run.model}` : ''}</span>
      {approval && (
        <span style={{ color: 'var(--warn)', marginTop: 2 }}>
          {approval.files?.length ?? 0}개 파일 승인 대기
        </span>
      )}
    </div>
  );
}

function RequestCell({
  run,
  approval,
  isWorkspaceEdit,
}: {
  run: SubAgentRunDto;
  approval: ApprovalRequestDto | undefined;
  isWorkspaceEdit: boolean;
}) {
  const files = approval?.files ?? [];
  return (
    <div className={styles.scopeMetric}>
      <strong>{approval?.title ?? statusLabel(run.status)}</strong>
      <span>{approval?.summary ?? run.output?.summary ?? run.purpose}</span>
      {isWorkspaceEdit && files.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}>
          {files.slice(0, 5).map(file => {
            const meta = FILE_ACTION_LABEL[file.action] ?? { label: file.action, color: 'var(--fg-muted)' };
            return (
              <div key={`${approval?.id}-${file.path}`} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span style={{
                    flexShrink: 0,
                    padding: '0px 4px',
                    borderRadius: 3,
                    fontSize: 9,
                    fontWeight: 800,
                    background: `color-mix(in srgb, ${meta.color} 14%, var(--bg))`,
                    color: meta.color,
                  }}>
                    {meta.label}
                  </span>
                  <span style={{
                    flex: 1,
                    minWidth: 0,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    fontFamily: 'var(--font-mono, monospace)',
                    fontSize: 10,
                    color: 'var(--fg-muted)',
                  }}>
                    {file.path}
                  </span>
                </div>
                {file.patch && <DiffPatchView patch={file.patch} />}
              </div>
            );
          })}
          {files.length > 5 && (
            <span style={{ fontSize: 9.5, color: 'var(--fg-subtle)' }}>외 {files.length - 5}개…</span>
          )}
        </div>
      )}
    </div>
  );
}

// run-level trace를 채팅과 동일한 runtime trace item 이벤트로 변환한다.
const RUN_TRACE_LABEL: Record<string, string> = {
  instruction_created: '지시 생성',
  context_resolved:    '컨텍스트 연결',
  model_started:       '모델 실행',
  reasoning_delta:     '추론',
  tool_call:           '도구 호출',
  tool_result:         '도구 결과',
  web_fetch:           '웹 요청',
  file_plan:           '편집 계획',
  file_edit:           '파일 수정',
  verification:        '검증',
  handoff:             '핸드오프',
  output_created:      '산출물 생성',
  error:               '오류',
};

type GitDiffFile = Array<{ path: string; additions?: number; deletions?: number; binary?: boolean; status?: string; patch?: string }>;

function runTraceToChatEvent(trace: RunTraceEventDto): ChatTraceEventDto {
  // git diff 상세(파일 목록 + patch)가 있으면 diff 카드로 표현
  if (trace.type === 'verification' && Array.isArray(trace.detail)) {
    return {
      type: 'git_diff',
      status: trace.status === 'failed' ? 'failed' : 'success',
      summary: trace.summary,
      files: trace.detail as GitDiffFile,
    };
  }
  return { type: 'step', label: RUN_TRACE_LABEL[trace.type] ?? trace.type, content: trace.summary };
}

function RunLiveTimeline({ run }: { run: SubAgentRunDto }) {
  const traceEvents = useChatRuntimeStore(s => s.runTraceEvents[run.id]);
  const recent = (traceEvents ?? []).slice(-6);
  const reasoning = run.reasoningStream?.trim();

  if (!reasoning && recent.length === 0) return null;

  return (
    <div className={styles.scopeMetric}>
      <strong>{run.label}</strong>
      {reasoning && (
        <div style={{
          marginTop: 4, padding: '6px 8px', borderRadius: 6,
          background: 'var(--bg-inset)', border: '1px solid var(--border)',
          fontSize: 11, lineHeight: 1.5, color: 'var(--fg-muted)',
          whiteSpace: 'pre-wrap', wordBreak: 'break-word',
          maxHeight: 160, overflowY: 'auto',
        }}>
          <span style={{ fontWeight: 700, color: 'var(--fg-subtle)' }}>추론 </span>
          {reasoning}
          {run.status === 'running' && <span className={styles.liveCursor}>▋</span>}
        </div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', marginTop: 4 }}>
        {recent.map((trace, i) => (
          <RuntimeTraceItem key={`${run.id}-rt-${i}`} event={runTraceToChatEvent(trace)} />
        ))}
      </div>
    </div>
  );
}

function RuntimeScopeTelemetry() {
  const subAgentRuns = useChatRuntimeStore(s => s.subAgentRuns);
  const orchestratorRuns = useChatRuntimeStore(s => s.orchestratorRuns);
  const approvalsById = useChatRuntimeStore(s => s.approvalRequests);
  const resolveApproval = useChatRuntimeStore(s => s.resolveApproval);
  const cancelRun = useChatRuntimeStore(s => s.cancelRun);

  const approvals = useMemo(() => Object.values(approvalsById), [approvalsById]);
  const activeRuns = useMemo(() => (
    Object.values(subAgentRuns)
      .filter(run => isActiveRuntimeStatus(run.status))
      .sort((a, b) => b.createdAt - a.createdAt)
  ), [subAgentRuns]);

  if (activeRuns.length === 0) {
    return (
      <LayoutPlaceholder
        slotId="agent-scope-telemetry"
        title="활성 sub-agent 없음"
        description="Orchestrator가 sub-agent 작업을 생성하면 이곳에 표시됩니다"
        icon="activity"
      />
    );
  }

  const pendingCount = approvals.filter(a => a.status === 'pending').length;

  return (
    <LayoutPlaceholder
      slotId="agent-scope-telemetry"
      title="Sub-agent Runtime"
      description={`${activeRuns.length}개 실행 중 · ${pendingCount}개 승인 대기`}
      icon="activity"
    >
      <div className={styles.scopeGrid}>
        {/* ── Agent rail ── */}
        <div className={styles.agentRail}>
          {activeRuns.map(run => {
            const approval = approvalForRun(approvals, run);
            return (
              <AgentRailCard
                key={run.id}
                run={run}
                approval={approval}
                isWorkspaceEdit={isWorkspaceEditRun(run, approval)}
              />
            );
          })}
        </div>

        {/* ── Instruction ── */}
        <div className={styles.scopeColumn}>
          <div className={styles.scopeHeader}>
            <strong>Instruction</strong>
            <span>Orchestrator가 sub-agent에게 전달한 작업 지시</span>
          </div>
          {activeRuns.map(run => (
            <div key={`${run.id}-instruction`} className={styles.scopeMetric}>
              <strong>{run.label}</strong>
              <span>{run.instruction.replace(/\s+/g, ' ').slice(0, 220)}</span>
            </div>
          ))}
        </div>

        {/* ── Context ── */}
        <div className={styles.scopeColumn}>
          <div className={styles.scopeHeader}>
            <strong>Context</strong>
            <span>대기 중에도 보존되는 실행 컨텍스트</span>
          </div>
          {activeRuns.map(run => (
            <div key={`${run.id}-context`} className={styles.scopeMetric}>
              <strong>{run.contextRefs.length} refs</strong>
              <span>{run.output?.summary ?? run.purpose}</span>
            </div>
          ))}
        </div>

        {/* ── Request ── */}
        <div className={styles.scopeColumn}>
          <div className={styles.scopeHeader}>
            <strong>Request</strong>
            <span>승인 또는 조정이 필요한 작업 요청</span>
          </div>
          {activeRuns.map(run => {
            const approval = approvalForRun(approvals, run);
            return (
              <RequestCell
                key={`${run.id}-request`}
                run={run}
                approval={approval}
                isWorkspaceEdit={isWorkspaceEditRun(run, approval)}
              />
            );
          })}
        </div>

        {/* ── Live (실시간 추론/작업) ── */}
        <div className={styles.scopeColumn}>
          <div className={styles.scopeHeader}>
            <strong>Live</strong>
            <span>위임받은 작업의 실시간 추론과 진행</span>
          </div>
          {activeRuns.map(run => (
            <RunLiveTimeline key={`${run.id}-live`} run={run} />
          ))}
        </div>

        {/* ── Control ── */}
        <div className={styles.scopeColumn}>
          <div className={styles.scopeHeader}>
            <strong>Control</strong>
            <span>중단하거나 승인 후 이어서 실행</span>
          </div>
          {activeRuns.map(run => {
            const approval = approvalForRun(approvals, run);
            const parent = orchestratorRuns[run.orchestratorRunId] as OrchestratorRunDto | undefined;
            return (
              <div key={`${run.id}-control`} className={styles.scopeMetric}>
                <strong>{parent?.userInstruction.slice(0, 80) ?? run.label}</strong>
                <span>{statusLabel(run.status)}</span>
                <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                  {approval && (
                    <>
                      <button type="button" onClick={() => resolveApproval?.(approval.id, false)} disabled={!resolveApproval}>
                        거부
                      </button>
                      <button type="button" onClick={() => resolveApproval?.(approval.id, true)} disabled={!resolveApproval}>
                        승인 후 계속
                      </button>
                    </>
                  )}
                  <button type="button" onClick={() => cancelRun?.(run.id)} disabled={!cancelRun}>
                    중단
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </LayoutPlaceholder>
  );
}

function RuntimeHarnessInspectionContent() {
  const activeSubAgentCount = useChatRuntimeStore(s => (
    Object.values(s.subAgentRuns).filter(run => isActiveRuntimeStatus(run.status)).length
  ));
  const pendingApprovalCount = useChatRuntimeStore(s => (
    Object.values(s.approvalRequests).filter(approval => approval.status === 'pending').length
  ));

  return (
    <div className={styles.graphStack}>
      <MissionHarnessInspectionSection
        slots={{
          'mission-graph': (
            <LayoutPlaceholder
              slotId="mission-graph"
              title="Runtime Graph"
              description={`${activeSubAgentCount}개 sub-agent · ${pendingApprovalCount}개 승인 대기`}
              variant="canvas"
              icon="branch"
            />
          ),
          'agent-detail': (
            <LayoutPlaceholder
              slotId="agent-detail"
              title="Paused Context Detail"
              description="승인 대기 중인 sub-agent는 instruction, plan, contextRefs를 보존합니다"
              variant="timeline"
              rows={8}
              icon="list"
            />
          ),
        }}
      />
    </div>
  );
}

export default function SubagentPage(_: PageProps) {
  const selectedMissionId = useWorkspaceMissionUiStore(s => s.selectedMissionId);
  useChatSession(selectedMissionId, '/chat');
  const activeSubAgentCount = useChatRuntimeStore(s => (
    Object.values(s.subAgentRuns).filter(run => isActiveRuntimeStatus(run.status)).length
  ));
  const pendingApprovalCount = useChatRuntimeStore(s => (
    Object.values(s.approvalRequests).filter(approval => approval.status === 'pending').length
  ));

  return (
    <div className={pageStyles.fullPage}>
      <PageHeader
        eyebrow="Agent Runtime"
        title="에이전트 모니터"
        description={`${activeSubAgentCount}개 활성 sub-agent · ${pendingApprovalCount}개 승인 대기`}
      />

      <div className={pageStyles.content}>
        <AgentScopeMonitorSection
          slots={{
            'agent-scope-telemetry': <RuntimeScopeTelemetry />,
            'mission-graph-section': <RuntimeHarnessInspectionContent />,
          }}
        />
      </div>
    </div>
  );
}
