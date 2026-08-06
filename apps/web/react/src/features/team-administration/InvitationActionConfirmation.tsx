import { useEffect, useRef } from 'react';
import styles from './team-administration.module.css';

export interface InvitationActionConfirmationProps {
  readonly open: boolean;
  readonly title: string;
  readonly description: string;
  readonly confirmLabel: string;
  readonly destructive?: boolean;
  readonly pending: boolean;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
  readonly component?: string;
}

export function InvitationActionConfirmation({
  open,
  title,
  description,
  confirmLabel,
  destructive = false,
  pending,
  onConfirm,
  onCancel,
  component = 'invitation-action-confirmation',
}: InvitationActionConfirmationProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      returnFocusRef.current = document.activeElement as HTMLElement | null;
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
      returnFocusRef.current?.focus();
      returnFocusRef.current = null;
    }
  }, [open]);

  useEffect(() => () => returnFocusRef.current?.focus(), []);

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby="invitation-confirmation-heading"
      onCancel={event => {
        event.preventDefault();
        if (!pending) onCancel();
      }}
      onClose={() => {
        if (open && !pending) onCancel();
      }}
      data-component={component}
      data-state={pending ? 'pending' : 'idle'}
    >
      <div className={styles.dialogBody}>
        <h3 id="invitation-confirmation-heading" data-slot="heading">
          {title}
        </h3>
        <p data-slot="description">{description}</p>
        <div className={styles.dialogActions}>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={onCancel}
            disabled={pending}
            autoFocus
            data-slot="cancel-action"
          >
            취소
          </button>
          <button
            type="button"
            className={destructive ? styles.dangerButton : styles.primaryButton}
            onClick={onConfirm}
            disabled={pending}
            data-slot="confirm-action"
          >
            {pending ? '처리 중…' : confirmLabel}
          </button>
        </div>
        {pending && (
          <p className={styles.srStatus} role="status" aria-live="polite" data-slot="status">
            요청을 처리하고 있습니다.
          </p>
        )}
      </div>
    </dialog>
  );
}
