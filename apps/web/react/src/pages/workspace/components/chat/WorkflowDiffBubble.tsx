import type { WorkflowModification } from '@/application/workflows/workflow-modification';
import type { MergedWorkflowStep } from '@collab/app-admin';
import styles from '@/pages/workspace/workspace.module.css';

// ── Human-readable description of a modification ─────────────────────────────

function describeModification(mod: WorkflowModification): string {
  switch (mod.kind) {
    case 'reorder':
      return `"${mod.goalId}" 단계를 ${mod.newIndex + 1}번째 위치로 이동`;
    case 'set_parallel':
      return `"${mod.goalId1}"와 "${mod.goalId2}" 단계를 병렬 실행으로 변경`;
    case 'unset_parallel':
      return `"${mod.goalId}" 단계의 병렬 실행 해제`;
    case 'toggle_approval':
      return mod.requiresApproval
        ? `"${mod.goalId}" 단계에 승인 요구 추가`
        : `"${mod.goalId}" 단계의 승인 요구 제거`;
    case 'change_agent':
      return `"${mod.goalId}" 단계의 담당 에이전트를 "${mod.newAgentId}"로 변경`;
    case 'append_instruction':
      return `"${mod.goalId}" 단계에 지시 추가: ${mod.text.slice(0, 60)}${mod.text.length > 60 ? '…' : ''}`;
    case 'change_model':
      return `"${mod.goalId}" 단계의 모델을 "${mod.model}"로 변경`;
    case 'remove_step':
      return `"${mod.goalId}" 단계 제거`;
  }
}

// ── Compact step list (before/after) ─────────────────────────────────────────

interface StepRowProps {
  step: MergedWorkflowStep;
  highlight: 'changed' | 'removed' | 'added' | 'none';
}

function StepRow({ step, highlight }: StepRowProps) {
  const color =
    highlight === 'changed'
      ? 'var(--warn)'
      : highlight === 'removed'
        ? 'var(--danger)'
        : highlight === 'added'
          ? 'var(--success)'
          : 'var(--fg-subtle)';

  const prefix =
    highlight === 'removed'
      ? '−'
      : highlight === 'added'
        ? '+'
        : highlight === 'changed'
          ? '~'
          : ' ';

  return (
    <div style={{ display: 'flex', gap: 6, alignItems: 'baseline', fontSize: 12, color }}>
      <span style={{ fontFamily: 'monospace', width: 10, flexShrink: 0 }}>{prefix}</span>
      <span style={{ fontWeight: 600 }}>{step.agentRole}</span>
      <span
        style={{
          color: 'var(--fg-subtle)',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {step.goalTitle}
      </span>
      {step.model && (
        <span style={{ marginLeft: 'auto', fontSize: 10, color: 'var(--fg-muted)', flexShrink: 0 }}>
          {step.model}
        </span>
      )}
    </div>
  );
}

function computeHighlights(
  before: MergedWorkflowStep[],
  after: MergedWorkflowStep[],
  mod: WorkflowModification,
): Map<string, 'changed' | 'removed' | 'added' | 'none'> {
  const map = new Map<string, 'changed' | 'removed' | 'added' | 'none'>();

  for (const s of after) {
    const prev = before.find(b => b.goalId === s.goalId);
    if (!prev) {
      map.set(s.goalId, 'added');
    } else if (
      prev.agentId !== s.agentId ||
      prev.model !== s.model ||
      prev.requiresApproval !== s.requiresApproval ||
      prev.systemPrompt !== s.systemPrompt ||
      JSON.stringify(prev.parallelWith) !== JSON.stringify(s.parallelWith) ||
      before.indexOf(prev) !== after.indexOf(s)
    ) {
      map.set(s.goalId, 'changed');
    } else {
      map.set(s.goalId, 'none');
    }
  }

  // Flag removed steps (from before but not in after)
  for (const s of before) {
    if (!after.find(a => a.goalId === s.goalId)) {
      map.set(s.goalId, 'removed');
    }
  }

  // If the kind is 'remove_step', mark the removed goalId explicitly
  if (mod.kind === 'remove_step') map.set(mod.goalId, 'removed');

  return map;
}

// ── Main component ────────────────────────────────────────────────────────────

export interface WorkflowDiffBubbleProps {
  modification: WorkflowModification;
  beforeSteps: MergedWorkflowStep[];
  previewSteps: MergedWorkflowStep[];
  onConfirm: () => void;
  onReject: () => void;
}

export function WorkflowDiffBubble({
  modification,
  beforeSteps,
  previewSteps,
  onConfirm,
  onReject,
}: WorkflowDiffBubbleProps) {
  const highlights = computeHighlights(beforeSteps, previewSteps, modification);

  // Build merged display list: previewSteps + removed steps from before
  const removedSteps = beforeSteps.filter(s => !previewSteps.find(p => p.goalId === s.goalId));
  const displaySteps: MergedWorkflowStep[] = [];

  for (const step of previewSteps) {
    const removedBefore = removedSteps.find(r => {
      const prevIdx = beforeSteps.indexOf(r);
      const currIdx = beforeSteps.indexOf(beforeSteps.find(b => b.goalId === step.goalId)!);
      return prevIdx < currIdx;
    });
    if (removedBefore && !displaySteps.find(d => d.goalId === removedBefore.goalId)) {
      displaySteps.push(removedBefore);
    }
    displaySteps.push(step);
  }
  for (const r of removedSteps) {
    if (!displaySteps.find(d => d.goalId === r.goalId)) displaySteps.push(r);
  }

  return (
    <div className={styles.chatMsgRow} style={{ alignItems: 'flex-start' }}>
      <div
        className={styles.chatAvatarSmall}
        style={{
          background: 'var(--warn-soft, #fef3c7)',
          color: 'var(--warn)',
          border: '1.5px solid var(--warn)',
          marginTop: 2,
        }}
      >
        ⎇
      </div>

      <div
        className={`${styles.chatBubble} ${styles.chatBubbleAssistant}`}
        style={{ maxWidth: '90%' }}
      >
        <span className={styles.chatAgentTag} style={{ color: 'var(--warn)' }}>
          워크플로우 수정 제안
        </span>

        <p style={{ marginBottom: 8 }}>{describeModification(modification)}</p>

        {/* Step diff */}
        <div
          style={{
            background: 'var(--bg-elev-2, var(--bg-elev-1))',
            border: '1px solid var(--border)',
            borderRadius: 8,
            padding: '8px 10px',
            display: 'flex',
            flexDirection: 'column',
            gap: 5,
            marginBottom: 10,
          }}
        >
          {displaySteps.map(step => (
            <StepRow
              key={step.goalId}
              step={step}
              highlight={highlights.get(step.goalId) ?? 'none'}
            />
          ))}
        </div>

        {/* Accept / Reject */}
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            type="button"
            onClick={onConfirm}
            style={{
              padding: '5px 14px',
              borderRadius: 6,
              border: 'none',
              background: 'var(--success)',
              color: '#fff',
              fontWeight: 600,
              fontSize: 12,
              cursor: 'pointer',
            }}
          >
            수락
          </button>
          <button
            type="button"
            onClick={onReject}
            style={{
              padding: '5px 14px',
              borderRadius: 6,
              border: '1px solid var(--border)',
              background: 'var(--bg-elev-1)',
              color: 'var(--fg)',
              fontWeight: 600,
              fontSize: 12,
              cursor: 'pointer',
            }}
          >
            거부
          </button>
        </div>
      </div>
    </div>
  );
}
