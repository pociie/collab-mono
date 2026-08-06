import styles from './rsc-slot.module.css';
import { AppError } from '@/application/errors/app-error.js';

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
  error,
  onRetry,
}: {
  title: string;
  detail?: string;
  error?: Error;
  onRetry?: () => void;
}) {
  const accessCopy =
    error instanceof AppError && error.status === 401
      ? { title: '세션을 다시 확인하고 있습니다', detail: '잠시 후 다시 시도해 주세요.' }
      : error instanceof AppError && error.status === 403
        ? { title: '이 화면에 접근할 권한이 없습니다', detail: undefined }
        : error instanceof AppError && error.status === 404
          ? { title: '요청한 리소스를 사용할 수 없습니다', detail: undefined }
          : undefined;
  const displayedDetail = accessCopy ? accessCopy.detail : detail;

  return (
    <div className={styles.error} role="alert">
      <strong className={styles.title}>{accessCopy?.title ?? title}</strong>
      {displayedDetail && <span className={styles.detail}>{displayedDetail}</span>}
      {onRetry && (
        <button type="button" className={styles.retry} onClick={onRetry}>
          다시 시도
        </button>
      )}
    </div>
  );
}
