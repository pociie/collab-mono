import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useChatSession } from '@/lib/chat-client';
import { useWorkspaceSessionStore } from '@/pages/workspace/workspace-session';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { useWorkspaceMissionUiStore } from '@/stores/workspace-mission-ui-store';
import { useWorkflowStore } from '@/stores/useWorkflowStore';
import { classifyIntent } from '@/application/workflows/intent-classifier';
import { buildSettledChatPromptHistory } from '@/application/workflows/chat-prompt-history';
import {
  createMissionChatExecutionContext,
  createMissionChatReferenceContext,
} from '@/application/workflows/mission-chat-execution-context';
import {
  createMissionOrchestrationPlan,
  projectMissionOrchestrationRuntime,
} from '@/application/workflows/mission-orchestration-plan';
import { workspaceRuntimeSummary } from '@/application/selectors/workspace-runtime-view-model';
import { WorkflowDiffBubble } from './WorkflowDiffBubble';
import { RuntimeTraceItem } from './RuntimeTraceItem';
import { ReasoningTimelineItem } from './ReasoningTimelineItem';
import { MissionContextLoadingPanel, MissionContextPanel } from './MissionContextPanel';
import { AiModelSelector } from './AiModelSelector';
import { ChatGatewayRscPanel } from './ChatGatewayRscPanel.client';
import type { AiModelSelection } from './AiModelSelector';
import type { WorkflowModification } from '@/application/workflows/workflow-modification';
import { CoordinationQueue } from '@/pages/subagent/components/CoordinationQueue';
import { defaultModelProviders } from '@collab/app-admin';
import type { ModelAuthEntry } from '@collab/app-admin';
import type {
  StepContextDto,
  ChatHistoryMessageDto,
  ChatAttachmentDto,
  ChatContextRefDto,
  ChatRequestRefDto,
  ChatTaskRefDto,
  ChatTraceEventDto,
  OrchestratorRunDto,
  SubAgentRunDto,
  ApprovalRequestDto,
  CoordinationRequestDto,
  RunTraceEventDto,
} from '@/lib/chat-client/chat-session-contract';
import {
  isUserVisibleChatTrace,
  isUserVisibleRuntimeTrace,
  runTraceLabel,
  runtimeSectionsForRequest,
  type RuntimeActivitySection,
} from '@/lib/chat-client/runtime-activity';
import {
  useTeamAgentSettings,
  usePersonalAgentSettings,
} from '@/application/queries/use-agent-settings';
import { LocalFileFinderModal } from './LocalFileFinderModal';
import { MentionFileFinder } from './MentionFileFinder';
import { useMentionSearch } from './use-mention-search';
import type { ChatContextMention, MentionItem } from './use-mention-search';
import { connectWorkspaceRoot, resolveAbsolutePath, useLocalFsStore } from './local-fs-store';
import styles from '@/pages/workspace/workspace.module.css';

const STATUS_LABEL: Record<string, string> = {
  idle: '연결 안 됨',
  connecting: '연결 중…',
  connected: '연결됨',
  processor_unconfigured: 'Processor 미구성',
  error: '오류',
  closed: '연결 끊김',
};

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

type WorkedRuntimeSection = RuntimeActivitySection;

const AGENT_META: Record<string, { color: string; mark: string }> = {
  spec: { color: '#6366f1', mark: 'SP' },
  design: { color: '#B5489E', mark: 'DS' },
  code: { color: '#10b981', mark: 'CD' },
  review: { color: '#f59e0b', mark: 'RV' },
  qa: { color: '#3BB371', mark: 'QA' },
};

const OLLAMA_LIBRARY_MODELS = ['gemma4:31b-cloud'] as const;

const EMPTY_MODEL_AUTH: ModelAuthEntry[] = [];

function missionStatusToTaskStatus(status: string | undefined): ChatTaskRefDto['status'] {
  if (status === 'pending') return 'queued';
  if (status === 'deployed') return 'completed';
  if (status === 'active') return 'running';
  return 'running';
}

interface ChatMsg {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  agentId?: string;
  requestRef?: ChatRequestRefDto;
  taskRef?: ChatTaskRefDto;
  pending?: boolean;
  streamState?: 'running' | 'completed' | 'failed';
  reasoningSummary?: string;
  traceEvents?: readonly ChatTraceEventDto[];
  startedAt?: number;
  completedAt?: number;
  timestamp?: string | number | Date;
}

function timeOf(msg: ChatMsg): number {
  if (typeof msg.timestamp === 'number') return msg.timestamp;
  if (msg.timestamp instanceof Date) return msg.timestamp.getTime();
  if (typeof msg.timestamp === 'string') {
    const parsed = Date.parse(msg.timestamp);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

function formatChatTime(timestamp: ChatMsg['timestamp']): string {
  const time = timeOf({ id: '', role: 'system', content: '', timestamp });
  if (!time) return '';
  return new Date(time).toLocaleTimeString('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDuration(startedAt?: number, completedAt?: number): string {
  if (!startedAt) return '작업 중';
  const end = completedAt ?? Date.now();
  const seconds = Math.max(0, Math.floor((end - startedAt) / 1000));
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  if (minutes <= 0) return `${rest}초 동안 작업`;
  return `${minutes}분 ${rest}초 동안 작업`;
}

// @로 명시한 디렉터리(절대 경로)와 그 상대 경로로부터 워크스페이스 루트를 역추론한다.
// resolveAbsolutePath가 `${root}/${relPath}` 형태로 만들기 때문에 relPath 접미사를
// 떼어내면 루트가 된다. 예: `/a/b/Collab/docs` + `docs` → `/a/b/Collab`.
function deriveWorkspaceRoot(absolutePath: string, relPath: string): string | undefined {
  const normalizedRel = relPath.replace(/^\/+|\/+$/g, '');
  const normalizedAbs = absolutePath.replace(/\/+$/g, '');
  if (!normalizedRel) return normalizedAbs || undefined;
  const suffix = `/${normalizedRel}`;
  if (normalizedAbs.endsWith(suffix)) {
    const root = normalizedAbs.slice(0, normalizedAbs.length - suffix.length);
    return root || undefined;
  }
  return undefined;
}

function createRequestRef(content: string): ChatRequestRefDto {
  const compact = content.replace(/\s+/g, ' ').trim();
  return {
    id: `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    label: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
    excerpt: compact.length > 48 ? `${compact.slice(0, 48)}…` : compact,
  };
}

function isAssistantError(content: string): boolean {
  return /요청 처리 시간이 초과|요청 처리 중 문제가/.test(content);
}

// 파일 작성/수정 의도로 보이는 입력인지 추정한다. 백엔드 isWorkspaceEditRequest와
// 동일한 휴리스틱으로, 워크스페이스 경로가 없을 때 안내를 띄우기 위한 용도다.
function looksLikeWorkspaceEdit(text: string): boolean {
  return /(?:파일|코드|문서|예제|README|readme|소프트웨어|프로젝트|워크스페이스).*(?:작성|생성|만들|구현|개발|추가|저장)|(?:작성|생성|만들|구현|개발|추가|저장).*(?:파일|코드|문서|예제|README|readme|소프트웨어|프로젝트|워크스페이스)/i.test(
    text,
  );
}

function compactText(text: string, max = 72): string {
  const compact = text
    .replace(/Thinking\.\.\.[\s\S]*?\.\.\.done thinking\./gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  return compact.length > max ? `${compact.slice(0, max)}…` : compact;
}

function ChatRefTag({ msg, tone = 'result' }: { msg: ChatMsg; tone?: 'request' | 'result' }) {
  if (!msg.requestRef && !msg.taskRef) return null;
  const label = tone === 'request' ? msg.requestRef?.label : (msg.taskRef?.label ?? '응답 대상');
  // UserBubble(tone='request')에서 excerpt는 msg.content와 동일하므로 표시하지 않음
  const excerpt = tone === 'request' ? undefined : msg.requestRef?.excerpt;
  const status = msg.taskRef?.status;
  return (
    <div className={`${styles.chatRefTag} ${tone === 'request' ? styles.chatRefTagRequest : ''}`}>
      <span className={styles.chatRefTagId}>{tone === 'request' ? '요청' : '응답 대상'}</span>
      {label && <span className={styles.chatRefTagLabel}>{label}</span>}
      {status && <span className={styles.chatRefTagStatus}>{status}</span>}
      {excerpt && <span className={styles.chatRefTagExcerpt}>{excerpt}</span>}
    </div>
  );
}

function RequestRefTag({
  requestRef,
  requestContent,
}: {
  requestRef: ChatRequestRefDto;
  requestContent?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className={styles.chatRequestRefWrap}>
      <button type="button" className={styles.chatRefTagBtn} onClick={() => setOpen(o => !o)}>
        <span className={styles.chatRefTagId}>요청</span>
        <span className={styles.chatRefTagLabel}>{requestRef.label}</span>
        <span className={styles.chatRefTagExcerpt}>{requestRef.excerpt}</span>
        <span className={styles.chatRefTagChevron}>{open ? '⌃' : '⌄'}</span>
      </button>
      {open && (
        <div className={styles.chatRequestPreview}>
          <p>{requestContent ?? requestRef.excerpt}</p>
        </div>
      )}
    </div>
  );
}

function SystemPill({ msg }: { msg: ChatMsg }) {
  const time = formatChatTime(msg.timestamp);
  return (
    <div className={styles.chatSystemPill}>
      <ChatRefTag msg={msg} />
      <span>{msg.content}</span>
      {time && <time className={styles.chatMessageTime}>{time}</time>}
    </div>
  );
}

function RunStatusStrip({
  orchestratorRuns,
  subAgentRuns,
  runTraceEvents,
  approvalRequests,
  coordinationRequests,
  onCancelRun,
  onHalt,
}: {
  orchestratorRuns: Record<string, OrchestratorRunDto>;
  subAgentRuns: Record<string, SubAgentRunDto>;
  runTraceEvents: Record<string, RunTraceEventDto[]>;
  approvalRequests: Record<string, ApprovalRequestDto>;
  coordinationRequests: Record<string, CoordinationRequestDto>;
  onCancelRun(runId: string): void;
  onHalt?(): void;
}) {
  const [open, setOpen] = useState(false);
  const {
    activeOrchestrators,
    activeSubAgents,
    pendingApprovals,
    pendingCoordinations,
    visibleCount,
  } = workspaceRuntimeSummary({
    orchestratorRuns,
    subAgentRuns,
    approvalRequests,
    coordinationRequests,
  });

  if (visibleCount === 0) {
    return null;
  }

  return (
    <div className={styles.runToggleWrap}>
      <button
        type="button"
        className={styles.runToggleHeader}
        onClick={() => setOpen(value => !value)}
        aria-expanded={open}
      >
        <span className={styles.runToggleGlyph}>⎇</span>
        <span className={styles.runToggleTitle}>실행 중인 작업</span>
        <span className={styles.runToggleCount}>{visibleCount}</span>
        {pendingApprovals.length > 0 && (
          <span className={styles.runToggleBadge}>확인 대기 {pendingApprovals.length}</span>
        )}
        {pendingCoordinations.length > 0 && (
          <span className={styles.runToggleBadge}>조정 대기 {pendingCoordinations.length}</span>
        )}
        <span className={styles.runToggleChevron}>{open ? '⌃' : '⌄'}</span>
        {onHalt && (
          <button
            type="button"
            className={styles.haltButton}
            style={{ marginLeft: 4 }}
            onClick={e => {
              e.stopPropagation();
              onHalt();
            }}
          >
            중단
          </button>
        )}
      </button>

      {open && (
        <div className={styles.runToggleBody}>
          {pendingApprovals.map(approval => (
            <div key={approval.id} className={styles.runTaskCard} data-tone="approval">
              <div className={styles.runTaskMain}>
                <span className={styles.runTaskKicker}>권한 확인</span>
                <strong>{approval.title}</strong>
                <span>{approval.summary}</span>
                {approvalDecisionSummary(approval) && (
                  <span>{approvalDecisionSummary(approval)}</span>
                )}
              </div>
              <span className={styles.runTaskMeta}>{approval.files?.length ?? 0} files</span>
            </div>
          ))}

          {pendingCoordinations.map(coordination => (
            <div key={coordination.id} className={styles.runTaskCard} data-tone="coordination">
              <div className={styles.runTaskMain}>
                <span className={styles.runTaskKicker}>Coordination</span>
                <strong>{coordination.title}</strong>
                <span>{coordination.summary}</span>
                <span>
                  {coordination.recommendedAction}
                  {coordination.proposals.length
                    ? ` · ${coordination.proposals.length} proposals`
                    : ''}
                  {coordination.responses.length
                    ? ` · ${coordination.responses.length} responses`
                    : ''}
                </span>
              </div>
              <span className={styles.runTaskMeta}>{coordination.kind}</span>
            </div>
          ))}

          {activeOrchestrators.map(run => {
            const relatedSubAgents = run.subAgentRunIds
              .map(id => subAgentRuns[id])
              .filter((sub): sub is SubAgentRunDto => Boolean(sub));
            const traces = (runTraceEvents[run.id] ?? [])
              .filter(isUserVisibleRuntimeTrace)
              .slice(-3);
            return (
              <div key={run.id} className={styles.runTaskCard}>
                <div className={styles.runTaskMain}>
                  <span className={styles.runTaskKicker}>Orchestrator</span>
                  <strong>{run.userInstruction}</strong>
                  {relatedSubAgents.length > 0 && (
                    <span>
                      {relatedSubAgents.map(sub => `${sub.label} · ${sub.status}`).join(' / ')}
                    </span>
                  )}
                  {traces.map((trace, index) => (
                    <span key={`${run.id}-trace-${index}`} className={styles.runTaskTrace}>
                      {runTraceLabel(trace)}
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  className={styles.activePlanTagAction}
                  onClick={() => onCancelRun(run.id)}
                >
                  중단
                </button>
              </div>
            );
          })}

          {activeSubAgents
            .filter(
              run =>
                !activeOrchestrators.some(orchestrator =>
                  orchestrator.subAgentRunIds.includes(run.id),
                ),
            )
            .map(run => (
              <div key={run.id} className={styles.runTaskCard}>
                <div className={styles.runTaskMain}>
                  <span className={styles.runTaskKicker}>Sub-agent</span>
                  <strong>{run.label}</strong>
                  <span>{run.purpose}</span>
                  {(runTraceEvents[run.id] ?? [])
                    .filter(isUserVisibleRuntimeTrace)
                    .slice(-3)
                    .map((trace, index) => (
                      <span key={`${run.id}-trace-${index}`} className={styles.runTaskTrace}>
                        {runTraceLabel(trace)}
                      </span>
                    ))}
                </div>
                <button
                  type="button"
                  className={styles.activePlanTagAction}
                  onClick={() => onCancelRun(run.id)}
                >
                  중단
                </button>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}

function ApprovalQueue({
  approvalRequests,
  onResolveApproval,
}: {
  approvalRequests: Record<string, ApprovalRequestDto>;
  onResolveApproval(approvalId: string, approved: boolean): void;
}) {
  const pendingApprovals = Object.values(approvalRequests)
    .filter(approval => approval.status === 'pending')
    .sort((a, b) => b.requestedAt - a.requestedAt);
  if (pendingApprovals.length === 0) return null;

  return (
    <div className={styles.approvalQueue}>
      {pendingApprovals.slice(0, 3).map(approval => (
        <div key={approval.id} className={styles.approvalCard}>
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
              onClick={() => onResolveApproval(approval.id, false)}
            >
              거부
            </button>
            <button
              type="button"
              className={styles.approvalApproveBtn}
              onClick={() => onResolveApproval(approval.id, true)}
            >
              승인
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

function UserBubble({ msg }: { msg: ChatMsg }) {
  const time = formatChatTime(msg.timestamp);
  return (
    <div className={`${styles.chatMsgRow} ${styles.chatMsgRowUser}`}>
      <div className={`${styles.chatBubble} ${styles.chatBubbleUser}`}>
        <ChatRefTag msg={msg} tone="request" />
        <p>{msg.content}</p>
        {msg.pending && (
          <span className={styles.chatPendingInline}>
            <span className={styles.chatPendingDot} />
            응답 대기 중
          </span>
        )}
        {time && <time className={styles.chatMessageTime}>{time}</time>}
      </div>
    </div>
  );
}

function AssistantBubble({
  msg,
  requestContent,
  autoOpenTrace,
  runtimeSections,
}: {
  msg: ChatMsg;
  requestContent?: string;
  autoOpenTrace: boolean;
  runtimeSections: WorkedRuntimeSection[];
}) {
  const meta = msg.agentId ? AGENT_META[msg.agentId] : null;
  const color = meta?.color ?? 'var(--primary)';
  const mark = meta?.mark ?? 'AI';
  const time = formatChatTime(msg.timestamp);
  const hasError = isAssistantError(msg.content);
  const [traceOpen, setTraceOpen] = useState(false);
  const visibleMessageTraceEvents = (msg.traceEvents ?? []).filter(isUserVisibleChatTrace);
  const modelReasoningSummary =
    msg.reasoningSummary ??
    runtimeSections.find(section => section.kind === 'sub_agent' && section.reasoning)?.reasoning;
  const visibleRuntimeSections = runtimeSections.filter(
    section => section.executionSteps.length > 0 || section.events.length > 0,
  );
  const executionSteps = visibleRuntimeSections
    .flatMap(section => section.executionSteps)
    .sort((left, right) => left.timestamp - right.timestamp);
  const hasRuntimeTrace = visibleRuntimeSections.length > 0;
  const hasTrace = Boolean(
    modelReasoningSummary ||
    visibleMessageTraceEvents.length ||
    hasRuntimeTrace ||
    msg.streamState === 'running',
  );
  const duration = formatDuration(msg.startedAt, msg.completedAt);
  const hasTraceEvents = visibleMessageTraceEvents.length > 0;
  const isReasoning =
    msg.streamState === 'running' && Boolean(modelReasoningSummary) && !hasTraceEvents;
  const isReasoningPanelActive =
    msg.streamState === 'running' && Boolean(modelReasoningSummary || executionSteps.length > 0);
  const tracePanelRef = useRef<HTMLDivElement>(null);
  const traceUserToggledRef = useRef(false);
  const runtimeActivityVersion = visibleRuntimeSections
    .map(
      section =>
        `${section.id}:${section.executionSteps.length}:${section.reasoning?.length ?? 0}:${section.events.length}`,
    )
    .join('|');

  // 스트리밍 중인 최신 응답 하나만 자동 오픈한다. 병렬 응답이 서로
  // 높이를 바꾸며 사용자가 보고 있는 메시지를 밀어내지 않도록 한다.
  useEffect(() => {
    if (
      autoOpenTrace &&
      msg.streamState === 'running' &&
      hasTrace &&
      !traceUserToggledRef.current
    ) {
      setTraceOpen(true);
    }
  }, [autoOpenTrace, msg.streamState, hasTrace]);

  // 추론 내용이 업데이트될 때 패널을 자동 스크롤
  useEffect(() => {
    if (msg.streamState === 'running' && traceOpen && tracePanelRef.current) {
      tracePanelRef.current.scrollTop = tracePanelRef.current.scrollHeight;
    }
  }, [
    modelReasoningSummary,
    msg.traceEvents?.length,
    msg.streamState,
    runtimeActivityVersion,
    traceOpen,
  ]);

  return (
    <div className={styles.chatMsgRow}>
      <div
        className={styles.chatAvatarSmall}
        style={{ background: color + '22', color, border: `1.5px solid ${color}` }}
      >
        {mark}
      </div>
      <div
        className={`${styles.chatBubble} ${styles.chatBubbleAssistant} ${hasError ? styles.chatBubbleAssistantError : ''}`}
      >
        {msg.requestRef ? (
          <RequestRefTag requestRef={msg.requestRef} requestContent={requestContent} />
        ) : (
          <ChatRefTag msg={msg} />
        )}
        {msg.agentId && (
          <span className={styles.chatAgentTag} style={{ color }}>
            {msg.agentId.charAt(0).toUpperCase() + msg.agentId.slice(1)} Agent
          </span>
        )}
        {hasTrace && (
          <div className={styles.chatTraceWrap}>
            <button
              type="button"
              className={styles.chatTraceToggle}
              aria-expanded={traceOpen}
              onClick={() => {
                traceUserToggledRef.current = true;
                setTraceOpen(open => !open);
              }}
            >
              <span className={styles.chatTraceToggleIcon} aria-hidden="true">
                ✦
              </span>
              <span>{duration}</span>
              {msg.streamState === 'running' && (
                <span
                  className={`${styles.chatTraceLive} ${isReasoning ? styles.chatTraceLiveReasoning : ''}`}
                >
                  {isReasoning ? '추론 중' : '실행 중'}
                </span>
              )}
              <span className={styles.chatTraceChevron}>{traceOpen ? '⌃' : '⌄'}</span>
            </button>
            {traceOpen && (
              <div ref={tracePanelRef} className={styles.chatTracePanel}>
                {(modelReasoningSummary || executionSteps.length > 0) && (
                  <ReasoningTimelineItem
                    text={modelReasoningSummary ?? ''}
                    active={isReasoningPanelActive}
                    label="모델 추론"
                    executionSteps={executionSteps}
                  />
                )}
                {visibleMessageTraceEvents.map((event, index) => (
                  <RuntimeTraceItem key={`${msg.id}-trace-${index}`} event={event} />
                ))}
                {visibleRuntimeSections.map(section => (
                  <div key={section.id} className={styles.chatTraceRuntimeSection}>
                    {section.events.map((event, index) => (
                      <RuntimeTraceItem key={`${section.id}-event-${index}`} event={event} />
                    ))}
                  </div>
                ))}
                {msg.streamState === 'running' && (
                  <div className={styles.chatTraceItem}>
                    <span className={styles.chatTracePulse} />
                    <span>응답 생성 중…</span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
        <p>{msg.content || (msg.streamState === 'running' ? '응답을 작성하는 중…' : '')}</p>
        {time && <time className={styles.chatMessageTime}>{time}</time>}
      </div>
    </div>
  );
}

function renderMsg(
  msg: ChatMsg,
  allMessages: ChatMsg[],
  runtimeSectionsByRequest: Record<string, WorkedRuntimeSection[]>,
  latestRunningAssistantId?: string,
) {
  if (msg.role === 'system') return <SystemPill key={msg.id} msg={msg} />;
  if (msg.role === 'user') return <UserBubble key={msg.id} msg={msg} />;
  const userMsg = msg.requestRef
    ? allMessages.find(m => m.role === 'user' && m.requestRef?.id === msg.requestRef!.id)
    : undefined;
  return (
    <AssistantBubble
      key={msg.id}
      msg={msg}
      requestContent={userMsg?.content}
      runtimeSections={msg.requestRef ? (runtimeSectionsByRequest[msg.requestRef.id] ?? []) : []}
      autoOpenTrace={msg.id === latestRunningAssistantId}
    />
  );
}

export function OrchestratorChat() {
  const selectedMissionId = useWorkspaceMissionUiStore(s => s.selectedMissionId);
  const activeTeamId = useProjectWorkspaceStore(s => s.activeTeamId);
  const currentUserId = useProjectWorkspaceStore(s => s.currentUserId);
  const selectedMission = useProjectWorkspaceStore(s =>
    selectedMissionId ? s.missionsById[selectedMissionId] : undefined,
  );
  const chatDraft = useWorkspaceSessionStore(s => s.chatDraft);
  const setChatDraft = useWorkspaceSessionStore(s => s.setChatDraft);

  const { data: teamAgentSettings } = useTeamAgentSettings(activeTeamId || undefined);
  const { data: personalAgentSettings } = usePersonalAgentSettings(currentUserId || undefined);
  const modelAuth = personalAgentSettings?.modelAuth ?? EMPTY_MODEL_AUTH;
  const modelProviders = useMemo(() => {
    const configured = teamAgentSettings?.modelProviders ?? [];
    const providers = configured.length > 0 ? configured : defaultModelProviders();
    return providers.map(provider => {
      const auth = modelAuth.find(entry => entry.providerId === provider.id);
      return {
        ...provider,
        models: [
          ...new Set([
            ...(auth?.selectedModel ? [auth.selectedModel] : []),
            ...(auth?.availableModels ?? []),
            ...(provider.kind === 'ollama' ? OLLAMA_LIBRARY_MODELS : []),
            ...provider.models,
          ]),
        ],
      };
    });
  }, [teamAgentSettings?.modelProviders, modelAuth]);
  const authenticatedModelProviders = useMemo(
    () =>
      modelProviders.filter(provider => {
        const auth = modelAuth.find(entry => entry.providerId === provider.id);
        return Boolean(
          auth?.authenticated ||
          auth?.apiKey ||
          (provider.kind === 'ollama' &&
            auth?.connectionMethod === 'localHttp' &&
            (auth.baseUrl || provider.baseUrl)),
        );
      }),
    [modelProviders, modelAuth],
  );

  const [modelSelection, setModelSelection] = useState<AiModelSelection>({
    reasoningEffort: 'medium',
  });

  // Default to the first authenticated provider once Preset settings load.
  useEffect(() => {
    const currentProvider = authenticatedModelProviders.find(
      provider => provider.id === modelSelection.providerId,
    );
    if (currentProvider) return;

    const firstProvider = authenticatedModelProviders[0];
    if (firstProvider) {
      const auth = modelAuth.find(entry => entry.providerId === firstProvider.id);
      setModelSelection(s => ({
        ...s,
        providerId: firstProvider.id,
        model: auth?.selectedModel ?? firstProvider.models[0],
        reasoningEffort: auth?.reasoningEffort ?? s.reasoningEffort,
      }));
      return;
    }

    if (modelSelection.providerId) {
      setModelSelection(s => ({ ...s, providerId: undefined, model: undefined }));
    }
  }, [authenticatedModelProviders, modelAuth, modelSelection.providerId]);

  const workflowSteps = useWorkflowStore(s => s.workflowSteps);
  const workflowPlan = useWorkflowStore(s => s.workflowPlan);
  const workflowGenerationStatus = useWorkflowStore(s => s.generationStatus);
  const workflowGenerationError = useWorkflowStore(s => s.generationError);
  const pendingAdjustment = useWorkflowStore(s => s.pendingAdjustment);
  const proposeAdjustment = useWorkflowStore(s => s.proposeAdjustment);
  const confirmAdjustment = useWorkflowStore(s => s.confirmAdjustment);
  const rejectAdjustment = useWorkflowStore(s => s.rejectAdjustment);
  const missionOrchestrationPlan = useMemo(
    () => createMissionOrchestrationPlan(selectedMission, workflowSteps, workflowPlan),
    [selectedMission, workflowSteps, workflowPlan],
  );

  const [localMessages, setLocalMessages] = useState<ChatMsg[]>([]);

  const addLocalMessage = useCallback((msg: Omit<ChatMsg, 'id' | 'timestamp'>) => {
    setLocalMessages(prev => [
      ...prev,
      { ...msg, id: `local-${Date.now()}`, timestamp: new Date() },
    ]);
  }, []);

  const handleConfirmAdjustment = useCallback(() => {
    confirmAdjustment();
    addLocalMessage({ role: 'system', content: '워크플로가 업데이트되었습니다.' });
  }, [confirmAdjustment, addLocalMessage]);

  const handleRejectAdjustment = useCallback(() => {
    rejectAdjustment();
    addLocalMessage({ role: 'system', content: '워크플로 수정이 거부되었습니다.' });
  }, [rejectAdjustment, addLocalMessage]);

  const onModificationProposed = useCallback(
    (mod: WorkflowModification | null) => {
      if (mod) {
        proposeAdjustment(mod);
      } else {
        addLocalMessage({ role: 'system', content: '워크플로 수정 내용을 파악하지 못했습니다.' });
      }
    },
    [proposeAdjustment, addLocalMessage],
  );

  const {
    status,
    statusError,
    messages,
    pendingRequests,
    orchestratorRuns,
    subAgentRuns,
    runTraceEvents,
    approvalRequests,
    coordinationRequests,
    renderableComponents,
    sessionSearchHits,
    haltExecution,
    sendParseModification,
    sendChatPrompt,
    resolveApproval,
    resolveCoordination,
    submitCoordinationResponse,
    cancelRun,
    searchSession,
  } = useChatSession(selectedMissionId, '/chat', {
    onWorkflowModificationProposed: onModificationProposed,
    requestRunStatusOnConnect: false,
  });
  const missionOrchestrationRuntime = useMemo(
    () =>
      missionOrchestrationPlan
        ? projectMissionOrchestrationRuntime(
            missionOrchestrationPlan,
            orchestratorRuns,
            subAgentRuns,
          )
        : undefined,
    [missionOrchestrationPlan, orchestratorRuns, subAgentRuns],
  );
  const visibleMessages = useMemo<ChatMsg[]>(
    () =>
      [...(messages as ChatMsg[]), ...localMessages]
        .map((msg, order) => ({ msg, order }))
        .sort((a, b) => {
          const diff = timeOf(a.msg) - timeOf(b.msg);
          return diff === 0 ? a.order - b.order : diff;
        })
        .map(entry => ({
          ...entry.msg,
          pending:
            entry.msg.role === 'user' &&
            Boolean(entry.msg.requestRef?.id && pendingRequests[entry.msg.requestRef.id]),
        })),
    [messages, localMessages, pendingRequests],
  );

  const runtimeSectionsByRequest = useMemo<Record<string, WorkedRuntimeSection[]>>(() => {
    return runtimeSectionsForRequest({ orchestratorRuns, subAgentRuns, runTraceEvents });
  }, [orchestratorRuns, subAgentRuns, runTraceEvents]);
  const presetScopedRenderableComponents = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(renderableComponents).map(([id, component]) => [
          id,
          {
            ...component,
            settingsScope: {
              source: 'web-preset' as const,
              scopeId: currentUserId ?? activeTeamId ?? undefined,
              providerId: modelSelection.providerId,
              model: modelSelection.model,
              reasoningEffort: modelSelection.reasoningEffort,
            },
          },
        ]),
      ),
    [
      activeTeamId,
      currentUserId,
      modelSelection.model,
      modelSelection.providerId,
      modelSelection.reasoningEffort,
      renderableComponents,
    ],
  );

  const [focused, setFocused] = useState(false);
  const [atBottom, setAtBottom] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const latestRunningAssistantId = useMemo(
    () =>
      [...visibleMessages]
        .reverse()
        .find(msg => msg.role === 'assistant' && msg.streamState === 'running')?.id,
    [visibleMessages],
  );

  const [attachments, setAttachments] = useState<ChatAttachmentDto[]>([]);
  const [contextRefs, setContextRefs] = useState<ChatContextMention[]>([]);
  const [finderOpen, setFinderOpen] = useState(false);

  const addRecent = useLocalFsStore(s => s.addRecent);
  const rootPrefixPath = useLocalFsStore(s => s.rootPrefixPath);

  const addAttachments = useCallback((files: ChatAttachmentDto[]) => {
    setAttachments(prev => {
      const next = [...prev];
      for (const file of files) if (!next.some(a => a.path === file.path)) next.push(file);
      return next;
    });
  }, []);

  const removeAttachment = useCallback((path: string) => {
    setAttachments(prev => prev.filter(a => a.path !== path));
  }, []);

  const removeContextRef = useCallback((id: string) => {
    setContextRefs(prev => prev.filter(ref => ref.id !== id));
  }, []);

  // "@" mention state — tracks the @query span currently being typed in the textarea
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionRange, setMentionRange] = useState<{ start: number; end: number } | null>(null);
  const [mentionActiveIndex, setMentionActiveIndex] = useState(0);
  const chatContextMentions = useMemo<ChatContextMention[]>(() => {
    const messageContexts = visibleMessages
      .filter(msg => msg.role === 'assistant' && msg.content.trim())
      .slice(-8)
      .reverse()
      .map(msg => {
        const responseSummary = compactText(msg.content, 84);
        const time = formatChatTime(msg.timestamp);
        const requestSummary = compactText(msg.requestRef?.excerpt ?? '', 64);
        const sourceId = msg.requestRef?.id ?? msg.id;
        return {
          id: msg.id,
          label: requestSummary ? `요청: ${requestSummary}` : `응답 ${time || sourceId.slice(-6)}`,
          excerpt: `응답 요약: ${responseSummary}`,
          content: msg.content,
          sourceId,
          summary: responseSummary,
          searchText: [sourceId, requestSummary, responseSummary, time].filter(Boolean).join(' '),
        };
      });

    const subAgentContexts = Object.values(subAgentRuns)
      .filter(run => run.status === 'completed' && run.output?.content)
      .sort((a, b) => (b.completedAt ?? b.createdAt) - (a.completedAt ?? a.createdAt))
      .slice(0, 6)
      .map(
        (run): ChatContextMention => ({
          id: run.id,
          label: `작업: ${run.label}`,
          excerpt: compactText(run.output?.summary ?? run.purpose, 84),
          content: [
            `Sub-agent instruction:\n${run.instruction}`,
            '',
            `Sub-agent output:\n${run.output?.content ?? ''}`,
          ].join('\n'),
          sourceId: run.id,
          summary: compactText(run.output?.content ?? run.output?.summary ?? run.purpose, 96),
          searchText: [
            run.id,
            run.label,
            run.purpose,
            run.output?.summary,
            compactText(run.instruction, 80),
          ]
            .filter(Boolean)
            .join(' '),
          contextRef: {
            kind: 'sub_agent_run',
            runId: run.id,
            label: run.label,
            excerpt: run.output?.summary,
          },
        }),
      );

    return [...subAgentContexts, ...messageContexts];
  }, [visibleMessages, subAgentRuns]);

  // 서버 세션 저장소(FTS) 검색 결과 → 멘션 컨텍스트. run hit는 durable recall이 가능한
  // run ref로, message hit는 chat_message ref로 매핑한다.
  const sessionSearchMentions = useMemo<ChatContextMention[]>(
    () =>
      sessionSearchHits.map((hit): ChatContextMention => {
        const contextRef: ChatContextRefDto =
          hit.kind === 'run_output'
            ? {
                kind: 'sub_agent_run',
                runId: hit.runId ?? hit.refId,
                label: hit.source || '이전 작업',
                excerpt: hit.excerpt,
              }
            : {
                kind: 'chat_message',
                id: hit.refId,
                label: hit.source || '이전 대화',
                excerpt: hit.excerpt,
                content: hit.excerpt,
              };
        return {
          id: `session-${hit.kind}-${hit.refId}`,
          label: hit.source || (hit.kind === 'run_output' ? '이전 작업' : '이전 대화'),
          excerpt: hit.excerpt,
          content: hit.excerpt,
          sourceId: hit.runId ?? hit.refId,
          summary: hit.excerpt,
          searchText: hit.excerpt,
          contextRef,
        };
      }),
    [sessionSearchHits],
  );

  // @ 입력 중 query를 디바운스해 서버 세션 저장소에 FTS 검색을 요청한다.
  // 미연결 상태에서는 send()가 에러 이벤트를 내므로 connected일 때만 호출한다.
  useEffect(() => {
    if (mentionQuery === null || status !== 'connected') return;
    const root = rootPrefixPath.trim();
    const workspacePath = root.startsWith('/') ? root : undefined;
    const handle = window.setTimeout(() => searchSession(mentionQuery, workspacePath), 200);
    return () => window.clearTimeout(handle);
  }, [mentionQuery, rootPrefixPath, searchSession, status]);

  const { groups: mentionGroups, flatItems: mentionItems } = useMentionSearch(
    mentionQuery,
    chatContextMentions,
    sessionSearchMentions,
  );

  function detectMention(value: string, caret: number) {
    const before = value.slice(0, caret);
    const match = /@([^\s@]*)$/.exec(before);
    if (match) {
      setMentionQuery(match[1]);
      setMentionRange({ start: caret - match[0].length, end: caret });
      setMentionActiveIndex(0);
    } else {
      setMentionQuery(null);
      setMentionRange(null);
    }
  }

  const handleMentionSelect = useCallback(
    (item: MentionItem) => {
      if (item.kind === 'connect-prompt') {
        void connectWorkspaceRoot();
        return; // keep the popover open — results refresh once the store updates
      }
      if (!mentionRange) return;
      const before = chatDraft.slice(0, mentionRange.start);
      const after = chatDraft.slice(mentionRange.end);
      const mentionText = `@${item.label} `;
      const nextDraft = `${before}${mentionText}${after}`;
      const nextCaret = before.length + mentionText.length;
      setChatDraft(nextDraft);

      // chat-context, mission-doc 등 context를 가진 멘션은 동일 경로로 첨부한다.
      if (item.context) {
        setContextRefs(prev =>
          prev.some(ref => ref.id === item.context!.id) ? prev : [...prev, item.context!],
        );
        setMentionQuery(null);
        setMentionRange(null);
        requestAnimationFrame(() => {
          textareaRef.current?.focus();
          textareaRef.current?.setSelectionRange(nextCaret, nextCaret);
        });
        return;
      }

      if (item.kind === 'workspace-directory' && item.relPath) {
        // 사용자가 @로 명시한 디렉터리는 파일 작성/수정 대상 후보다. 백엔드가
        // 워크스페이스 루트를 알 수 있도록 rootPrefix 기반 절대 경로로 저장한다.
        const absolutePath = resolveAbsolutePath(item.relPath);
        const directoryContext: ChatContextMention = {
          id: `dir-${item.relPath}`,
          label: item.label,
          excerpt: `워크스페이스 디렉터리: /${item.relPath}`,
          content: `/${item.relPath}`,
          contextRef: {
            kind: 'workspace_directory',
            path: absolutePath,
            name: item.label,
            role: 'target',
          },
        };
        setContextRefs(prev =>
          prev.some(ref => ref.id === directoryContext.id) ? prev : [...prev, directoryContext],
        );
        setMentionQuery(null);
        setMentionRange(null);
        requestAnimationFrame(() => {
          textareaRef.current?.focus();
          textareaRef.current?.setSelectionRange(nextCaret, nextCaret);
        });
        return;
      }

      if (item.kind !== 'mission-doc' && item.relPath) {
        const path = resolveAbsolutePath(item.relPath);
        addAttachments([{ path, name: item.label }]);
        addRecent({ name: item.label, relPath: item.relPath });
      }

      setMentionQuery(null);
      setMentionRange(null);
      requestAnimationFrame(() => {
        textareaRef.current?.focus();
        textareaRef.current?.setSelectionRange(nextCaret, nextCaret);
      });
    },
    [chatDraft, mentionRange, setChatDraft, addAttachments, addRecent],
  );

  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const prevMsgCount = useRef(visibleMessages.length);
  const composingRef = useRef(false);

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 128) + 'px';
  }, [chatDraft]);

  // Handle new messages: auto-scroll if at bottom, else increment badge
  useEffect(() => {
    if (visibleMessages.length > prevMsgCount.current) {
      const delta = visibleMessages.length - prevMsgCount.current;
      if (atBottom) {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
      } else {
        setUnreadCount(c => c + delta);
      }
    }
    prevMsgCount.current = visibleMessages.length;
  }, [visibleMessages.length, atBottom]);

  function handleScroll() {
    const el = scrollRef.current;
    if (!el) return;
    const dist = el.scrollHeight - el.scrollTop - el.clientHeight;
    const now = dist < 40;
    setAtBottom(now);
    if (now) setUnreadCount(0);
  }

  function scrollToBottom() {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    setUnreadCount(0);
  }

  function promptHistory(): ChatHistoryMessageDto[] {
    return buildSettledChatPromptHistory(visibleMessages, Object.keys(pendingRequests));
  }

  function selectedPromptContextRefs(): ChatContextRefDto[] {
    return contextRefs.map(ref => {
      return (
        ref.contextRef ?? {
          kind: 'chat_message',
          id: ref.id,
          label: ref.label,
          excerpt: ref.excerpt,
          content: ref.content,
        }
      );
    });
  }

  function mergeMissionContext(
    missionContext: Extract<ChatContextRefDto, { kind: 'mission_doc' }> | undefined,
  ): ChatContextRefDto[] {
    const selectedContextRefs = selectedPromptContextRefs();
    return missionContext
      ? [
          ...selectedContextRefs.filter(
            ref => !(ref.kind === 'mission_doc' && ref.id === missionContext.id),
          ),
          missionContext,
        ]
      : selectedContextRefs;
  }

  function promptContextWithMissionReference(): ChatContextRefDto[] {
    return mergeMissionContext(createMissionChatReferenceContext(selectedMission));
  }

  function promptContextWithMissionExecution(): ChatContextRefDto[] {
    const missionExecutionContext =
      workflowGenerationStatus === 'ready' && missionOrchestrationPlan?.readiness.status === 'ready'
        ? createMissionChatExecutionContext(selectedMission, workflowSteps, workflowPlan)
        : undefined;
    return mergeMissionContext(missionExecutionContext);
  }

  function promptWorkspacePath(): string | undefined {
    const targetDirRef = contextRefs.find(
      ref => ref.contextRef?.kind === 'workspace_directory' && ref.contextRef.role === 'target',
    );
    const derivedWorkspacePath =
      targetDirRef?.contextRef?.kind === 'workspace_directory'
        ? deriveWorkspaceRoot(targetDirRef.contextRef.path, targetDirRef.id.replace(/^dir-/, ''))
        : undefined;
    const candidateWorkspacePath = rootPrefixPath.trim() || derivedWorkspacePath;
    return candidateWorkspacePath?.startsWith('/') ? candidateWorkspacePath : undefined;
  }

  function handleExecuteMission() {
    if (!missionOrchestrationPlan || !selectedMissionId || !selectedMission) return;
    if (
      status !== 'connected' ||
      authenticatedModelProviders.length === 0 ||
      !modelSelection.providerId ||
      Object.keys(pendingRequests).length > 0 ||
      workflowGenerationStatus !== 'ready' ||
      missionOrchestrationPlan.readiness.status !== 'ready'
    )
      return;

    const content = [
      `등록된 미션 “${missionOrchestrationPlan.missionTitle}”을 실행해 주세요.`,
      '첨부된 collab.mission-goal-execution.v1 컨텍스트를 실행 경계로 사용합니다.',
      '각 goal의 도메인 목표와 작업 내용을 먼저 확인하고, AI 계획에 선언된 Agent 구성과 의존성 및 effect claim을 지켜 실행합니다.',
      'Architecture/Swarm 후보는 런타임 admission과 실제 agent·검증·settlement 증거가 있을 때만 활성화된 것으로 보고하세요.',
    ].join('\n');
    const requestRef = {
      ...createRequestRef(content),
      label: '미션 실행',
    };

    sendChatPrompt(content, promptHistory(), {
      providerId: modelSelection.providerId,
      model: modelSelection.model,
      reasoningEffort: modelSelection.reasoningEffort,
      attachments: attachments.length > 0 ? attachments : undefined,
      contextRefs: promptContextWithMissionExecution(),
      workspacePath: promptWorkspacePath(),
      executionShape: {
        kind: 'bounded_task',
        primaryTaskBoundaryRef: `mission:${selectedMissionId}`,
        outputContractRef: 'contract:mission-goal-execution/v1',
      },
      requestRef,
      taskRef: {
        id: selectedMissionId,
        label: selectedMission.title,
        status: missionStatusToTaskStatus(selectedMission.status),
      },
    });
  }
  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const text = chatDraft.trim();
    if (
      !text ||
      status !== 'connected' ||
      authenticatedModelProviders.length === 0 ||
      !modelSelection.providerId
    )
      return;

    const intent = classifyIntent(text);
    const requestRef = createRequestRef(text);

    if (
      (intent.kind === 'workflow_modify' || intent.kind === 'step_adjust') &&
      workflowSteps.length > 0
    ) {
      const stepContext: StepContextDto[] = workflowSteps.map((s, i) => ({
        goalId: s.goalId,
        goalTitle: s.goalTitle,
        agentId: s.agentId,
        agentRole: s.agentRole,
        index: i,
      }));
      addLocalMessage({ role: 'user', content: text, requestRef });
      sendParseModification(text, stepContext);
    } else {
      const executeMissionFromPrompt =
        intent.kind === 'mission_execute' &&
        Boolean(selectedMissionId && selectedMission) &&
        workflowGenerationStatus === 'ready' &&
        missionOrchestrationPlan?.readiness.status === 'ready';
      const requestContextRefs = executeMissionFromPrompt
        ? promptContextWithMissionExecution()
        : promptContextWithMissionReference();
      sendChatPrompt(text, promptHistory(), {
        providerId: modelSelection.providerId,
        model: modelSelection.model,
        reasoningEffort: modelSelection.reasoningEffort,
        attachments: attachments.length > 0 ? attachments : undefined,
        contextRefs: requestContextRefs.length > 0 ? requestContextRefs : undefined,
        workspacePath: promptWorkspacePath(),
        executionShape: executeMissionFromPrompt
          ? {
              kind: 'bounded_task',
              primaryTaskBoundaryRef: `mission:${selectedMissionId}`,
              outputContractRef: 'contract:mission-goal-execution/v1',
            }
          : undefined,
        requestRef,
        taskRef: selectedMissionId
          ? {
              id: selectedMissionId,
              label: selectedMission?.title ?? '선택한 미션',
              status: missionStatusToTaskStatus(selectedMission?.status),
            }
          : undefined,
      });
      setAttachments([]);
      setContextRefs([]);
    }

    setChatDraft('');
  }

  const canSend =
    status === 'connected' &&
    authenticatedModelProviders.length > 0 &&
    Boolean(modelSelection.providerId) &&
    chatDraft.trim().length > 0;

  // 파일 작성 의도인데 워크스페이스 절대 경로를 알 수 없으면(루트 미연결 또는 상대
  // 경로) 실제 파일 쓰기 대신 텍스트 제안만 돌아오므로 사용자에게 안내한다.
  const targetDirAbsolute = contextRefs.some(
    ref =>
      ref.contextRef?.kind === 'workspace_directory' &&
      ref.contextRef.role === 'target' &&
      ref.contextRef.path.startsWith('/'),
  );
  const hasResolvableWorkspacePath = rootPrefixPath.trim().startsWith('/') || targetDirAbsolute;
  const showWorkspacePathHint = looksLikeWorkspaceEdit(chatDraft) && !hasResolvableWorkspacePath;

  const composerDisabledReason =
    status !== 'connected'
      ? `채팅 연결 상태: ${STATUS_LABEL[status] ?? status}`
      : authenticatedModelProviders.length === 0
        ? 'Preset에서 AI 모델을 인증해 주세요.'
        : undefined;
  const missionExecutionDisabledReason =
    status !== 'connected'
      ? 'Chat Gateway 연결 후 미션을 실행할 수 있습니다.'
      : authenticatedModelProviders.length === 0 || !modelSelection.providerId
        ? 'Preset에서 실행할 AI 모델을 인증해 주세요.'
        : workflowGenerationStatus === 'error'
          ? `Goal workflow 생성 실패: ${workflowGenerationError ?? '알 수 없는 오류'}`
          : workflowGenerationStatus !== 'ready'
            ? '미션·Goal을 /chat AI가 분석해 Architecture, Swarm, Dynamic Agent 구성을 생성하고 있습니다.'
            : Object.keys(pendingRequests).length > 0
              ? '현재 Orchestrator 요청이 끝난 뒤 미션을 실행할 수 있습니다.'
              : undefined;

  const statusColor =
    status === 'connected'
      ? 'var(--success)'
      : status === 'error' || status === 'processor_unconfigured'
        ? 'var(--danger)'
        : status === 'connecting'
          ? 'var(--warn)'
          : 'var(--fg-subtle)';

  return (
    <div className={styles.chatPanel}>
      {/* ── Header ── */}
      <div className={styles.chatHeader}>
        <div className={styles.chatAvatar}>AI</div>
        <div className={styles.chatHeaderInfo}>
          <span className={styles.chatHeaderTitle}>Orchestrator</span>
          <span className={styles.chatHeaderStatus}>
            <span className={styles.chatStatusDot} style={{ background: statusColor }} />
            <span style={{ color: statusColor }}>
              {STATUS_LABEL[status] ?? status}
              {statusError ? ` — ${statusError}` : ''}
            </span>
          </span>
        </div>
      </div>

      {/* ── Scrollable message area ── */}
      <div className={styles.chatScrollWrap}>
        {/* Top fade gradient */}
        <div className={`${styles.chatFade} ${styles.chatFadeTop}`} />

        <div ref={scrollRef} className={styles.chatScrollMessages} onScroll={handleScroll}>
          {missionOrchestrationPlan && missionOrchestrationRuntime && (
            <MissionContextPanel
              plan={missionOrchestrationPlan}
              runtime={missionOrchestrationRuntime}
              preparing={
                workflowGenerationStatus === 'idle' ||
                workflowGenerationStatus === 'generating' ||
                workflowGenerationStatus === 'retrying'
              }
              executeDisabledReason={missionExecutionDisabledReason}
              onExecute={handleExecuteMission}
            />
          )}
          {!missionOrchestrationPlan && selectedMission && (
            <MissionContextLoadingPanel
              mission={selectedMission}
              error={
                workflowGenerationStatus === 'error'
                  ? (workflowGenerationError ?? 'AI 미션 워크플로우 분석에 실패했습니다.')
                  : undefined
              }
            />
          )}
          {visibleMessages.length === 0 && !pendingAdjustment && !selectedMission ? (
            <div className={styles.chatEmpty}>
              {status === 'processor_unconfigured'
                ? 'Chat Processor가 구성되지 않았습니다. 서비스 설정을 확인해 주세요.'
                : status === 'idle' || status === 'connecting'
                  ? 'Mission을 선택하면 Orchestrator와 대화할 수 있습니다.'
                  : '아직 대화 내용이 없습니다. 첫 지시를 입력해 보세요.'}
            </div>
          ) : (
            <>
              {visibleMessages.map(msg =>
                renderMsg(msg, visibleMessages, runtimeSectionsByRequest, latestRunningAssistantId),
              )}
              {pendingAdjustment && (
                <WorkflowDiffBubble
                  modification={pendingAdjustment.modification}
                  beforeSteps={workflowSteps}
                  previewSteps={pendingAdjustment.previewSteps}
                  onConfirm={handleConfirmAdjustment}
                  onReject={handleRejectAdjustment}
                />
              )}
            </>
          )}
        </div>

        {/* Bottom fade gradient */}
        {!atBottom && <div className={`${styles.chatFade} ${styles.chatFadeBottom}`} />}

        {/* Scroll-to-bottom FAB */}
        {!atBottom && (
          <button type="button" className={styles.chatScrollFab} onClick={scrollToBottom}>
            ↓{unreadCount > 0 && <span className={styles.chatScrollFabBadge}>{unreadCount}</span>}
          </button>
        )}
      </div>

      {/* ── Rich composer ── */}
      <div className={styles.chatComposerWrap}>
        <RunStatusStrip
          orchestratorRuns={orchestratorRuns}
          subAgentRuns={subAgentRuns}
          runTraceEvents={runTraceEvents}
          approvalRequests={approvalRequests}
          coordinationRequests={coordinationRequests}
          onCancelRun={cancelRun}
          onHalt={status === 'connected' ? haltExecution : undefined}
        />

        <ChatGatewayRscPanel components={presetScopedRenderableComponents} />

        <div className={styles.workspaceCoordinationQueue}>
          <CoordinationQueue
            coordinations={Object.values(coordinationRequests)}
            onResolve={resolveCoordination}
            onSubmitResponse={submitCoordinationResponse}
          />
        </div>

        <ApprovalQueue approvalRequests={approvalRequests} onResolveApproval={resolveApproval} />

        {showWorkspacePathHint && (
          <div className={styles.workspacePathHint}>
            <span className={styles.workspacePathHintIcon}>📁</span>
            <span>
              파일을 직접 작성하려면 워크스페이스 경로가 필요합니다. <strong>@</strong>로 대상
              디렉터리를 선택하거나 📎로 워크스페이스 루트를 연결하세요. 경로가 없으면 파일 작성
              대신 제안 답변만 생성됩니다.
            </span>
          </div>
        )}

        <form
          className={`${styles.composerBox} ${focused ? styles.composerBoxFocused : ''}`}
          onSubmit={handleSubmit}
        >
          {(attachments.length > 0 || contextRefs.length > 0) && (
            <div className={styles.composerAttachments}>
              {attachments.map(a => (
                <span key={a.path} className={styles.attachmentChip} title={a.path}>
                  📄 {a.name}
                  <button
                    type="button"
                    className={styles.attachmentChipRemove}
                    onClick={() => removeAttachment(a.path)}
                    aria-label={`${a.name} 첨부 제거`}
                  >
                    ×
                  </button>
                </span>
              ))}
              {contextRefs.map(ref => (
                <span key={ref.id} className={styles.attachmentChip} title={ref.excerpt}>
                  💬 {ref.label}
                  <button
                    type="button"
                    className={styles.attachmentChipRemove}
                    onClick={() => removeContextRef(ref.id)}
                    aria-label={`${ref.label} 컨텍스트 제거`}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}

          {mentionQuery !== null && (
            <MentionFileFinder
              groups={mentionGroups}
              activeIndex={mentionActiveIndex}
              onHover={setMentionActiveIndex}
              onSelect={handleMentionSelect}
            />
          )}

          <textarea
            ref={textareaRef}
            className={styles.composerTextarea}
            value={chatDraft}
            onChange={e => {
              setChatDraft(e.target.value);
              detectMention(e.target.value, e.target.selectionStart ?? e.target.value.length);
            }}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder={
              status === 'connected' && authenticatedModelProviders.length === 0
                ? 'Preset에서 AI 모델을 인증한 뒤 프롬프트를 입력하세요…'
                : status === 'connected'
                  ? '계획을 수정하거나 새 미션을 지시하세요… (@ 입력 시 파일 컨텍스트 추가)'
                  : (STATUS_LABEL[status] ?? '')
            }
            disabled={status !== 'connected' || authenticatedModelProviders.length === 0}
            rows={1}
            onCompositionStart={() => {
              composingRef.current = true;
            }}
            onCompositionEnd={e => {
              composingRef.current = false;
              detectMention(
                e.currentTarget.value,
                e.currentTarget.selectionStart ?? e.currentTarget.value.length,
              );
            }}
            onKeyDown={e => {
              if (e.nativeEvent.isComposing || composingRef.current) return;
              if (mentionQuery !== null && mentionItems.length > 0) {
                if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  setMentionActiveIndex(i => (i + 1) % mentionItems.length);
                  return;
                }
                if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  setMentionActiveIndex(i => (i - 1 + mentionItems.length) % mentionItems.length);
                  return;
                }
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleMentionSelect(mentionItems[mentionActiveIndex]);
                  return;
                }
              }
              if (e.key === 'Escape' && mentionQuery !== null) {
                e.preventDefault();
                setMentionQuery(null);
                setMentionRange(null);
                return;
              }
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e as unknown as React.FormEvent);
              }
            }}
          />
          <div className={styles.composerToolbar}>
            <div className={styles.composerToolbarLeft}>
              <button
                type="button"
                className={`${styles.composerToolBtn} ${finderOpen ? styles.composerToolBtnActive : ''}`}
                title="로컬 파일 추가"
                onClick={() => setFinderOpen(true)}
              >
                📎
              </button>
              <button
                type="button"
                className={styles.composerToolBtn}
                title="멘션으로 파일 컨텍스트 추가"
                onClick={() => {
                  const el = textareaRef.current;
                  const caret = el?.selectionStart ?? chatDraft.length;
                  const next = chatDraft.slice(0, caret) + '@' + chatDraft.slice(caret);
                  setChatDraft(next);
                  setMentionQuery('');
                  setMentionRange({ start: caret, end: caret + 1 });
                  setMentionActiveIndex(0);
                  requestAnimationFrame(() => {
                    el?.focus();
                    el?.setSelectionRange(caret + 1, caret + 1);
                  });
                }}
              >
                @
              </button>
              <AiModelSelector
                providers={modelProviders}
                modelAuth={modelAuth}
                selection={modelSelection}
                onChange={setModelSelection}
              />
              {composerDisabledReason && (
                <span className={styles.composerDisabledReason}>{composerDisabledReason}</span>
              )}
            </div>
            <div className={styles.composerToolbarRight}>
              <span className={styles.composerHint}>⇧↵ 줄바꿈</span>
              <button type="submit" className={styles.chatSendButton} disabled={!canSend}>
                ▶
              </button>
            </div>
          </div>
        </form>
      </div>

      <LocalFileFinderModal
        open={finderOpen}
        onClose={() => setFinderOpen(false)}
        onAttach={files => {
          addAttachments(
            files.map(f => ({
              path: f.path ?? resolveAbsolutePath(f.relPath ?? ''),
              name: f.name,
              content: f.content,
            })),
          );
          files.forEach(f => {
            if (f.relPath) addRecent({ name: f.name, relPath: f.relPath });
          });
        }}
      />
    </div>
  );
}
