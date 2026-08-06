import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import styles from './team-administration.module.css';

interface OneTimeCodeState {
  readonly code: string;
  readonly kind: 'issued' | 'rotated';
}

export interface OneTimeInvitationCodeHandle {
  reveal(value: OneTimeCodeState): void;
  clear(): void;
}

export const OneTimeInvitationCodeDisplay = forwardRef<OneTimeInvitationCodeHandle>(
  function OneTimeInvitationCodeDisplay(_props, ref) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const acknowledgeRef = useRef<HTMLButtonElement>(null);
    const returnFocusRef = useRef<HTMLElement | null>(null);
    const [value, setValue] = useState<OneTimeCodeState | null>(null);
    const [copyStatus, setCopyStatus] = useState('');
    const [confirmDiscard, setConfirmDiscard] = useState(false);

    const clear = () => {
      setValue(current => (current ? { ...current, code: '' } : null));
      setCopyStatus('');
      setConfirmDiscard(false);
      queueMicrotask(() => {
        setValue(null);
        if (dialogRef.current?.open) dialogRef.current.close();
        returnFocusRef.current?.focus();
        returnFocusRef.current = null;
      });
    };

    useImperativeHandle(ref, () => ({
      reveal(next) {
        returnFocusRef.current = document.activeElement as HTMLElement | null;
        setCopyStatus('');
        setConfirmDiscard(false);
        setValue(next);
      },
      clear,
    }));

    useEffect(() => {
      const dialog = dialogRef.current;
      if (!dialog || !value || dialog.open) return;
      dialog.showModal();
      acknowledgeRef.current?.focus();
    }, [value]);

    useEffect(
      () => () => {
        clear();
        returnFocusRef.current?.focus();
      },
      [],
    );

    const copy = async () => {
      if (!value?.code) return;
      try {
        await navigator.clipboard.writeText(value.code);
        setCopyStatus('초대 코드를 복사했습니다.');
      } catch {
        setCopyStatus('복사하지 못했습니다. 코드를 선택해 직접 복사해 주세요.');
      }
    };

    return (
      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-labelledby="one-time-code-heading"
        onCancel={event => {
          event.preventDefault();
          if (value?.code) setConfirmDiscard(true);
        }}
        data-component="one-time-invitation-code"
        data-visual-sensitive="true"
        data-state={confirmDiscard ? 'terminal-error' : value ? 'success' : 'empty'}
      >
        {value && (
          <div className={styles.dialogBody}>
            <h3 id="one-time-code-heading" data-slot="heading">
              {value.kind === 'issued'
                ? '초대 코드가 발급되었습니다'
                : '새 초대 코드가 발급되었습니다'}
            </h3>
            <p className={styles.warning} data-slot="warning">
              이 코드는 이 창을 닫으면 다시 확인할 수 없습니다. 안전한 곳에 보관해 주세요.
            </p>
            <code className={styles.codeValue} data-slot="code-value" aria-label="일회용 초대 코드">
              {value.code}
            </code>
            <div className={styles.dialogActions}>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={copy}
                data-slot="copy-action"
              >
                코드 복사
              </button>
              <button
                ref={acknowledgeRef}
                type="button"
                className={styles.primaryButton}
                onClick={clear}
                data-slot="dismiss-action"
              >
                보관했습니다
              </button>
            </div>
            <p className={styles.srStatus} role="status" aria-live="polite" data-slot="status">
              {copyStatus}
            </p>
            {confirmDiscard && (
              <div className={styles.discardWarning} role="alert">
                <p>지금 닫으면 이 코드를 다시 볼 수 없습니다.</p>
                <div className={styles.dialogActions}>
                  <button
                    type="button"
                    className={styles.secondaryButton}
                    onClick={() => setConfirmDiscard(false)}
                    autoFocus
                  >
                    계속 확인
                  </button>
                  <button type="button" className={styles.dangerButton} onClick={clear}>
                    코드 지우고 닫기
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </dialog>
    );
  },
);
