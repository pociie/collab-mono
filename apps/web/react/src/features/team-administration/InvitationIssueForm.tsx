import { useEffect, useId, useRef, useState } from 'react';
import type { InvitationRoleDto, IssueInvitationRequestDto } from '@collab/app-admin/inbound';
import styles from './team-administration.module.css';

export interface InvitationIssueDraft {
  readonly prospectiveUserId: string;
  readonly displayName: string;
  readonly title: string;
  readonly role: InvitationRoleDto;
}

interface InvitationIssueFormProps {
  readonly initial?: InvitationIssueDraft;
  readonly pending: boolean;
  readonly error: string;
  readonly onSubmit: (input: IssueInvitationRequestDto) => void;
  readonly onCancel: () => void;
}

const EMPTY_DRAFT: InvitationIssueDraft = {
  prospectiveUserId: '',
  displayName: '',
  title: '',
  role: 'member',
};

export function InvitationIssueForm({
  initial = EMPTY_DRAFT,
  pending,
  error,
  onSubmit,
  onCancel,
}: InvitationIssueFormProps) {
  const [draft, setDraft] = useState(initial);
  const errorRef = useRef<HTMLDivElement>(null);
  const userId = useId();
  const displayNameId = useId();
  const titleId = useId();
  const roleId = useId();
  const userIdHelpId = useId();
  const userIdErrorId = useId();
  const displayNameErrorId = useId();

  useEffect(() => setDraft(initial), [initial]);
  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  const userIdError = draft.prospectiveUserId.trim() ? '' : '사용자 ID를 입력해 주세요.';
  const displayNameError = draft.displayName.trim() ? '' : '표시 이름을 입력해 주세요.';

  return (
    <form
      className={styles.issueForm}
      onSubmit={event => {
        event.preventDefault();
        if (userIdError || displayNameError || pending) return;
        onSubmit({
          prospectiveUserId: draft.prospectiveUserId.trim(),
          displayName: draft.displayName.trim(),
          title: draft.title.trim() || undefined,
          role: draft.role,
        });
      }}
      data-component="invitation-issue-form"
      data-state={pending ? 'pending' : error ? 'retryable-error' : 'idle'}
    >
      <div className={styles.formGrid}>
        <label htmlFor={userId} data-visual-sensitive="true">
          <span>사용자 ID</span>
          <input
            value={draft.prospectiveUserId}
            id={userId}
            onChange={event =>
              setDraft(current => ({ ...current, prospectiveUserId: event.target.value }))
            }
            aria-describedby={`${userIdHelpId} ${userIdErrorId}`}
            aria-invalid={Boolean(userIdError)}
            disabled={pending}
            autoComplete="off"
            data-slot="user-id-field"
            data-visual-sensitive="true"
          />
          <small id={userIdHelpId}>멤버 디렉터리에서 사용할 고유 ID입니다.</small>
          <small id={userIdErrorId} className={styles.fieldError}>
            {userIdError}
          </small>
        </label>
        <label htmlFor={displayNameId} data-visual-sensitive="true">
          <span>표시 이름</span>
          <input
            value={draft.displayName}
            id={displayNameId}
            onChange={event =>
              setDraft(current => ({ ...current, displayName: event.target.value }))
            }
            aria-describedby={displayNameErrorId}
            aria-invalid={Boolean(displayNameError)}
            disabled={pending}
            data-slot="display-name-field"
            data-visual-sensitive="true"
          />
          <small id={displayNameErrorId} className={styles.fieldError}>
            {displayNameError}
          </small>
        </label>
        <label htmlFor={titleId} data-visual-sensitive="true">
          <span>직함 (선택)</span>
          <input
            value={draft.title}
            id={titleId}
            onChange={event => setDraft(current => ({ ...current, title: event.target.value }))}
            disabled={pending}
            data-slot="title-field"
            data-visual-sensitive="true"
          />
        </label>
        <label htmlFor={roleId}>
          <span>역할</span>
          <select
            value={draft.role}
            id={roleId}
            onChange={event =>
              setDraft(current => ({ ...current, role: event.target.value as InvitationRoleDto }))
            }
            disabled={pending}
            data-slot="role-field"
          >
            <option value="member">멤버</option>
            <option value="observer">옵저버</option>
          </select>
        </label>
      </div>
      {error && (
        <div
          ref={errorRef}
          className={styles.errorSummary}
          role="alert"
          tabIndex={-1}
          data-slot="error-summary"
        >
          {error}
        </div>
      )}
      <div className={styles.formActions}>
        <button
          type="button"
          className={styles.secondaryButton}
          onClick={onCancel}
          disabled={pending}
          data-slot="cancel-action"
        >
          취소
        </button>
        <button
          type="submit"
          className={styles.primaryButton}
          disabled={pending || Boolean(userIdError || displayNameError)}
          data-slot="primary-action"
        >
          {pending ? '발급 중…' : '초대 코드 발급'}
        </button>
      </div>
      {pending && (
        <p className={styles.srStatus} role="status" aria-live="polite" data-slot="status">
          초대 코드를 발급하고 있습니다.
        </p>
      )}
    </form>
  );
}
