import { useMutationStatusStore } from '@/application/mutations/mutation-status-store.js';

const PHASE_LABEL: Record<string, string> = {
  execute: '작업 실패',
  afterCommit: '동기화 실패',
  onError: '복구 실패',
};

export function MutationErrorToast() {
  const failure = useMutationStatusStore(s => s.lastFailure);
  const clearFailures = useMutationStatusStore(s => s.clearFailures);

  if (!failure) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      style={{
        position: 'fixed',
        right: 16,
        bottom: 16,
        zIndex: 1000,
        width: 'min(420px, calc(100vw - 32px))',
        border: '1px solid var(--danger)',
        borderRadius: 8,
        background: 'var(--bg-elev-1)',
        color: 'var(--fg)',
        boxShadow: 'var(--shadow-lg)',
        padding: '12px 14px',
        display: 'grid',
        gap: 8,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <strong style={{ display: 'block', fontSize: 13, marginBottom: 4 }}>
            {PHASE_LABEL[failure.phase] ?? '작업 실패'}
          </strong>
          <span
            style={{ display: 'block', fontSize: 12, color: 'var(--fg-muted)', lineHeight: 1.45 }}
          >
            {failure.message}
          </span>
        </div>
        <button
          type="button"
          onClick={clearFailures}
          aria-label="오류 알림 닫기"
          style={{
            border: 'none',
            background: 'transparent',
            color: 'var(--fg-muted)',
            cursor: 'pointer',
            fontSize: 18,
            lineHeight: 1,
            padding: 0,
          }}
        >
          x
        </button>
      </div>
    </div>
  );
}
