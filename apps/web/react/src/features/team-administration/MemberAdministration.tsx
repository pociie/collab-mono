import { useEffect, useId, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AppError } from '@/application/errors/app-error.js';
import { useTeamMembersAdministrationQuery } from '@/application/queries/use-team-administration-query.js';
import {
  changeTeamMember,
  clearForbiddenTeamMembers,
  refreshTeamMembershipContext,
  removeTeamMember,
} from '@/application/workflows/manage-team-members.js';
import { usePresetStore } from '@/pages/preset/store/preset-store';
import { InvitationActionConfirmation } from './InvitationActionConfirmation';
import styles from './team-administration.module.css';
import type {
  TeamMemberAdministrationItem,
  TeamMemberRole,
} from '@/application/resources/team-members-administration-resource.js';

interface MemberAdministrationProps {
  readonly teamId: string;
  readonly enabled: boolean;
}

interface MemberDraft {
  readonly role: TeamMemberRole;
}

const ROLE_LABELS: Record<TeamMemberRole, string> = {
  owner: '소유자',
  member: '멤버',
  observer: '옵저버',
};

function memberActionError(error: unknown): string {
  if (error instanceof AppError && error.status === 409) {
    return '다른 곳에서 멤버 정보가 변경되었습니다. 최신 상태를 다시 불러왔습니다.';
  }
  if (error instanceof AppError && error.status === 401) return '세션을 다시 확인해야 합니다.';
  if (error instanceof AppError && (error.status === 403 || error.status === 404)) {
    return '이 팀의 멤버를 관리할 권한이 없습니다.';
  }
  return '멤버 요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.';
}

export function MemberAdministration({ teamId, enabled }: MemberAdministrationProps) {
  const queryClient = useQueryClient();
  const query = useTeamMembersAdministrationQuery(teamId, enabled);
  const setActiveCategory = usePresetStore(state => state.setActiveCategory);
  const errorRef = useRef<HTMLDivElement>(null);
  const editorErrorRef = useRef<HTMLDivElement>(null);
  const forbiddenHeadingRef = useRef<HTMLHeadingElement>(null);
  const roleFieldRef = useRef<HTMLSelectElement>(null);
  const rowRefs = useRef(new Map<string, HTMLLIElement>());
  const editTriggerRefs = useRef(new Map<string, HTMLButtonElement>());
  const [editing, setEditing] = useState<TeamMemberAdministrationItem | null>(null);
  const [draft, setDraft] = useState<MemberDraft | null>(null);
  const [removing, setRemoving] = useState<TeamMemberAdministrationItem | null>(null);
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const [editorError, setEditorError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [forbidden, setForbidden] = useState(false);
  const roleFieldId = useId();
  const titleFieldId = useId();

  useEffect(() => {
    setEditing(null);
    setDraft(null);
    setRemoving(null);
    setPendingUserId(null);
    setActionError('');
    setEditorError('');
    setStatusMessage('');
    setForbidden(false);
  }, [enabled, teamId]);

  useEffect(() => {
    if (actionError || (query.isError && !forbidden)) errorRef.current?.focus();
  }, [actionError, forbidden, query.isError]);

  useEffect(() => {
    if (editing) roleFieldRef.current?.focus();
  }, [editing]);

  useEffect(() => {
    if (editorError) editorErrorRef.current?.focus();
  }, [editorError]);

  useEffect(() => {
    if (forbidden) forbiddenHeadingRef.current?.focus();
  }, [forbidden]);

  useEffect(() => {
    const error = query.error;
    if (!(error instanceof AppError)) return;
    if (error.status === 401) void queryClient.invalidateQueries({ queryKey: ['auth-session'] });
    if (error.status === 403 || error.status === 404) {
      void clearForbiddenTeamMembers(queryClient, teamId);
      setForbidden(true);
    }
  }, [query.error, queryClient, teamId]);

  const handleFailure = async (error: unknown) => {
    setActionError(memberActionError(error));
    setEditing(null);
    setDraft(null);
    if (error instanceof AppError && error.status === 401) {
      await queryClient.invalidateQueries({ queryKey: ['auth-session'] });
    } else if (error instanceof AppError && (error.status === 403 || error.status === 404)) {
      await clearForbiddenTeamMembers(queryClient, teamId);
      setForbidden(true);
    } else if (error instanceof AppError && error.status === 409) {
      await query.refetch();
    }
  };

  const beginEdit = (member: TeamMemberAdministrationItem) => {
    setActionError('');
    setEditorError('');
    setEditing(member);
    setDraft({ role: member.role });
  };

  const restoreEditorFocus = (userId: string) => {
    queueMicrotask(() => {
      (editTriggerRefs.current.get(userId) ?? rowRefs.current.get(userId))?.focus();
    });
  };

  const closeEditor = (userId: string) => {
    setEditing(null);
    setDraft(null);
    setEditorError('');
    restoreEditorFocus(userId);
  };

  const handleEditorFailure = async (error: unknown, userId: string) => {
    const message = memberActionError(error);
    if (error instanceof AppError && error.status === 401) {
      closeEditor(userId);
      await queryClient.invalidateQueries({ queryKey: ['auth-session'] });
      return;
    }
    if (error instanceof AppError && (error.status === 403 || error.status === 404)) {
      closeEditor(userId);
      await clearForbiddenTeamMembers(queryClient, teamId);
      setForbidden(true);
      return;
    }
    if (error instanceof AppError && error.status === 409) {
      setEditing(null);
      setDraft(null);
      setEditorError('');
      setActionError(message);
      await query.refetch();
      restoreEditorFocus(userId);
      return;
    }
    setEditorError(message);
  };

  const save = async () => {
    if (!editing || !draft || pendingUserId) return;
    setPendingUserId(editing.userId);
    setEditorError('');
    setStatusMessage('');
    const editedUserId = editing.userId;
    try {
      await changeTeamMember(teamId, editing.userId, draft.role);
      await refreshTeamMembershipContext(queryClient, teamId);
      setStatusMessage('멤버 정보가 변경되었습니다. 권한과 팀 화면을 새로 확인했습니다.');
      closeEditor(editedUserId);
    } catch (error) {
      await handleEditorFailure(error, editedUserId);
    } finally {
      setPendingUserId(null);
    }
  };

  const confirmRemove = async () => {
    if (!removing || pendingUserId) return;
    const member = removing;
    setPendingUserId(member.userId);
    setActionError('');
    setStatusMessage('');
    try {
      await removeTeamMember(teamId, member.userId);
      setRemoving(null);
      await refreshTeamMembershipContext(queryClient, teamId);
      setStatusMessage('멤버가 제거되었습니다. 권한과 팀 화면을 새로 확인했습니다.');
    } catch (error) {
      setRemoving(null);
      await handleFailure(error);
    } finally {
      setPendingUserId(null);
    }
  };

  if (!enabled || forbidden) {
    return (
      <section
        className={styles.section}
        data-component="member-administration"
        data-state="forbidden"
      >
        <div className={styles.forbidden} data-component="forbidden-state">
          <h2 ref={forbiddenHeadingRef} tabIndex={-1} data-slot="heading">
            멤버 관리 권한이 없습니다
          </h2>
          <p data-slot="description">현재 팀의 멤버 목록과 관리 작업에 접근할 수 없습니다.</p>
          <button
            type="button"
            className={styles.secondaryButton}
            data-slot="return-action"
            onClick={() => setActiveCategory('general')}
          >
            일반 설정으로 돌아가기
          </button>
        </div>
      </section>
    );
  }

  const items = query.data?.members ?? [];
  const queryFailed = query.isError && !forbidden;

  return (
    <section
      className={styles.section}
      aria-labelledby="member-administration-heading"
      data-component="member-administration"
      data-state={
        query.isPending
          ? 'loading'
          : queryFailed
            ? 'retryable-error'
            : items.length
              ? 'success'
              : 'empty'
      }
    >
      <div className={styles.sectionHeader}>
        <div>
          <h2 id="member-administration-heading" data-slot="heading">
            멤버
          </h2>
          <p>역할 변경과 제거는 서버가 각 멤버에 허용한 작업만 제공합니다.</p>
        </div>
      </div>

      {actionError && (
        <div
          ref={errorRef}
          className={styles.errorSummary}
          role="alert"
          tabIndex={-1}
          data-slot="error-summary"
        >
          {actionError}
        </div>
      )}
      {statusMessage && (
        <p className={styles.successStatus} role="status" aria-live="polite" data-slot="status">
          {statusMessage}
        </p>
      )}
      {query.isPending && (
        <p className={styles.loading} role="status" aria-live="polite" data-slot="status">
          멤버 목록을 불러오고 있습니다.
        </p>
      )}
      {queryFailed && (
        <div
          ref={errorRef}
          className={styles.errorSummary}
          role="alert"
          tabIndex={-1}
          data-slot="error-summary"
        >
          <p>멤버 목록을 불러오지 못했습니다.</p>
          <button
            type="button"
            className={styles.secondaryButton}
            data-slot="retry-action"
            onClick={() => void query.refetch()}
          >
            다시 시도
          </button>
        </div>
      )}
      {!query.isPending && !queryFailed && items.length === 0 && (
        <p className={styles.empty} data-slot="empty-state">
          표시할 멤버가 없습니다.
        </p>
      )}
      {!query.isPending && !queryFailed && items.length > 0 && (
        <ul className={styles.invitationList} data-slot="member-list">
          {items.map(member => {
            const isEditing = editing?.userId === member.userId && draft;
            const pending = pendingUserId === member.userId;
            const roleOptions = [member.role, ...member.allowedRoleTransitions].filter(
              (role, index, roles) => roles.indexOf(role) === index,
            );
            return (
              <li
                key={member.userId}
                ref={node => {
                  if (node) rowRefs.current.set(member.userId, node);
                  else rowRefs.current.delete(member.userId);
                }}
                tabIndex={-1}
                className={styles.invitationRow}
                data-slot="member-row"
                data-state={pending ? 'pending' : 'success'}
              >
                <div className={styles.invitationIdentity} data-visual-sensitive="true">
                  <strong>{member.displayName || member.userId}</strong>
                  <span>{member.userId}</span>
                  {member.title && <span>{member.title}</span>}
                </div>
                {isEditing ? (
                  <div
                    className={styles.memberEditor}
                    data-component="member-role-editor"
                    data-state={pending ? 'pending' : editorError ? 'retryable-error' : 'success'}
                  >
                    <div className={styles.formGrid}>
                      <label htmlFor={roleFieldId}>
                        <span>역할</span>
                        <select
                          ref={roleFieldRef}
                          id={roleFieldId}
                          data-slot="role-field"
                          value={draft.role}
                          disabled={pending}
                          aria-describedby={editorError ? `${roleFieldId}-error` : undefined}
                          onChange={event =>
                            setDraft(
                              current =>
                                current && {
                                  ...current,
                                  role: event.target.value as TeamMemberRole,
                                },
                            )
                          }
                        >
                          {roleOptions.map(role => (
                            <option key={role} value={role}>
                              {ROLE_LABELS[role]}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label htmlFor={titleFieldId}>
                        <span>직함</span>
                        <input
                          id={titleFieldId}
                          data-slot="title-field"
                          value={member.title ?? ''}
                          readOnly
                          disabled
                        />
                      </label>
                    </div>
                    {editorError && (
                      <div
                        ref={editorErrorRef}
                        id={`${roleFieldId}-error`}
                        className={styles.errorSummary}
                        role="alert"
                        tabIndex={-1}
                        data-slot="error-summary"
                      >
                        {editorError}
                      </div>
                    )}
                    <div className={styles.rowActions}>
                      <button
                        type="button"
                        className={styles.secondaryButton}
                        data-slot="cancel-action"
                        disabled={pending}
                        onClick={() => closeEditor(member.userId)}
                      >
                        취소
                      </button>
                      <button
                        type="button"
                        className={styles.primaryButton}
                        data-slot="save-action"
                        disabled={pending}
                        onClick={() => void save()}
                      >
                        {pending ? '저장 중…' : '변경 저장'}
                      </button>
                    </div>
                    <p
                      className={styles.srStatus}
                      role="status"
                      aria-live="polite"
                      data-slot="status"
                    >
                      {pending ? '멤버 역할 변경 요청을 처리하고 있습니다.' : ''}
                    </p>
                  </div>
                ) : (
                  <dl className={styles.invitationMeta}>
                    <div>
                      <dt>역할</dt>
                      <dd>{ROLE_LABELS[member.role]}</dd>
                    </div>
                    <div>
                      <dt>변경 가능 역할</dt>
                      <dd>
                        {member.allowedRoleTransitions.map(role => ROLE_LABELS[role]).join(', ') ||
                          '없음'}
                      </dd>
                    </div>
                  </dl>
                )}
                {!isEditing && (
                  <div className={styles.rowActions}>
                    <>
                      {member.allowedRoleTransitions.length > 0 && (
                        <button
                          ref={node => {
                            if (node) editTriggerRefs.current.set(member.userId, node);
                            else editTriggerRefs.current.delete(member.userId);
                          }}
                          type="button"
                          className={styles.secondaryButton}
                          data-slot="edit-role-action"
                          disabled={Boolean(pendingUserId)}
                          onClick={() => beginEdit(member)}
                        >
                          역할 변경
                        </button>
                      )}
                      {member.canRemove && (
                        <button
                          type="button"
                          className={styles.dangerGhostButton}
                          data-slot="remove-action"
                          disabled={Boolean(pendingUserId)}
                          onClick={() => setRemoving(member)}
                        >
                          멤버 제거
                        </button>
                      )}
                    </>
                  </div>
                )}
                {!member.canRemove && member.allowedRoleTransitions.length === 0 && (
                  <p className={styles.reconciliation} data-slot="policy-reason">
                    서버 정책에서 현재 멤버의 역할 변경과 제거를 허용하지 않습니다.
                  </p>
                )}
                {pending && !isEditing && (
                  <p
                    className={styles.srStatus}
                    role="status"
                    aria-live="polite"
                    data-slot="status"
                  >
                    멤버 변경 요청을 처리하고 있습니다.
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {removing && (
        <InvitationActionConfirmation
          open
          title="멤버를 제거할까요?"
          description={`${removing.displayName || removing.userId}님은 이 팀의 보호된 리소스에 더 이상 접근할 수 없습니다.`}
          confirmLabel="멤버 제거"
          destructive
          pending={pendingUserId === removing.userId}
          onConfirm={() => void confirmRemove()}
          onCancel={() => setRemoving(null)}
          component="member-remove-confirmation"
        />
      )}
    </section>
  );
}
