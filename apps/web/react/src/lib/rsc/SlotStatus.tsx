import styles from './rsc-slot.module.css';

export function SlotLoading({ label }: { label: string }) {
  return (
    <div className={styles.loading} role="status" aria-live="polite">
      <div className={styles.spinner} aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function SlotError({
  title,
  detail,
  error: _error,
  onRetry,
}: {
  title: string;
  detail?: string;
  error?: Error;
  onRetry?: () => void;
}) {
  return (
    <div className={styles.error} role="alert">
      <strong className={styles.title}>{title}</strong>
      {detail && <span className={styles.detail}>{detail}</span>}
      {onRetry && (
        <button type="button" className={styles.retry} onClick={onRetry}>
          다시 시도
        </button>
      )}
    </div>
  );
}
