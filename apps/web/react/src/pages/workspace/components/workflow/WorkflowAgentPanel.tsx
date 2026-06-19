import { useWorkflowStore } from '@/stores/useWorkflowStore';
import type { GoalStatus } from '@/stores/useWorkflowStore';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { LayoutPlaceholder } from '@/features/display/ui';
import type { MergedWorkflowStep } from '@collab/service-team';
import type { WorkflowValidationResult } from '@/application/workflows/workflow-validator';
import styles from '@/pages/workspace/workspace.module.css';

// ── Role / status metadata ─────────────────────────────────────────────────────

const ROLE_META: Record<string, { label: string; icon: string; color: string }> = {
  plan:   { label: 'Plan',   icon: '📋', color: '#6366f1' },
  design: { label: 'Design', icon: '🎨', color: '#B5489E' },
  front:  { label: 'Front',  icon: '💻', color: '#10b981' },
  back:   { label: 'Back',   icon: '⚙️',  color: '#10b981' },
  data:   { label: 'Data',   icon: '📊', color: '#3BB371' },
  devops: { label: 'DevOps', icon: '🚀', color: '#f59e0b' },
  review: { label: 'Review', icon: '✓',  color: '#f59e0b' },
  doc:    { label: 'Doc',    icon: '📝', color: '#6366f1' },
};

const VALIDATION_META: Record<string, { label: string; color: string }> = {
  approved:          { label: '실행 가능', color: 'var(--success)'  },
  approval_required: { label: '승인 필요', color: 'var(--warn)'     },
  blocked:           { label: '차단됨',    color: 'var(--danger)'   },
};

const TRIGGER_LABEL: Record<string, string> = {
  always:            '즉시',
  upstream_complete: '선행 완료 후',
  approval_required: '승인 후',
};

const GOAL_STATUS_META: Partial<Record<GoalStatus, { label: string; color: string }>> = {
  executing:        { label: '실행 중',  color: 'var(--primary)' },
  waiting_approval: { label: '승인 대기', color: 'var(--warn)'   },
  fulfilled:        { label: '완료',     color: 'var(--success)' },
  rejected:         { label: '거부',     color: 'var(--danger)'  },
};

// ── Generation state banners ──────────────────────────────────────────────────

function WorkflowGeneratingBanner({ label, subLabel }: { label: string; subLabel?: string }) {
  return (
    <div className={styles.flowPanel} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '48px 24px' }}>
      <div style={{ fontSize: 22 }}>⏳</div>
      <div style={{ fontWeight: 700, color: 'var(--fg)', fontSize: 14 }}>{label}</div>
      {subLabel && <div style={{ fontSize: 12, color: 'var(--fg-subtle)' }}>{subLabel}</div>}
    </div>
  );
}

function WorkflowErrorBanner({ message, onRetry }: { message: string | null; onRetry: () => void }) {
  return (
    <div className={styles.flowPanel} style={{ padding: '24px' }}>
      <div style={{ background: 'var(--bg-elev-2)', border: '1px solid var(--danger)', borderRadius: 10, padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
          <span style={{ fontSize: 18 }}>⚠</span>
          <div>
            <div style={{ fontWeight: 700, color: 'var(--danger)', fontSize: 13 }}>워크플로를 생성하지 못했습니다.</div>
            {message && <div style={{ fontSize: 12, color: 'var(--fg-subtle)', marginTop: 4 }}>{message}</div>}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
          <button
            type="button"
            onClick={onRetry}
            style={{ flex: 1, padding: '6px 12px', borderRadius: 6, background: 'var(--primary)', color: '#fff', border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}
          >
            다시 시도
          </button>
          <button
            type="button"
            onClick={() => { window.location.href = '/preset'; }}
            style={{ flex: 1, padding: '6px 12px', borderRadius: 6, background: 'var(--bg-elev-1)', color: 'var(--fg)', border: '1px solid var(--border)', cursor: 'pointer', fontSize: 12 }}
          >
            Preset 설정으로 이동
          </button>
        </div>
      </div>
    </div>
  );
}

// ── WorkflowBlockedBanner ─────────────────────────────────────────────────────

function WorkflowBlockedBanner({ validationResult }: { validationResult: WorkflowValidationResult }) {
  return (
    <div className={styles.flowPanel} style={{ padding: '24px' }}>
      <div style={{ background: 'var(--bg-elev-2)', border: '1px solid var(--danger)', borderRadius: 10, padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
          <span style={{ fontSize: 18 }}>🚫</span>
          <div>
            <div style={{ fontWeight: 700, color: 'var(--danger)', fontSize: 13 }}>워크플로에 차단된 단계가 있습니다.</div>
            <div style={{ fontSize: 12, color: 'var(--fg-subtle)', marginTop: 2 }}>Preset 설정을 확인한 뒤 다시 시도해 주세요.</div>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {validationResult.blockedSteps.map(step => {
            const meta = ROLE_META[step.agentRole] ?? { label: step.agentRole, icon: '🤖', color: 'var(--fg)' };
            return (
              <div
                key={step.goalId}
                style={{ display: 'flex', gap: 8, alignItems: 'flex-start', padding: '6px 0', borderTop: '1px solid var(--border)' }}
              >
                <span style={{ color: 'var(--danger)', fontSize: 12, flexShrink: 0, marginTop: 1 }}>✕</span>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--fg)' }}>{step.goalTitle}</div>
                  <div style={{ fontSize: 11, color: 'var(--fg-subtle)', marginTop: 1 }}>
                    <span style={{ color: meta.color }}>{meta.icon} {meta.label}</span>
                    {' · '}{step.agentId}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        {validationResult.warnings.length > 0 && (
          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 8, display: 'flex', flexDirection: 'column', gap: 3 }}>
            {validationResult.warnings.map((w, i) => (
              <div key={i} style={{ fontSize: 11, color: 'var(--warn)' }}>⚠ {w.message}</div>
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
  const meta       = ROLE_META[step.agentRole] ?? { label: step.agentRole, icon: '🤖', color: 'var(--primary)' };
  const validation = VALIDATION_META[step.validationStatus] ?? VALIDATION_META.approved;
  const execMeta   = goalStatus ? GOAL_STATUS_META[goalStatus] : null;

  const isExecuting         = goalStatus === 'executing';
  const isFulfilled         = goalStatus === 'fulfilled';
  const isApprovalRequired  = step.validationStatus === 'approval_required';
  const isBlocked           = step.validationStatus === 'blocked';

  let cardClass = styles.stepCard;
  if (isExecuting)             cardClass += ' ' + styles.stepCardActive;
  else if (isFulfilled)        cardClass += ' ' + styles.stepCardDone;
  else if (isApprovalRequired) cardClass += ' ' + styles.stepCardWarn;

  const badgeColor = execMeta?.color ?? (isBlocked ? 'var(--danger)' : validation.color);
  const badgeLabel = execMeta?.label ?? (isBlocked ? '차단됨' : validation.label);

  return (
    <div
      className={cardClass}
      style={isBlocked ? { borderColor: 'var(--danger)', background: 'rgba(220,38,38,0.04)' } : undefined}
    >
      <div className={styles.stepCardTop}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
          <span style={{
            width: 18, height: 18, borderRadius: 5,
            background: meta.color + '22', color: meta.color,
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 10, fontWeight: 800, flexShrink: 0,
          }}>
            {stepIndex}
          </span>
          <span className={styles.stepCardLabel}>{step.goalTitle}</span>
        </div>
        <span style={{
          fontSize: 9.5, fontWeight: 800,
          color: badgeColor,
          background: badgeColor + '18',
          borderRadius: 4, padding: '1px 5px', flexShrink: 0,
          whiteSpace: 'nowrap',
        }}>
          {badgeLabel}
        </span>
      </div>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: 10.5, color: 'var(--fg-subtle)' }}>
        <span style={{ color: meta.color, fontWeight: 700 }}>
          {meta.icon} {meta.label}
        </span>
        <span>
          {step.model}
          {step.isModelOverridden && <span style={{ color: 'var(--warn)', marginLeft: 2 }}>✱</span>}
        </span>
        <span>{TRIGGER_LABEL[step.trigger] ?? step.trigger}</span>
        {step.parallelWith.length > 0 && (
          <span style={{ color: '#3b82f6' }}>∥ 병렬</span>
        )}
        {step.requiresApproval && goalStatus !== 'fulfilled' && (
          <span style={{ color: 'var(--warn)' }}>👤 승인</span>
        )}
      </div>
    </div>
  );
}

// ── WorkflowAgentPanel ────────────────────────────────────────────────────────

export function WorkflowAgentPanel() {
  const selectedMissionId = useProjectWorkspaceStore(s => s.selectedMissionId);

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
      <div className={styles.flowPanel} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '48px 24px' }}>
        <div style={{ fontSize: 20 }}>📭</div>
        <div style={{ fontSize: 13, color: 'var(--fg-subtle)' }}>워크플로 단계가 없습니다.</div>
      </div>
    );
  }

  const confidence = workflowPlan?.confidence;
  const source     = workflowPlan?.source;

  return (
    <div className={styles.flowPanel} style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: 8, overflowY: 'auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--fg-subtle)' }}>
          {workflowSteps.length}개 단계
        </span>
        {confidence != null && (
          <span style={{ fontSize: 10.5, color: confidence >= 0.8 ? 'var(--success)' : 'var(--warn)' }}>
            신뢰도 {Math.round(confidence * 100)}%
            {source === 'fallback' && ' · 폴백'}
          </span>
        )}
      </div>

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
            <div key={i} style={{ fontSize: 11, color: 'var(--warn)' }}>⚠ {w.message}</div>
          ))}
        </div>
      )}
    </div>
  );
}
