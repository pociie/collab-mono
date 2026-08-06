import { useMemo, useState } from 'react';
import { useWorkflowStore } from '@/stores/useWorkflowStore';
import type { GoalStatus } from '@/stores/useWorkflowStore';
import { useWorkspaceMissionUiStore } from '@/stores/workspace-mission-ui-store';
import { LayoutPlaceholder } from '@/features/display/ui';
import { useChatRuntimeStore, selectDynamicWorkflow } from '@/lib/chat-client/chat-runtime-store';
import type { DynamicWorkflowNode } from '@/lib/chat-client/chat-runtime-store';
import { usePresetStore } from '@/pages/preset/store/preset-store';
import { RuntimeTraceItem } from '@/pages/workspace/components/chat/RuntimeTraceItem';
import type { MergedWorkflowStep } from '@collab/app-admin';
import type { WorkflowValidationResult } from '@/application/workflows/workflow-validator';
import type {
  AgentWorkflowRouteContractDto,
  ChatTraceEventDto,
  RuntimeManifestSnapshotDto,
  RunStatusSnapshotDto,
  RunTraceEventDto,
} from '@/lib/chat-client/chat-session-contract';
import styles from '@/pages/workspace/workspace.module.css';

// ── Role / status metadata ─────────────────────────────────────────────────────

const ROLE_META: Record<string, { label: string; mark: string; color: string }> = {
  plan: { label: 'Plan', mark: 'PL', color: '#6366f1' },
  design: { label: 'Design', mark: 'DS', color: '#B5489E' },
  front: { label: 'Front', mark: 'FE', color: '#10b981' },
  back: { label: 'Back', mark: 'BE', color: '#10b981' },
  data: { label: 'Data', mark: 'DA', color: '#3BB371' },
  devops: { label: 'DevOps', mark: 'DO', color: '#f59e0b' },
  review: { label: 'Review', mark: 'RV', color: '#f59e0b' },
  doc: { label: 'Doc', mark: 'DC', color: '#6366f1' },
};

const VALIDATION_META: Record<string, { label: string; color: string }> = {
  approved: { label: '실행 가능', color: 'var(--success)' },
  approval_required: { label: '승인 필요', color: 'var(--warn)' },
  blocked: { label: '차단됨', color: 'var(--danger)' },
};

const TRIGGER_LABEL: Record<string, string> = {
  always: '즉시',
  upstream_complete: '선행 완료 후',
  approval_required: '승인 후',
};

const GOAL_STATUS_META: Partial<Record<GoalStatus, { label: string; color: string }>> = {
  executing: { label: '실행 중', color: 'var(--primary)' },
  waiting_approval: { label: '승인 대기', color: 'var(--warn)' },
  fulfilled: { label: '완료', color: 'var(--success)' },
  rejected: { label: '거부', color: 'var(--danger)' },
};

function runtimeStatusMeta(status: string): { label: string; color: string } {
  if (status === 'waiting_approval') return { label: '승인 대기', color: 'var(--warn)' };
  if (status === 'running') return { label: '실행 중', color: 'var(--primary)' };
  if (status === 'queued') return { label: '대기열', color: 'var(--fg-subtle)' };
  return { label: status, color: 'var(--fg-subtle)' };
}

// ── Generation state banners ──────────────────────────────────────────────────

function WorkflowGeneratingBanner({ label, subLabel }: { label: string; subLabel?: string }) {
  return (
    <div
      className={styles.flowPanel}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        padding: '48px 24px',
      }}
    >
      <div
        style={{
          fontSize: 11,
          fontWeight: 900,
          letterSpacing: '0.08em',
          color: 'var(--fg-subtle)',
        }}
      >
        RUN
      </div>
      <div style={{ fontWeight: 700, color: 'var(--fg)', fontSize: 14 }}>{label}</div>
      {subLabel && <div style={{ fontSize: 12, color: 'var(--fg-subtle)' }}>{subLabel}</div>}
    </div>
  );
}

function WorkflowErrorBanner({
  message,
  onRetry,
}: {
  message: string | null;
  onRetry: () => void;
}) {
  return (
    <div className={styles.flowPanel} style={{ padding: '24px' }}>
      <div
        style={{
          background: 'var(--bg-elev-2)',
          border: '1px solid var(--danger)',
          borderRadius: 10,
          padding: '18px 20px',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
          <span style={{ fontSize: 11, fontWeight: 900, color: 'var(--danger)' }}>ERR</span>
          <div>
            <div style={{ fontWeight: 700, color: 'var(--danger)', fontSize: 13 }}>
              워크플로를 생성하지 못했습니다.
            </div>
            {message && (
              <div style={{ fontSize: 12, color: 'var(--fg-subtle)', marginTop: 4 }}>{message}</div>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
          <button
            type="button"
            onClick={onRetry}
            style={{
              flex: 1,
              padding: '6px 12px',
              borderRadius: 6,
              background: 'var(--primary)',
              color: '#fff',
              border: 'none',
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            다시 시도
          </button>
          <button
            type="button"
            onClick={() => {
              window.location.href = '/preset';
            }}
            style={{
              flex: 1,
              padding: '6px 12px',
              borderRadius: 6,
              background: 'var(--bg-elev-1)',
              color: 'var(--fg)',
              border: '1px solid var(--border)',
              cursor: 'pointer',
              fontSize: 12,
            }}
          >
            Preset 설정으로 이동
          </button>
        </div>
      </div>
    </div>
  );
}

// ── WorkflowBlockedBanner ─────────────────────────────────────────────────────

function WorkflowBlockedBanner({
  validationResult,
}: {
  validationResult: WorkflowValidationResult;
}) {
  return (
    <div className={styles.flowPanel} style={{ padding: '24px' }}>
      <div
        style={{
          background: 'var(--bg-elev-2)',
          border: '1px solid var(--danger)',
          borderRadius: 10,
          padding: '18px 20px',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
          <span style={{ fontSize: 11, fontWeight: 900, color: 'var(--danger)' }}>BLOCK</span>
          <div>
            <div style={{ fontWeight: 700, color: 'var(--danger)', fontSize: 13 }}>
              워크플로에 차단된 단계가 있습니다.
            </div>
            <div style={{ fontSize: 12, color: 'var(--fg-subtle)', marginTop: 2 }}>
              Preset 설정을 확인한 뒤 다시 시도해 주세요.
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {validationResult.blockedSteps.map(step => {
            const meta = ROLE_META[step.agentRole] ?? {
              label: step.agentRole,
              mark: 'AG',
              color: 'var(--fg)',
            };
            return (
              <div
                key={step.goalId}
                style={{
                  display: 'flex',
                  gap: 8,
                  alignItems: 'flex-start',
                  padding: '6px 0',
                  borderTop: '1px solid var(--border)',
                }}
              >
                <span style={{ color: 'var(--danger)', fontSize: 12, flexShrink: 0, marginTop: 1 }}>
                  ✕
                </span>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--fg)' }}>
                    {step.goalTitle}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--fg-subtle)', marginTop: 1 }}>
                    <span style={{ color: meta.color }}>
                      {meta.mark} · {meta.label}
                    </span>
                    {' · '}
                    {step.agentId}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        {validationResult.warnings.length > 0 && (
          <div
            style={{
              borderTop: '1px solid var(--border)',
              paddingTop: 8,
              display: 'flex',
              flexDirection: 'column',
              gap: 3,
            }}
          >
            {validationResult.warnings.map((w, i) => (
              <div key={i} style={{ fontSize: 11, color: 'var(--warn)' }}>
                주의 · {w.message}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── MergedStepCard ────────────────────────────────────────────────────────────

function MergedStepCard({
  step,
  stepIndex,
  goalStatus,
}: {
  step: MergedWorkflowStep;
  stepIndex: number;
  goalStatus: GoalStatus | undefined;
}) {
  const meta = ROLE_META[step.agentRole] ?? {
    label: step.agentRole,
    mark: 'AG',
    color: 'var(--primary)',
  };
  const validation = VALIDATION_META[step.validationStatus] ?? VALIDATION_META.approved;
  const execMeta = goalStatus ? GOAL_STATUS_META[goalStatus] : null;

  const isExecuting = goalStatus === 'executing';
  const isFulfilled = goalStatus === 'fulfilled';
  const isApprovalRequired = step.validationStatus === 'approval_required';
  const isBlocked = step.validationStatus === 'blocked';

  let cardClass = styles.stepCard;
  if (isExecuting) cardClass += ' ' + styles.stepCardActive;
  else if (isFulfilled) cardClass += ' ' + styles.stepCardDone;
  else if (isApprovalRequired) cardClass += ' ' + styles.stepCardWarn;

  const badgeColor = execMeta?.color ?? (isBlocked ? 'var(--danger)' : validation.color);
  const badgeLabel = execMeta?.label ?? (isBlocked ? '차단됨' : validation.label);

  return (
    <div
      className={cardClass}
      style={
        isBlocked ? { borderColor: 'var(--danger)', background: 'rgba(220,38,38,0.04)' } : undefined
      }
    >
      <div className={styles.stepCardTop}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
          <span
            style={{
              width: 18,
              height: 18,
              borderRadius: 5,
              background: meta.color + '22',
              color: meta.color,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 10,
              fontWeight: 800,
              flexShrink: 0,
            }}
          >
            {stepIndex}
          </span>
          <span className={styles.stepCardLabel}>{step.goalTitle}</span>
        </div>
        <span
          style={{
            fontSize: 9.5,
            fontWeight: 800,
            color: badgeColor,
            background: badgeColor + '18',
            borderRadius: 4,
            padding: '1px 5px',
            flexShrink: 0,
            whiteSpace: 'nowrap',
          }}
        >
          {badgeLabel}
        </span>
      </div>

      <div
        style={{
          display: 'flex',
          gap: 10,
          flexWrap: 'wrap',
          fontSize: 10.5,
          color: 'var(--fg-subtle)',
        }}
      >
        <span style={{ color: meta.color, fontWeight: 700 }}>
          {meta.mark} · {meta.label}
        </span>
        <span>
          {step.model}
          {step.isModelOverridden && <span style={{ color: 'var(--warn)', marginLeft: 2 }}>✱</span>}
        </span>
        <span>{TRIGGER_LABEL[step.trigger] ?? step.trigger}</span>
        {step.parallelWith.length > 0 && <span style={{ color: '#3b82f6' }}>∥ 병렬</span>}
        {step.requiresApproval && goalStatus !== 'fulfilled' && (
          <span style={{ color: 'var(--warn)' }}>승인 필요</span>
        )}
      </div>
    </div>
  );
}

const TRACE_TYPE_META: Record<string, { label: string; isWorkspaceOp: boolean }> = {
  file_plan: { label: '편집 계획', isWorkspaceOp: true },
  file_edit: { label: '파일 수정', isWorkspaceOp: true },
  tool_call: { label: '도구 호출', isWorkspaceOp: false },
  tool_result: { label: '도구 결과', isWorkspaceOp: false },
  web_fetch: { label: '웹 요청', isWorkspaceOp: false },
  verification: { label: '검증', isWorkspaceOp: false },
  handoff: { label: '핸드오프', isWorkspaceOp: false },
  continuation_loaded: { label: '이어받기 상태', isWorkspaceOp: false },
  handoff_package_created: { label: '핸드오프 패키지', isWorkspaceOp: false },
  handoff_context_filtered: { label: '핸드오프 컨텍스트 필터', isWorkspaceOp: false },
  handoff_revision_recorded: { label: '핸드오프 리비전', isWorkspaceOp: false },
  handoff_reload_loaded: { label: '핸드오프 리로드 적용', isWorkspaceOp: false },
  handoff_reload_deferred: { label: '핸드오프 리로드 보류', isWorkspaceOp: false },
  handoff_reload_requested: { label: '핸드오프 리로드 요청', isWorkspaceOp: false },
  guardrail: { label: '가드레일', isWorkspaceOp: false },
  context_assembly: { label: '컨텍스트 조립', isWorkspaceOp: false },
  runtime_tools_projected: { label: '런타임 도구 투영', isWorkspaceOp: false },
  context_inspection: { label: '컨텍스트 점검', isWorkspaceOp: false },
  context_compaction: { label: '컨텍스트 축약', isWorkspaceOp: false },
  context_sufficiency: { label: '컨텍스트 충분성', isWorkspaceOp: false },
  confidence: { label: '실행 신뢰도', isWorkspaceOp: false },
  dynamic_workflow_plan: { label: '동적 워크플로 계획', isWorkspaceOp: false },
  consensus: { label: 'Agent 합의', isWorkspaceOp: false },
  routing_decision: { label: '라우팅 결정', isWorkspaceOp: false },
};

function traceToStepEvent(event: {
  type: string;
  status?: string;
  summary: string;
}): ChatTraceEventDto {
  return {
    type: 'step',
    label: TRACE_TYPE_META[event.type]?.label ?? event.type,
    content: event.summary,
  };
}

function trimText(value: string | undefined, max = 120): string {
  const compact = (value ?? '').replace(/\s+/g, ' ').trim();
  if (!compact) return '';
  return compact.length > max ? `${compact.slice(0, max - 1)}…` : compact;
}

function percentageLabel(value: number): string {
  const normalized = value <= 1 ? value * 100 : value;
  return `${Math.round(normalized)}%`;
}

function flowLabel(
  flowId: string,
  flowsById: ReadonlyMap<string, { from: string; to: string; isDynamic?: boolean }>,
): string {
  const flow = flowsById.get(flowId);
  if (flow) return `${flow.isDynamic ? 'Dynamic · ' : ''}${flow.from} → ${flow.to}`;
  if (flowId === 'orchestrator-dynamic') return 'Dynamic · Orchestrator';
  return flowId;
}

function RuntimeMetaRow({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className={styles.runtimeFlowMetaRow}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function confidenceDetailFromTrace(trace: RunTraceEventDto | undefined): {
  score?: number;
  threshold?: number;
  decision?: string;
  spawnBudget?: number;
  lowConfidenceAction?: string;
  recommendedAgents?: readonly string[];
  approvals?: readonly string[];
} | null {
  if (!trace || !trace.detail || typeof trace.detail !== 'object') return null;
  const detail = trace.detail as {
    score?: unknown;
    threshold?: unknown;
    decision?: unknown;
    spawnBudget?: unknown;
    lowConfidenceAction?: unknown;
    recommendedAgents?: unknown;
    requiredApprovals?: unknown;
  };
  return {
    score: typeof detail.score === 'number' ? detail.score : undefined,
    threshold: typeof detail.threshold === 'number' ? detail.threshold : undefined,
    decision: typeof detail.decision === 'string' ? detail.decision : undefined,
    spawnBudget: typeof detail.spawnBudget === 'number' ? detail.spawnBudget : undefined,
    lowConfidenceAction:
      typeof detail.lowConfidenceAction === 'string' ? detail.lowConfidenceAction : undefined,
    recommendedAgents: Array.isArray(detail.recommendedAgents)
      ? detail.recommendedAgents.filter((item): item is string => typeof item === 'string')
      : undefined,
    approvals: Array.isArray(detail.requiredApprovals)
      ? detail.requiredApprovals.filter((item): item is string => typeof item === 'string')
      : undefined,
  };
}

function confidenceLabel(decision: string | undefined): string {
  if (decision === 'single_agent') return '단일 실행';
  if (decision === 'execute_with_review') return '리뷰 포함';
  if (decision === 'request_context') return '컨텍스트 필요';
  if (decision === 'spawn_agents') return 'Agent 추가';
  if (decision === 'request_approval') return '승인 필요';
  if (decision === 'stop') return '중단';
  return decision ?? '';
}

function lowConfidenceActionLabel(action: string | undefined): string {
  if (action === 'request_context') return '추가 컨텍스트 요청';
  if (action === 'add_review_agent') return 'Review Agent 추가';
  if (action === 'request_approval') return '사용자 승인 요청';
  if (action === 'stop') return '실행 중단';
  return '';
}

function routingDecisionFromTrace(trace: RunTraceEventDto | undefined): {
  route?: string;
  runtimeRoute?: string;
  summary: string;
  contract?: AgentWorkflowRouteContractDto;
  routingContextSummary?: {
    agentCount: number;
    topologyCount: number;
    toolCount: number;
    qualitySignalCount: number;
    contextRefKinds: readonly string[];
    activeTaskStatus?: string;
  };
} | null {
  if (!trace?.detail || typeof trace.detail !== 'object') return null;
  const detail = trace.detail as {
    route?: unknown;
    runtimeRoute?: unknown;
    routeContract?: unknown;
    routingContextSummary?: unknown;
  };
  const contract =
    detail.routeContract && typeof detail.routeContract === 'object'
      ? (detail.routeContract as AgentWorkflowRouteContractDto)
      : undefined;
  const routingContextSummary =
    detail.routingContextSummary && typeof detail.routingContextSummary === 'object'
      ? (detail.routingContextSummary as {
          agentCount: number;
          topologyCount: number;
          toolCount: number;
          qualitySignalCount: number;
          contextRefKinds: readonly string[];
          activeTaskStatus?: string;
        })
      : undefined;
  return {
    route: typeof detail.route === 'string' ? detail.route : contract?.routeKind,
    runtimeRoute: typeof detail.runtimeRoute === 'string' ? detail.runtimeRoute : undefined,
    summary: trace.summary,
    contract,
    routingContextSummary,
  };
}

function RoutingDecisionInspector({ trace }: { trace?: RunTraceEventDto }) {
  const decision = routingDecisionFromTrace(trace);
  if (!decision) {
    return (
      <div className={styles.runtimeFlowHandoffBox}>
        <span>Routing Decision</span>
        <strong>아직 라우팅 trace가 없습니다.</strong>
        <p>요청이 시작되면 route contract와 policy adjustment가 이곳에 표시됩니다.</p>
      </div>
    );
  }
  const contract = decision.contract;
  const selectedAgents = contract?.selectedAgents ?? [];
  const missingKinds = contract?.contextPlan.missingKinds ?? [];
  const policyRules = contract?.trace.policyRuleIds ?? [];
  return (
    <div className={styles.runtimeFlowHandoffBox}>
      <span>Routing Decision</span>
      <strong>
        {[decision.route, contract?.topology].filter(Boolean).join(' · ') || decision.summary}
      </strong>
      <em>
        {[
          contract?.trace.classifier,
          contract?.modelSelection.tier ? `model ${contract.modelSelection.tier}` : undefined,
          decision.runtimeRoute && decision.runtimeRoute !== decision.route
            ? `runtime ${decision.runtimeRoute}`
            : undefined,
        ]
          .filter(Boolean)
          .join(' · ')}
      </em>
      {contract?.trace.reasoning && <p>{trimText(contract.trace.reasoning, 180)}</p>}
      <div className={styles.runtimeFlowPills}>
        {selectedAgents.length > 0 ? (
          selectedAgents.map(agent => (
            <span key={agent.agentId} title={agent.reason}>
              {agent.agentId}
            </span>
          ))
        ) : (
          <span>runtime-dynamic</span>
        )}
      </div>
      <small>
        {[
          `context ${contract?.contextPlan.requiredKinds.length ?? 0}/${missingKinds.length} missing`,
          `policy ${policyRules.length}`,
          decision.routingContextSummary
            ? `agents ${decision.routingContextSummary.agentCount}`
            : undefined,
          decision.routingContextSummary
            ? `tools ${decision.routingContextSummary.toolCount}`
            : undefined,
        ]
          .filter(Boolean)
          .join(' · ')}
      </small>
    </div>
  );
}

function RoutingRecommendationSummary({ quality }: { quality?: RunStatusSnapshotDto['quality'] }) {
  const settleRoutingRecommendation = useChatRuntimeStore(s => s.settleRoutingRecommendation);
  const routeSummaries = (quality?.profiles ?? []).flatMap(profile => profile.routeSummaries);
  const routeRecommendations = (quality?.profiles ?? []).flatMap(
    profile => profile.routeRecommendations,
  );
  const reloadRequests = quality?.handoffReloadRequests ?? [];
  const proposals = (quality?.profiles ?? []).flatMap(profile =>
    profile.pendingProposals.map(proposal => ({
      ...proposal,
      declarationId: profile.declarationId,
    })),
  );
  if (
    !quality ||
    (routeSummaries.length === 0 &&
      proposals.length === 0 &&
      routeRecommendations.length === 0 &&
      reloadRequests.length === 0)
  )
    return null;
  return (
    <div className={styles.runtimeFlowMiniSection}>
      <span>Routing Recommendations</span>
      {reloadRequests.slice(0, 3).map(request => (
        <div key={request.id} className={styles.runtimeFlowStackItem}>
          <span>handoff reload · {request.severity}</span>
          <strong>{request.reason}</strong>
          <p>{trimText(request.summary, 150)}</p>
          <small>
            {[
              request.missingEvidence.length
                ? `missing ${request.missingEvidence.join(', ')}`
                : undefined,
              request.reloadPlan.requiredContextKinds.length
                ? `reload ${request.reloadPlan.requiredContextKinds.join(', ')}`
                : undefined,
              request.reloadPlan.excludeRefs.length
                ? `exclude ${request.reloadPlan.excludeRefs.length}`
                : undefined,
              request.reloadPlan.requireOperatorReview ? 'operator review' : undefined,
            ]
              .filter(Boolean)
              .join(' · ')}
          </small>
        </div>
      ))}
      {routeRecommendations.slice(0, 3).map(recommendation => (
        <div key={recommendation.id} className={styles.runtimeFlowStackItem}>
          <span>{recommendation.targetKind}</span>
          <strong>
            {percentageLabel(recommendation.confidence)} · {recommendation.scope}
          </strong>
          <p>{trimText(recommendation.rationale, 150)}</p>
          {settleRoutingRecommendation && (
            <div className={styles.runtimeFlowInlineActions}>
              <button
                type="button"
                onClick={() => settleRoutingRecommendation(recommendation.id, 'accepted')}
              >
                수락
              </button>
              <button
                type="button"
                onClick={() => settleRoutingRecommendation(recommendation.id, 'dismissed')}
              >
                무시
              </button>
            </div>
          )}
        </div>
      ))}
      {routeSummaries.slice(0, 3).map(summary => (
        <div
          key={`${summary.routeKind}-${summary.topology ?? 'topology'}`}
          className={styles.runtimeFlowStackItem}
        >
          <span>{summary.routeKind}</span>
          <strong>
            {[summary.topology, summary.classifier, `${summary.observationCount} runs`]
              .filter(Boolean)
              .join(' · ')}
          </strong>
          <p>
            {[
              summary.completedCount ? `완료 ${summary.completedCount}` : undefined,
              summary.errorCount ? `오류 ${summary.errorCount}` : undefined,
              summary.approvalRequiredCount ? `승인 ${summary.approvalRequiredCount}` : undefined,
              summary.missingContextCount
                ? `컨텍스트 부족 ${summary.missingContextCount}`
                : undefined,
              summary.policyAdjustmentCount
                ? `정책 조정 ${summary.policyAdjustmentCount}`
                : undefined,
            ]
              .filter(Boolean)
              .join(' · ') || 'route observation recorded'}
          </p>
        </div>
      ))}
      {proposals.slice(0, 3).map(proposal => (
        <div key={proposal.id} className={styles.runtimeFlowStackItem}>
          <span>{proposal.targetKind}</span>
          <strong>
            {percentageLabel(proposal.confidence)} · {proposal.declarationId}
          </strong>
          {proposal.rationale && <p>{trimText(proposal.rationale, 150)}</p>}
        </div>
      ))}
    </div>
  );
}

function RuntimeProfileSummary({
  node,
  manifest,
  traces,
  routingTrace,
  quality,
}: {
  node?: DynamicWorkflowNode;
  manifest?: RuntimeManifestSnapshotDto;
  traces: RunTraceEventDto[];
  routingTrace?: RunTraceEventDto;
  quality?: RunStatusSnapshotDto['quality'];
}) {
  const status = node ? runtimeStatusMeta(node.status) : null;
  const contextCount = (manifest?.loadedContext?.length ?? 0) || (node?.instruction ? 1 : 0);
  const confidence = confidenceDetailFromTrace(
    [...traces].reverse().find(trace => trace.type === 'confidence'),
  );
  return (
    <aside className={styles.runtimeFlowSide}>
      <div className={styles.runtimeFlowPanelTitle}>Agent Profile Summary</div>
      {!node ? (
        <p className={styles.runtimeFlowMuted}>
          실행 중인 sub-agent를 선택하면 로드된 런타임 컨텍스트가 표시됩니다.
        </p>
      ) : (
        <>
          <RoutingDecisionInspector trace={routingTrace} />
          <div
            className={styles.runtimeFlowAgentCard}
            data-running={node.isActive ? 'true' : 'false'}
          >
            <div className={styles.runtimeFlowAgentInitial}>
              {(node.label || 'AG').slice(0, 2).toUpperCase()}
            </div>
            <div className={styles.runtimeFlowAgentBody}>
              <strong>{node.label}</strong>
              <span>{trimText(node.purpose, 86)}</span>
            </div>
          </div>
          <RuntimeMetaRow label="상태" value={status?.label} />
          <RuntimeMetaRow
            label="모델"
            value={[node.providerId, node.model].filter(Boolean).join(' · ')}
          />
          <RuntimeMetaRow
            label="팀/프로젝트"
            value={[manifest?.agentProfile?.activeTeamId, manifest?.agentProfile?.activeProjectId]
              .filter(Boolean)
              .join(' / ')}
          />
          <RuntimeMetaRow
            label="담당 범주"
            value={manifest?.agentProfile?.assignedWorkAreaIds.join(', ')}
          />
          <RuntimeMetaRow label="로드 컨텍스트" value={`${contextCount}개`} />
          <RuntimeMetaRow label="최근 이벤트" value={`${traces.length}개`} />
          {confidence?.score != null && (
            <RuntimeMetaRow
              label="실행 신뢰도"
              value={[
                `${Math.round(confidence.score * 100)}%`,
                confidence.threshold != null
                  ? `기준 ${Math.round(confidence.threshold * 100)}%`
                  : '',
                confidenceLabel(confidence.decision),
              ]
                .filter(Boolean)
                .join(' · ')}
            />
          )}
          {confidence?.spawnBudget != null && (
            <RuntimeMetaRow label="Spawn Budget" value={`${confidence.spawnBudget}개`} />
          )}
          {confidence?.lowConfidenceAction && (
            <RuntimeMetaRow
              label="낮은 신뢰도 처리"
              value={lowConfidenceActionLabel(confidence.lowConfidenceAction)}
            />
          )}
          {(confidence?.recommendedAgents?.length ?? 0) > 0 && (
            <RuntimeMetaRow label="추천 Agent" value={confidence!.recommendedAgents!.join(', ')} />
          )}
          {(confidence?.approvals?.length ?? 0) > 0 && (
            <RuntimeMetaRow label="승인 게이트" value={confidence!.approvals!.join(', ')} />
          )}

          <RoutingRecommendationSummary quality={quality} />

          {(manifest?.skills.length ?? 0) > 0 && (
            <div className={styles.runtimeFlowMiniSection}>
              <span>Skills</span>
              <div className={styles.runtimeFlowPills}>
                {manifest!.skills.map(skill => (
                  <span
                    key={`${skill.source}-${skill.name}`}
                    title={skill.description || skill.path}
                  >
                    {skill.name}
                  </span>
                ))}
              </div>
            </div>
          )}
          {(manifest?.mcps.length ?? 0) > 0 && (
            <div className={styles.runtimeFlowMiniSection}>
              <span>MCP</span>
              <div className={styles.runtimeFlowPills}>
                {manifest!.mcps.map(mcp => (
                  <span
                    key={`${mcp.transport ?? 'mcp'}-${mcp.name}`}
                    title={mcp.description || mcp.command}
                  >
                    {mcp.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </aside>
  );
}

function RuntimeContextStack({
  node,
  manifest,
  traces,
}: {
  node?: DynamicWorkflowNode;
  manifest?: RuntimeManifestSnapshotDto;
  traces: RunTraceEventDto[];
}) {
  return (
    <aside className={styles.runtimeFlowContext}>
      <div className={styles.runtimeFlowPanelTitle}>Context Stack</div>
      {!node ? (
        <p className={styles.runtimeFlowMuted}>
          노드를 선택하면 handoff 지침과 실제 로드된 컨텍스트가 표시됩니다.
        </p>
      ) : (
        <>
          {manifest?.handoff && (
            <div className={styles.runtimeFlowHandoffBox}>
              <span>Handoff</span>
              <strong>
                {manifest.handoff.fromAgentId ?? 'agent'} →{' '}
                {manifest.handoff.toAgentId ?? node.label}
              </strong>
              {manifest.handoff.trigger && <em>trigger · {manifest.handoff.trigger}</em>}
              {manifest.handoff.context && <p>{manifest.handoff.context}</p>}
              {manifest.handoff.policy && (
                <small>
                  wait {manifest.handoff.policy.maxSessionWait ?? 'default'}
                  {' · '}coordination {manifest.handoff.policy.maxCoordination ?? 'default'}
                </small>
              )}
            </div>
          )}
          {manifest?.handoffPackage && (
            <div className={styles.runtimeFlowHandoffBox}>
              <span>Handoff Package</span>
              <strong>{manifest.handoffPackage.status}</strong>
              {manifest.handoffPackage.continuationStateId && (
                <em>continuation · {manifest.handoffPackage.continuationStateId}</em>
              )}
              {manifest.handoffPackage.diagnosis?.currentUnderstanding && (
                <p>{trimText(manifest.handoffPackage.diagnosis.currentUnderstanding, 180)}</p>
              )}
              <small>
                reusable {manifest.handoffPackage.context?.reusable?.length ?? 0}
                {' · '}stale/excluded {manifest.handoffPackage.context?.neverPropagate?.length ?? 0}
                {' · '}next {manifest.handoffPackage.summary.next.length}
              </small>
            </div>
          )}

          <div className={styles.runtimeFlowStackList}>
            {(manifest?.loadedContext ?? []).map((item, index) => (
              <div
                key={`${item.kind}-${item.label}-${index}`}
                className={styles.runtimeFlowStackItem}
              >
                <span>{item.kind.replace(/_/g, ' ')}</span>
                <strong title={item.path ?? item.label}>{item.label}</strong>
                {item.path && <em>{item.path}</em>}
                {item.excerpt && <p>{trimText(item.excerpt, 140)}</p>}
              </div>
            ))}
            {(manifest?.loadedContext?.length ?? 0) === 0 && (
              <div className={styles.runtimeFlowStackItem}>
                <span>instruction</span>
                <strong>{trimText(node.instruction, 72) || '런타임 지시'}</strong>
                <p>{trimText(node.instruction, 180)}</p>
              </div>
            )}
          </div>

          {traces.length > 0 && (
            <div className={styles.runtimeFlowTimeline}>
              <span>Live Timeline</span>
              {traces.slice(-5).map(trace => (
                <RuntimeTraceItem key={trace.id} event={traceToStepEvent(trace)} />
              ))}
            </div>
          )}
        </>
      )}
    </aside>
  );
}

// FLOW 탭은 AI 미션 워크플로와 동일한 selectDynamicWorkflow 데이터를 공유한다.
// 기존 stepCard UI 포맷은 유지하고 데이터 소스만 통일한다.
function RuntimeWorkflowNodes() {
  const subAgentRuns = useChatRuntimeStore(s => s.subAgentRuns);
  const orchestratorRuns = useChatRuntimeStore(s => s.orchestratorRuns);
  const fadingRunIds = useChatRuntimeStore(s => s.fadingRunIds);
  const runTraceEvents = useChatRuntimeStore(s => s.runTraceEvents);
  const manifestSnapshots = useChatRuntimeStore(s => s.manifestSnapshots);
  const qualitySnapshot = useChatRuntimeStore(s => s.qualitySnapshot);
  const harnessFlows = usePresetStore(s => s.harnessFlows);
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);

  const flowsById = useMemo(
    () => new Map(harnessFlows.map(flow => [flow.id, flow])),
    [harnessFlows],
  );

  const dynamicWorkflow = useMemo(
    () => selectDynamicWorkflow({ subAgentRuns, orchestratorRuns, fadingRunIds }),
    [subAgentRuns, orchestratorRuns, fadingRunIds],
  );

  if (!dynamicWorkflow.hasActivity) return null;

  const selectedNode =
    dynamicWorkflow.nodes.find(node => node.id === selectedRunId) ??
    dynamicWorkflow.nodes.find(node => node.isActive) ??
    dynamicWorkflow.nodes[0];
  const selectedRun = selectedNode ? subAgentRuns[selectedNode.id] : undefined;
  const selectedManifest = selectedRun?.manifestSnapshotId
    ? manifestSnapshots[selectedRun.manifestSnapshotId]
    : undefined;
  const selectedTraces = selectedNode ? (runTraceEvents[selectedNode.id] ?? []) : [];
  const selectedRoutingTrace = selectedNode
    ? [...(runTraceEvents[selectedNode.orchestratorRunId] ?? [])]
        .reverse()
        .find(trace => trace.type === 'routing_decision')
    : undefined;

  return (
    <div className={styles.runtimeFlowBoard}>
      <RuntimeProfileSummary
        node={selectedNode}
        manifest={selectedManifest}
        traces={selectedTraces}
        routingTrace={selectedRoutingTrace}
        quality={qualitySnapshot}
      />

      <section className={styles.runtimeFlowMain}>
        {dynamicWorkflow.groups.map(group => (
          <div key={group.orchestrator.id} className={styles.runtimeFlowGroup}>
            <div className={styles.runtimeFlowGroupHeader}>
              <span>Orchestrator Runtime</span>
              <strong title={group.orchestrator.userInstruction}>
                {trimText(group.orchestrator.userInstruction, 96)}
              </strong>
            </div>

            {(group.orchestrator.boundFlowIds ?? []).length > 0 && (
              <div className={styles.runtimeFlowChips}>
                {(group.orchestrator.boundFlowIds ?? []).map(flowId => (
                  <span
                    key={flowId}
                    data-dynamic={flowId === 'orchestrator-dynamic' ? 'true' : 'false'}
                    title={flowId}
                  >
                    {flowLabel(flowId, flowsById)}
                  </span>
                ))}
              </div>
            )}

            <div className={styles.runtimeFlowNodeList}>
              {group.nodes.map(node => {
                const meta = runtimeStatusMeta(node.status);
                const traces = runTraceEvents[node.id] ?? [];
                const isSelected = node.id === selectedNode?.id;
                return (
                  <button
                    key={node.id}
                    type="button"
                    className={styles.runtimeFlowNodeButton}
                    data-active={isSelected ? 'true' : 'false'}
                    data-running={node.isActive ? 'true' : 'false'}
                    data-fading={node.isFading ? 'true' : 'false'}
                    onClick={() => setSelectedRunId(node.id)}
                  >
                    <span className={styles.runtimeFlowNodeTop}>
                      <strong>{node.label}</strong>
                      <em style={{ color: meta.color }}>{meta.label}</em>
                    </span>
                    <span className={styles.runtimeFlowNodePurpose}>
                      {trimText(node.purpose, 116)}
                    </span>
                    <span className={styles.runtimeFlowNodeMeta}>
                      {[node.providerId, node.model].filter(Boolean).join(' · ') || 'model pending'}
                      {traces.length > 0 ? ` · ${traces.length} events` : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </section>

      <RuntimeContextStack
        node={selectedNode}
        manifest={selectedManifest}
        traces={selectedTraces}
      />
    </div>
  );
}

// ── WorkflowAgentPanel ────────────────────────────────────────────────────────

export function WorkflowAgentPanel() {
  const selectedMissionId = useWorkspaceMissionUiStore(s => s.selectedMissionId);

  const {
    generationStatus,
    retryAttempt,
    maxRetries,
    generationError,
    retryGeneration,
    workflowSteps,
    validationResult,
    goalStatusMap,
    workflowPlan,
  } = useWorkflowStore();

  // Orchestrator 런타임 활동이 있으면 프리셋 워크플로 생성 상태와 무관하게
  // AI 미션 워크플로와 동일한 런타임 노드를 먼저 보여준다.
  const subAgentRuns = useChatRuntimeStore(s => s.subAgentRuns);
  const orchestratorRuns = useChatRuntimeStore(s => s.orchestratorRuns);
  const fadingRunIds = useChatRuntimeStore(s => s.fadingRunIds);
  const hasRuntimeActivity = useMemo(
    () => selectDynamicWorkflow({ subAgentRuns, orchestratorRuns, fadingRunIds }).hasActivity,
    [subAgentRuns, orchestratorRuns, fadingRunIds],
  );

  if (!selectedMissionId) {
    return (
      <LayoutPlaceholder
        slotId="workflow-agent"
        title="Workflow Agent"
        description="미션을 선택하면 워크플로가 자동으로 생성됩니다"
        variant="timeline"
        icon="activity"
      />
    );
  }

  // 런타임 작업이 진행 중이면 생성 배너 대신 런타임 노드를 노출
  if (hasRuntimeActivity && generationStatus !== 'ready') {
    return (
      <div className={styles.flowPanel}>
        <RuntimeWorkflowNodes />
      </div>
    );
  }

  if (generationStatus === 'idle') {
    return <WorkflowGeneratingBanner label="워크플로 준비 중…" />;
  }
  if (generationStatus === 'generating') {
    return <WorkflowGeneratingBanner label="워크플로 생성 중…" />;
  }
  if (generationStatus === 'retrying') {
    return (
      <WorkflowGeneratingBanner
        label={`재시도 중 (${retryAttempt}/${maxRetries})…`}
        subLabel="AI가 응답하지 않아 재시도합니다."
      />
    );
  }
  if (generationStatus === 'error') {
    return <WorkflowErrorBanner message={generationError} onRetry={retryGeneration} />;
  }

  // generationStatus === 'ready'
  if (validationResult?.blockedSteps.length) {
    return <WorkflowBlockedBanner validationResult={validationResult} />;
  }

  if (workflowSteps.length === 0) {
    return (
      <div
        className={styles.flowPanel}
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          padding: '48px 24px',
        }}
      >
        <RuntimeWorkflowNodes />
        <div style={{ fontSize: 13, color: 'var(--fg-subtle)' }}>워크플로 단계가 없습니다.</div>
      </div>
    );
  }

  const confidence = workflowPlan?.confidence;
  const source = workflowPlan?.source;

  return (
    <div className={styles.flowPanel}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 4,
        }}
      >
        <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--fg-subtle)' }}>
          {workflowSteps.length}개 단계
        </span>
        {confidence != null && (
          <span
            style={{ fontSize: 10.5, color: confidence >= 0.8 ? 'var(--success)' : 'var(--warn)' }}
          >
            신뢰도 {Math.round(confidence * 100)}%{source === 'fallback' && ' · 폴백'}
          </span>
        )}
      </div>

      <RuntimeWorkflowNodes />

      <div className={styles.stepGrid}>
        {workflowSteps.map((step, idx) => (
          <MergedStepCard
            key={step.goalId}
            step={step}
            stepIndex={idx + 1}
            goalStatus={goalStatusMap[step.goalId]}
          />
        ))}
      </div>

      {validationResult && validationResult.warnings.length > 0 && (
        <div style={{ marginTop: 4, display: 'flex', flexDirection: 'column', gap: 3 }}>
          {validationResult.warnings.map((w, i) => (
            <div key={i} style={{ fontSize: 11, color: 'var(--warn)' }}>
              주의 · {w.message}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
