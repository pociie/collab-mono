'use client';

import { useMemo, type ReactNode } from 'react';
import type { PageProps } from '@/pages/types';
import { Icon, PageHeader } from '@/features/display/ui/index';
import {
  AgentScopeMonitorSection,
  MissionHarnessInspectionSection,
} from '@/pages/subagent/sections';
import { useChatRuntimeStore } from '@/lib/chat-client/chat-runtime-store';
import {
  DiffPatchView,
  RuntimeTraceItem,
} from '@/pages/workspace/components/chat/RuntimeTraceItem';
import { useChatSession } from '@/lib/chat-client';
import { useWorkspaceMissionUiStore } from '@/stores/workspace-mission-ui-store';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { CoordinationQueue } from '@/pages/subagent/components/CoordinationQueue';
import type {
  ApprovalRequestDto,
  CoordinationRequestDto,
  CoordinationResolutionActionDto,
  SubAgentRunDto,
  OrchestratorRunDto,
} from '@/lib/chat-client/chat-session-contract';
import { isRuntimeActiveStatus, runTraceToChatEvent } from '@/lib/chat-client/runtime-activity';
import pageStyles from '@/pages/page-layout.module.css';
import styles from '@/pages/subagent/subagent.module.css';

function statusLabel(status: string): string {
  if (status === 'waiting_approval') return '승인 대기';
  if (status === 'running') return '작업 중';
  if (status === 'queued') return '대기열';
  if (status === 'completed') return '완료';
  if (status === 'failed') return '실패';
  if (status === 'cancelled') return '중단';
  return status;
}

function RuntimePanelShell({
  icon = 'activity',
  title,
  description,
  children,
}: {
  icon?: 'activity' | 'branch' | 'list';
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className={styles.runtimePanel}>
      <header className={styles.runtimePanelHeader}>
        <span className={styles.runtimePanelIcon}>
          <Icon name={icon} size={14} />
        </span>
        <div>
          <strong>{title}</strong>
          <span>{description}</span>
        </div>
      </header>
      <div className={styles.runtimePanelBody}>{children}</div>
    </section>
  );
}

function RuntimeEmptyState({ title, description }: { title: string; description: string }) {
  return (
    <RuntimePanelShell icon="activity" title={title} description={description}>
      <div className={styles.runtimeEmpty}>
        <Icon name="activity" size={24} />
        <strong>{title}</strong>
        <span>{description}</span>
      </div>
    </RuntimePanelShell>
  );
}

function approvalForRun(
  approvals: ApprovalRequestDto[],
  run: SubAgentRunDto,
): ApprovalRequestDto | undefined {
  return approvals.find(
    approval => approval.subAgentRunId === run.id && approval.status === 'pending',
  );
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
          <span
            style={{
              flexShrink: 0,
              padding: '1px 5px',
              borderRadius: 4,
              fontSize: 9,
              fontWeight: 800,
              background: 'color-mix(in srgb, var(--warn) 14%, var(--bg-elev-1))',
              color: 'var(--warn)',
            }}
          >
            워크스페이스
          </span>
        )}
      </div>
      <span>{statusLabel(run.status)}</span>
      <span>
        {run.providerId ?? 'model'}
        {run.model ? ` · ${run.model}` : ''}
      </span>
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
            const meta = FILE_ACTION_LABEL[file.action] ?? {
              label: file.action,
              color: 'var(--fg-muted)',
            };
            return (
              <div
                key={`${approval?.id}-${file.path}`}
                style={{ display: 'flex', flexDirection: 'column', gap: 3 }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span
                    style={{
                      flexShrink: 0,
                      padding: '0px 4px',
                      borderRadius: 3,
                      fontSize: 9,
                      fontWeight: 800,
                      background: `color-mix(in srgb, ${meta.color} 14%, var(--bg))`,
                      color: meta.color,
                    }}
                  >
                    {meta.label}
                  </span>
                  <span
                    style={{
                      flex: 1,
                      minWidth: 0,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      fontFamily: 'var(--font-mono, monospace)',
                      fontSize: 10,
                      color: 'var(--fg-muted)',
                    }}
                  >
                    {file.path}
                  </span>
                </div>
                {file.patch && <DiffPatchView patch={file.patch} />}
              </div>
            );
          })}
          {files.length > 5 && (
            <span style={{ fontSize: 9.5, color: 'var(--fg-subtle)' }}>
              외 {files.length - 5}개…
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function RunLiveTimeline({
  run,
  kind,
}: {
  run: SubAgentRunDto | OrchestratorRunDto;
  kind: 'Orchestrator' | 'Sub-agent';
}) {
  const traceEvents = useChatRuntimeStore(s => s.runTraceEvents[run.id]);
  const manifest = useChatRuntimeStore(s =>
    'manifestSnapshotId' in run && run.manifestSnapshotId
      ? s.manifestSnapshots[run.manifestSnapshotId]
      : undefined,
  );
  const recent = (traceEvents ?? []).filter(trace => trace.type !== 'reasoning_delta').slice(-8);
  const reasoning = run.reasoningStream?.trim();
  const toolSurfaces = useMemo(() => {
    if (!manifest) return [];
    return [
      ...manifest.mcps.map(mcp => ({
        kind: 'MCP',
        name: mcp.name,
        detail: mcp.description ?? mcp.command ?? mcp.transport,
      })),
      ...manifest.skills.map(skill => ({
        kind: 'Skill',
        name: skill.name,
        detail: skill.description ?? skill.source,
      })),
      ...manifest.initScripts.map(script => ({
        kind: 'Init',
        name: script,
        detail: 'startup script',
      })),
    ].slice(0, 8);
  }, [manifest]);

  if (!reasoning && recent.length === 0 && toolSurfaces.length === 0) return null;

  return (
    <div className={styles.liveCard}>
      <div className={styles.liveCardHeader}>
        <strong>{'label' in run ? run.label : kind}</strong>
        <span>
          {kind} · {statusLabel(run.status)}
        </span>
      </div>
      {reasoning && (
        <div className={styles.reasoningBox}>
          <span>추론 </span>
          {reasoning}
          {run.status === 'running' && <span className={styles.liveCursor}>▋</span>}
        </div>
      )}
      {toolSurfaces.length > 0 && (
        <div className={styles.toolSurfaceList}>
          {toolSurfaces.map(surface => (
            <span
              key={`${run.id}-${surface.kind}-${surface.name}`}
              className={styles.toolSurfacePill}
            >
              <strong>{surface.kind}</strong>
              {surface.name}
              {surface.detail && <em>{surface.detail}</em>}
            </span>
          ))}
        </div>
      )}
      <div className={styles.traceStack}>
        {recent.map((trace, i) => {
          const shouldOpen =
            trace.status === 'running' || trace.type === 'tool_call' || trace.type === 'file_edit';
          return (
            <RuntimeTraceItem
              key={`${run.id}-rt-${i}`}
              event={runTraceToChatEvent(trace)}
              defaultOpen={shouldOpen}
            />
          );
        })}
      </div>
    </div>
  );
}

function ApprovalDecisionList({ approval }: { approval: ApprovalRequestDto }) {
  const decisions = approval.detail?.decisions ?? [];
  if (decisions.length === 0) return null;
  return (
    <div className={styles.decisionList}>
      {decisions.slice(0, 8).map((decision, index) => (
        <span key={`${approval.id}-decision-${index}`} data-status={decision.status}>
          {decision.kind}:{decision.name}
        </span>
      ))}
      {decisions.length > 8 && <span>+{decisions.length - 8}</span>}
    </div>
  );
}

function PendingApprovalQueue({
  approvals,
  onResolveApproval,
}: {
  approvals: ApprovalRequestDto[];
  onResolveApproval?: (approvalId: string, approved: boolean) => void;
}) {
  const pending = approvals
    .filter(approval => approval.status === 'pending')
    .sort((a, b) => b.requestedAt - a.requestedAt);
  if (pending.length === 0) return null;

  return (
    <div className={styles.approvalQueue}>
      <div className={styles.scopeHeader}>
        <strong>승인 대기</strong>
        <span>파일 쓰기와 도구 권한을 여기서 수락하거나 거절합니다.</span>
      </div>
      {pending.map(approval => (
        <div key={approval.id} className={styles.approvalCard}>
          <div className={styles.approvalMain}>
            <span>{approval.action}</span>
            <strong>{approval.title}</strong>
            <p>{approval.summary}</p>
            <ApprovalDecisionList approval={approval} />
          </div>
          <div className={styles.approvalFiles}>
            {(approval.files ?? []).slice(0, 3).map(file => {
              const meta = FILE_ACTION_LABEL[file.action] ?? {
                label: file.action,
                color: 'var(--fg-muted)',
              };
              return (
                <div key={`${approval.id}-${file.path}`} className={styles.approvalFile}>
                  <span style={{ color: meta.color }}>{meta.label}</span>
                  <strong>{file.path}</strong>
                  {file.patch && <DiffPatchView patch={file.patch} />}
                </div>
              );
            })}
          </div>
          <div className={styles.approvalActions}>
            <button
              type="button"
              className={styles.rejectButton}
              onClick={() => onResolveApproval?.(approval.id, false)}
              disabled={!onResolveApproval}
            >
              거절
            </button>
            <button
              type="button"
              className={styles.acceptButton}
              onClick={() => onResolveApproval?.(approval.id, true)}
              disabled={!onResolveApproval}
            >
              수락 후 실행
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

function RuntimeScopeTelemetry() {
  const selectedMissionId = useWorkspaceMissionUiStore(s => s.selectedMissionId);
  const subAgentRuns = useChatRuntimeStore(s => s.subAgentRuns);
  const orchestratorRuns = useChatRuntimeStore(s => s.orchestratorRuns);
  const approvalsById = useChatRuntimeStore(s => s.approvalRequests);
  const coordinationsById = useChatRuntimeStore(s => s.coordinationRequests);
  const resolveApproval = useChatRuntimeStore(s => s.resolveApproval);
  const resolveCoordination = useChatRuntimeStore(s => s.resolveCoordination);
  const submitCoordinationResponse = useChatRuntimeStore(s => s.submitCoordinationResponse);
  const cancelRun = useChatRuntimeStore(s => s.cancelRun);

  const scopedOrchestratorRuns = useMemo(
    () =>
      Object.values(orchestratorRuns).filter(
        run => !selectedMissionId || !run.taskRef || run.taskRef.id === selectedMissionId,
      ),
    [orchestratorRuns, selectedMissionId],
  );
  const scopedOrchestratorById = useMemo(
    () =>
      scopedOrchestratorRuns.reduce<Record<string, OrchestratorRunDto>>((acc, run) => {
        acc[run.id] = run;
        return acc;
      }, {}),
    [scopedOrchestratorRuns],
  );
  const scopedSubAgentRuns = useMemo(
    () => Object.values(subAgentRuns).filter(run => scopedOrchestratorById[run.orchestratorRunId]),
    [subAgentRuns, scopedOrchestratorById],
  );
  const approvals = useMemo(
    () =>
      Object.values(approvalsById).filter(
        approval => !selectedMissionId || scopedOrchestratorById[approval.orchestratorRunId],
      ),
    [approvalsById, scopedOrchestratorById, selectedMissionId],
  );
  const coordinations = useMemo(
    () =>
      Object.values(coordinationsById).filter(
        (coordination): coordination is CoordinationRequestDto =>
          !selectedMissionId || Boolean(scopedOrchestratorById[coordination.orchestratorRunId]),
      ),
    [coordinationsById, scopedOrchestratorById, selectedMissionId],
  );
  const activeRuns = useMemo(
    () =>
      scopedSubAgentRuns
        .filter(run => isRuntimeActiveStatus(run.status))
        .sort((a, b) => b.createdAt - a.createdAt),
    [scopedSubAgentRuns],
  );
  const activeOrchestrators = useMemo(
    () =>
      scopedOrchestratorRuns
        .filter(run => isRuntimeActiveStatus(run.status))
        .sort((a, b) => b.createdAt - a.createdAt),
    [scopedOrchestratorRuns],
  );

  if (
    activeRuns.length === 0 &&
    activeOrchestrators.length === 0 &&
    approvals.length === 0 &&
    coordinations.length === 0
  ) {
    return (
      <RuntimeEmptyState
        title="활성 sub-agent 없음"
        description="Orchestrator가 sub-agent 작업을 생성하면 이곳에 표시됩니다"
      />
    );
  }

  const pendingCount = approvals.filter(a => a.status === 'pending').length;
  const coordinationCount = coordinations.filter(
    coordination => coordination.status === 'open',
  ).length;
  const handleResolveCoordination = resolveCoordination
    ? (coordinationId: string, approved: boolean, action: CoordinationResolutionActionDto) => {
        resolveCoordination(coordinationId, approved, action);
      }
    : undefined;

  return (
    <RuntimePanelShell
      icon="activity"
      title="Sub-agent Runtime"
      description={`${activeRuns.length}개 실행 중 · ${coordinationCount}개 조정 대기 · ${pendingCount}개 승인 대기`}
    >
      <div className={styles.runtimeShell}>
        <CoordinationQueue
          coordinations={coordinations}
          onResolve={handleResolveCoordination}
          onSubmitResponse={submitCoordinationResponse}
        />
        <PendingApprovalQueue approvals={approvals} onResolveApproval={resolveApproval} />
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
              <span>Orchestrator와 sub-agent의 실시간 추론과 도구 실행</span>
            </div>
            {activeOrchestrators.map(run => (
              <RunLiveTimeline key={`${run.id}-live`} run={run} kind="Orchestrator" />
            ))}
            {activeRuns.map(run => (
              <RunLiveTimeline key={`${run.id}-live`} run={run} kind="Sub-agent" />
            ))}
          </div>

          {/* ── Control ── */}
          <div className={styles.scopeColumn}>
            <div className={styles.scopeHeader}>
              <strong>Control</strong>
              <span>중단하거나 승인 후 이어서 실행</span>
            </div>
            {activeRuns.map(run => {
              const parent = scopedOrchestratorById[run.orchestratorRunId] as
                | OrchestratorRunDto
                | undefined;
              return (
                <div key={`${run.id}-control`} className={styles.scopeMetric}>
                  <strong>{parent?.userInstruction.slice(0, 80) ?? run.label}</strong>
                  <span>{statusLabel(run.status)}</span>
                  <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                    <button type="button" onClick={() => cancelRun?.(run.id)} disabled={!cancelRun}>
                      중단
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </RuntimePanelShell>
  );
}

function RuntimeMetric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className={styles.runtimeMetric}>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function contextRefLabel(ref: SubAgentRunDto['contextRefs'][number]): string {
  if (typeof ref === 'string') return ref;
  if ('label' in ref && ref.label) return ref.label;
  if ('id' in ref && ref.id) return ref.id;
  return 'kind' in ref ? ref.kind : 'context';
}

function RuntimeGraphPanel() {
  const selectedMissionId = useWorkspaceMissionUiStore(s => s.selectedMissionId);
  const missionsById = useProjectWorkspaceStore(s => s.missionsById);
  const subAgentRuns = useChatRuntimeStore(s => s.subAgentRuns);
  const orchestratorRuns = useChatRuntimeStore(s => s.orchestratorRuns);
  const approvalsById = useChatRuntimeStore(s => s.approvalRequests);
  const coordinationsById = useChatRuntimeStore(s => s.coordinationRequests);

  const selectedMission = selectedMissionId ? missionsById[selectedMissionId] : undefined;
  const scopedOrchestrators = useMemo(
    () =>
      Object.values(orchestratorRuns)
        .filter(run => !selectedMissionId || !run.taskRef || run.taskRef.id === selectedMissionId)
        .sort((a, b) => b.createdAt - a.createdAt),
    [orchestratorRuns, selectedMissionId],
  );
  const scopedOrchestratorIds = useMemo(
    () => new Set(scopedOrchestrators.map(run => run.id)),
    [scopedOrchestrators],
  );
  const scopedSubAgents = useMemo(
    () =>
      Object.values(subAgentRuns)
        .filter(run => scopedOrchestratorIds.has(run.orchestratorRunId))
        .sort((a, b) => b.createdAt - a.createdAt),
    [scopedOrchestratorIds, subAgentRuns],
  );
  const pendingApprovals = Object.values(approvalsById).filter(
    approval => approval.status === 'pending',
  );
  const openCoordinations = Object.values(coordinationsById).filter(
    coordination => coordination.status === 'open',
  );

  return (
    <RuntimePanelShell
      icon="branch"
      title="Runtime Graph"
      description={
        selectedMission
          ? `${selectedMission.title} 기준 실행 관계`
          : '활성 runtime channel의 orchestrator와 sub-agent 관계'
      }
    >
      <div className={styles.runtimeGraph}>
        <div className={styles.runtimeMetricGrid}>
          <RuntimeMetric label="orchestrators" value={scopedOrchestrators.length} />
          <RuntimeMetric label="sub-agents" value={scopedSubAgents.length} />
          <RuntimeMetric label="approvals" value={pendingApprovals.length} />
          <RuntimeMetric label="coordination" value={openCoordinations.length} />
        </div>

        {scopedOrchestrators.length === 0 && scopedSubAgents.length === 0 ? (
          <div className={styles.runtimeEmptyCompact}>
            실행 그래프가 아직 없습니다. 채팅에서 하네스 작업을 시작하면 run 관계가 표시됩니다.
          </div>
        ) : (
          <div className={styles.runtimeFlowList}>
            {scopedOrchestrators.slice(0, 8).map(orchestrator => {
              const children = scopedSubAgents.filter(
                run => run.orchestratorRunId === orchestrator.id,
              );
              return (
                <div className={styles.runtimeFlowCard} key={orchestrator.id}>
                  <div className={styles.runtimeFlowRoot}>
                    <span>Orchestrator</span>
                    <strong>{orchestrator.userInstruction.slice(0, 120)}</strong>
                    <em>{statusLabel(orchestrator.status)}</em>
                  </div>
                  <div className={styles.runtimeFlowChildren}>
                    {children.length === 0 ? (
                      <span className={styles.runtimeFlowEmpty}>sub-agent 없음</span>
                    ) : (
                      children.slice(0, 6).map(run => (
                        <div className={styles.runtimeFlowChild} key={run.id}>
                          <strong>{run.label}</strong>
                          <span>{statusLabel(run.status)}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </RuntimePanelShell>
  );
}

function AgentDetailPanel() {
  const subAgentRuns = useChatRuntimeStore(s => s.subAgentRuns);
  const orchestratorRuns = useChatRuntimeStore(s => s.orchestratorRuns);
  const approvalsById = useChatRuntimeStore(s => s.approvalRequests);
  const activeRuns = Object.values(subAgentRuns)
    .filter(run => isRuntimeActiveStatus(run.status))
    .sort((a, b) => b.createdAt - a.createdAt);
  const pendingApprovals = Object.values(approvalsById)
    .filter(approval => approval.status === 'pending')
    .sort((a, b) => b.requestedAt - a.requestedAt);
  const selectedApproval = pendingApprovals[0];
  const selectedRun =
    (selectedApproval
      ? activeRuns.find(run => run.id === selectedApproval.subAgentRunId)
      : undefined) ?? activeRuns[0];
  const parent = selectedRun ? orchestratorRuns[selectedRun.orchestratorRunId] : undefined;

  return (
    <RuntimePanelShell
      icon="list"
      title="Paused Context Detail"
      description="승인 대기 또는 활성 sub-agent의 instruction, context, file evidence"
    >
      {!selectedRun && !selectedApproval ? (
        <div className={styles.runtimeEmptyCompact}>
          승인 대기 또는 활성 sub-agent가 없습니다. 작업이 생성되면 보존된 context를 표시합니다.
        </div>
      ) : (
        <div className={styles.agentDetailStack}>
          {selectedRun ? (
            <section className={styles.agentDetailCard}>
              <span>Selected run</span>
              <strong>{selectedRun.label}</strong>
              <p>{selectedRun.instruction.replace(/\s+/g, ' ').slice(0, 360)}</p>
              <div className={styles.agentDetailMeta}>
                <span>{statusLabel(selectedRun.status)}</span>
                <span>{selectedRun.providerId ?? 'provider 없음'}</span>
                <span>{selectedRun.model ?? 'model 없음'}</span>
              </div>
            </section>
          ) : null}

          {parent ? (
            <section className={styles.agentDetailCard}>
              <span>Parent instruction</span>
              <strong>{statusLabel(parent.status)}</strong>
              <p>{parent.userInstruction}</p>
            </section>
          ) : null}

          {selectedApproval ? (
            <section className={styles.agentDetailCard}>
              <span>Pending approval</span>
              <strong>{selectedApproval.title}</strong>
              <p>{selectedApproval.summary}</p>
              <div className={styles.agentFileList}>
                {(selectedApproval.files ?? []).slice(0, 6).map(file => (
                  <div className={styles.agentFileRow} key={`${selectedApproval.id}-${file.path}`}>
                    <span>{file.action}</span>
                    <strong>{file.path}</strong>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {selectedRun && selectedRun.contextRefs.length > 0 ? (
            <section className={styles.agentDetailCard}>
              <span>Context refs</span>
              <div className={styles.contextRefList}>
                {selectedRun.contextRefs.slice(0, 8).map(ref => (
                  <strong key={`${selectedRun.id}-${contextRefLabel(ref)}`}>
                    {contextRefLabel(ref)}
                  </strong>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      )}
    </RuntimePanelShell>
  );
}

function RuntimeHarnessInspectionContent() {
  return (
    <div className={styles.graphStack}>
      <MissionHarnessInspectionSection
        slots={{
          'mission-graph': <RuntimeGraphPanel />,
          'agent-detail': <AgentDetailPanel />,
        }}
      />
    </div>
  );
}

export default function SubagentPage(_: PageProps) {
  const selectedMissionId = useWorkspaceMissionUiStore(s => s.selectedMissionId);
  const activeTeamId = useProjectWorkspaceStore(s => s.activeTeamId);
  const activeProjectId = useProjectWorkspaceStore(s => s.activeProjectId);
  const currentUserId = useProjectWorkspaceStore(s => s.currentUserId);
  const runtimeChannelId =
    selectedMissionId ??
    (activeTeamId && activeProjectId ? `runtime:${activeTeamId}:${activeProjectId}` : undefined) ??
    (currentUserId ? `runtime:${currentUserId}` : undefined);
  useChatSession(runtimeChannelId, '/chat');
  const activeSubAgentCount = useChatRuntimeStore(
    s => Object.values(s.subAgentRuns).filter(run => isRuntimeActiveStatus(run.status)).length,
  );
  const pendingApprovalCount = useChatRuntimeStore(
    s => Object.values(s.approvalRequests).filter(approval => approval.status === 'pending').length,
  );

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
