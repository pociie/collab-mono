import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { redeemInvitation } from '@/application/workflows/redeem-invitation.js';
import styles from './invitation-code-entry.module.css';

const MAX_CODE_LENGTH = 512;
const GENERIC_REJECTION =
  '초대 코드를 확인할 수 없습니다. 코드를 다시 입력하거나 팀 소유자에게 새 코드를 요청해 주세요.';
const TRANSPORT_RETRY =
  '참여 결과를 확인하지 못했습니다. 코드를 다시 보내지 않고 현재 참여 상태를 확인해 주세요.';

type InvitationEntryPhase = 'idle' | 'submitting' | 'success' | 'retryable-error';
type InvitationEntryError = 'required' | 'too-long' | 'rejected' | 'transport';

export type InvitationSessionTransitionReason = 'accepted' | 'ambiguous';

export interface InvitationCodeEntryProps {
  /**
   * Coordinator-owned identity/cache fan-in. An ambiguous transition returns
   * true only when a fresh session read proves authentication; it must never
   * resend or retain the invitation code.
   */
  readonly onSessionTransition?: (
    reason: InvitationSessionTransitionReason,
  ) => Promise<boolean | void> | boolean | void;
}

export function InvitationCodeEntry({ onSessionTransition }: InvitationCodeEntryProps) {
  const headingId = useId();
  const fieldId = useId();
  const helpId = useId();
  const errorId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const fieldRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const sensitiveValueRef = useRef('');
  const [code, setCode] = useState('');
  const [phase, setPhase] = useState<InvitationEntryPhase>('idle');
  const [error, setError] = useState<InvitationEntryError>();

  const pending = phase === 'submitting';
  const complete = phase === 'success';
  const errorMessage = errorCopy(error);

  useEffect(() => {
    headingRef.current?.focus();
    return () => {
      sensitiveValueRef.current = '';
    };
  }, []);

  useEffect(() => {
    if (errorMessage || complete) resultRef.current?.focus();
  }, [complete, errorMessage]);

  function clearCode() {
    sensitiveValueRef.current = '';
    setCode('');
  }

  async function notifySessionTransition(
    reason: InvitationSessionTransitionReason,
  ): Promise<boolean | undefined> {
    if (!onSessionTransition) return undefined;
    try {
      const confirmed = await onSessionTransition(reason);
      return confirmed === true;
    } catch {
      return false;
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || complete) return;

    const submitted = sensitiveValueRef.current.trim();
    if (!submitted) {
      setError('required');
      setPhase('retryable-error');
      return;
    }
    if (submitted.length > MAX_CODE_LENGTH) {
      setError('too-long');
      setPhase('retryable-error');
      return;
    }

    setError(undefined);
    setPhase('submitting');
    const result = await redeemInvitation(sensitiveValueRef.current);
    clearCode();

    if (result.outcome === 'accepted') {
      const confirmed = await notifySessionTransition('accepted');
      if (confirmed === false) {
        setError('transport');
        setPhase('retryable-error');
        return;
      }
      setPhase('success');
      return;
    }

    if (result.outcome === 'ambiguous') {
      const confirmed = await notifySessionTransition('ambiguous');
      if (confirmed) {
        setPhase('success');
        return;
      }
      setError('transport');
      setPhase('retryable-error');
      return;
    }

    setError('rejected');
    setPhase('retryable-error');
  }

  async function retry() {
    if (error === 'transport') {
      setError(undefined);
      setPhase('submitting');
      const confirmed = await notifySessionTransition('ambiguous');
      if (confirmed) {
        setPhase('success');
      } else {
        setError('transport');
        setPhase('retryable-error');
      }
      return;
    }

    setError(undefined);
    setPhase('idle');
    queueMicrotask(() => fieldRef.current?.focus());
  }

  const selectorState =
    phase === 'submitting' ? 'pending' : phase === 'retryable-error' ? 'retryable-error' : phase;

  return (
    <main className={styles.canvas}>
      <section
        className={styles.card}
        aria-labelledby={headingId}
        aria-busy={pending}
        data-component="invitation-code-entry"
        data-state={selectorState}
      >
        <div className={styles.brand} aria-hidden="true">
          Collab<span>.AI</span>
        </div>
        <header className={styles.header}>
          <p className={styles.eyebrow}>TEAM INVITATION</p>
          <h1 ref={headingRef} id={headingId} tabIndex={-1} data-slot="heading">
            초대 코드로 팀에 참여하세요
          </h1>
          <p>
            팀 소유자에게 받은 코드를 입력하면 권한이 확인된 워크스페이스로 안전하게 연결됩니다.
          </p>
        </header>

        <form className={styles.form} onSubmit={event => void submit(event)} noValidate>
          <label className={styles.field} htmlFor={fieldId} data-slot="code-field">
            <span>초대 코드</span>
            <input
              ref={fieldRef}
              id={fieldId}
              value={code}
              type="text"
              inputMode="text"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              disabled={pending || complete}
              aria-invalid={Boolean(errorMessage)}
              aria-describedby={`${helpId}${errorMessage ? ` ${errorId}` : ''}`}
              data-visual-sensitive="true"
              onChange={event => {
                const next = event.currentTarget.value;
                sensitiveValueRef.current = next;
                setCode(next);
                if (error === 'required' || error === 'too-long') {
                  setError(undefined);
                  setPhase('idle');
                }
              }}
            />
          </label>
          <p id={helpId} className={styles.help} data-slot="field-help">
            앞뒤 공백만 제거하며 코드 내부의 대소문자, 밑줄과 하이픈은 그대로 확인합니다.
          </p>

          {errorMessage && (
            <div
              ref={resultRef}
              id={errorId}
              className={styles.error}
              role="alert"
              tabIndex={-1}
              data-slot="error-summary"
            >
              {errorMessage}
            </div>
          )}

          <button
            className={styles.primaryButton}
            type="submit"
            disabled={pending || complete}
            data-slot="primary-action"
          >
            {pending
              ? '참여 상태를 확인하는 중...'
              : complete
                ? '참여가 확인되었습니다'
                : '팀 참여'}
          </button>

          {phase === 'retryable-error' && (
            <button
              className={styles.secondaryButton}
              type="button"
              onClick={() => void retry()}
              data-slot="retry-action"
            >
              {error === 'transport' ? '참여 상태 다시 확인' : '코드 다시 입력'}
            </button>
          )}
        </form>

        <div
          ref={complete ? resultRef : undefined}
          className={complete ? styles.success : styles.status}
          role="status"
          aria-live="polite"
          aria-atomic="true"
          tabIndex={complete ? -1 : undefined}
          data-slot="status"
        >
          {pending && <span className={styles.pendingIndicator} aria-hidden="true" />}
          {complete
            ? '팀 참여가 확인되었습니다. 인증된 워크스페이스를 준비하고 있습니다.'
            : pending
              ? '요청을 한 번만 전송하고 결과를 기다리고 있습니다.'
              : '코드는 제출할 때만 전송되며 이 화면이나 브라우저 저장소에 보관하지 않습니다.'}
        </div>
      </section>
    </main>
  );
}

function errorCopy(error: InvitationEntryError | undefined): string | undefined {
  if (error === 'required') return '초대 코드를 입력해 주세요.';
  if (error === 'too-long') return '초대 코드는 512자 이하로 입력해 주세요.';
  if (error === 'rejected') return GENERIC_REJECTION;
  if (error === 'transport') return TRANSPORT_RETRY;
  return undefined;
}
