import { useEffect, useRef, useState } from 'react';
import type {
  InvitationOwnerActionDto,
  InvitationStatusDto,
  TeamInvitationAdministrationItemDto,
} from '@collab/app-admin/inbound';
import { useQueryClient } from '@tanstack/react-query';
import { AppError } from '@/application/errors/app-error.js';
import { useTeamInvitationsAdministrationQuery } from '@/application/queries/use-team-administration-query.js';
import {
  clearForbiddenTeamInvitations,
  issueTeamInvitation,
  recoverTeamInvitation,
  refreshRecoveredMembershipContext,
  refreshTeamInvitations,
  revokeTeamInvitation,
  rotateTeamInvitation,
} from '@/application/workflows/manage-team-invitations.js';
import { InvitationActionConfirmation } from './InvitationActionConfirmation';
import { InvitationIssueForm, type InvitationIssueDraft } from './InvitationIssueForm';
import {
  OneTimeInvitationCodeDisplay,
  type OneTimeInvitationCodeHandle,
} from './OneTimeInvitationCodeDisplay';
import styles from './team-administration.module.css';
import { usePresetStore } from '@/pages/preset/store/preset-store';

interface InvitationAdministrationProps {
  readonly teamId: string;
  readonly enabled: boolean;
}

type PendingAction = 'issue' | 'rotate' | 'revoke' | 'recover' | null;
type ConfirmAction = Exclude<PendingAction, 'issue' | null>;

interface ConfirmationState {
  readonly action: ConfirmAction;
  readonly invitation: TeamInvitationAdministrationItemDto;
}

const STATUS_LABELS: Record<InvitationStatusDto, string> = {
  pending: '대기 중',
  redeeming: '참여 처리 확인 중',
  redeemed: '참여 완료',
  revoked: '취소됨',
  expired: '만료됨',
};

function genericActionError(error: unknown): string {
  if (error instanceof AppError && error.status === 409) {
    return '다른 곳에서 초대가 변경되었습니다. 최신 상태를 다시 불러왔습니다.';
  }
  if (error instanceof AppError && error.status === 401) {
    return '세션을 다시 확인해야 합니다.';
  }
  if (error instanceof AppError && error.status === 403) {
    return '이 팀의 초대를 관리할 권한이 없습니다.';
  }
  return '요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.';
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('ko-KR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function confirmationCopy(action: ConfirmAction, name: string) {
  if (action === 'rotate') {
    return {
      title: '초대 코드를 교체할까요?',
      description: `${name}님의 기존 코드는 즉시 사용할 수 없게 됩니다. 새 코드는 한 번만 표시됩니다.`,
      confirmLabel: '새 코드 발급',
      destructive: false,
    };
  }
  if (action === 'revoke') {
    return {
      title: '초대를 취소할까요?',
      description: `${name}님의 현재 초대 코드는 더 이상 사용할 수 없습니다. 초대 기록은 남습니다.`,
      confirmLabel: '초대 취소',
      destructive: true,
    };
  }
  return {
    title: '참여 상태를 다시 확인할까요?',
    description: `${name}님의 멈춘 참여 처리를 서버 상태와 다시 조정합니다. 브라우저에서 결과를 추측하지 않습니다.`,
    confirmLabel: '상태 확인',
    destructive: false,
  };
}

export function InvitationAdministration({ teamId, enabled }: InvitationAdministrationProps) {
  const queryClient = useQueryClient();
  const setActiveCategory = usePresetStore(state => state.setActiveCategory);
  const query = useTeamInvitationsAdministrationQuery(teamId, enabled);
  const oneTimeCodeRef = useRef<OneTimeInvitationCodeHandle>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const forbiddenHeadingRef = useRef<HTMLHeadingElement>(null);
  const [issueDraft, setIssueDraft] = useState<InvitationIssueDraft | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [confirmation, setConfirmation] = useState<ConfirmationState | null>(null);
  const [actionError, setActionError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [forbidden, setForbidden] = useState(false);

  useEffect(() => {
    oneTimeCodeRef.current?.clear();
    setIssueDraft(null);
    setConfirmation(null);
    setActionError('');
    setStatusMessage('');
    setForbidden(false);
  }, [teamId, enabled]);

  useEffect(() => {
    if (actionError) errorRef.current?.focus();
  }, [actionError]);

  useEffect(() => {
    if (query.isError && !forbidden) errorRef.current?.focus();
  }, [forbidden, query.isError]);

  useEffect(() => {
    if (forbidden) forbiddenHeadingRef.current?.focus();
  }, [forbidden]);

  useEffect(() => {
    const error = query.error;
    if (!(error instanceof AppError)) return;
    if (error.status === 401) {
      oneTimeCodeRef.current?.clear();
      void queryClient.invalidateQueries({ queryKey: ['auth-session'] });
    }
    if (error.status === 403 || error.status === 404) {
      oneTimeCodeRef.current?.clear();
      clearForbiddenTeamInvitations(queryClient, teamId);
      setForbidden(true);
    }
  }, [query.error, queryClient, teamId]);

  const handleFailure = async (error: unknown) => {
    oneTimeCodeRef.current?.clear();
    setActionError(genericActionError(error));
    if (error instanceof AppError && error.status === 401) {
      await queryClient.invalidateQueries({ queryKey: ['auth-session'] });
    } else if (error instanceof AppError && (error.status === 403 || error.status === 404)) {
      clearForbiddenTeamInvitations(queryClient, teamId);
      setForbidden(true);
    } else if (error instanceof AppError && error.status === 409) {
      await refreshTeamInvitations(queryClient, teamId);
    }
  };

  const issue = async (input: Parameters<typeof issueTeamInvitation>[1]) => {
    setPendingAction('issue');
    setActionError('');
    setStatusMessage('');
    try {
      const result = await issueTeamInvitation(teamId, input);
      oneTimeCodeRef.current?.reveal({ code: result.code, kind: 'issued' });
      setIssueDraft(null);
      await refreshTeamInvitations(queryClient, teamId);
      setStatusMessage('초대가 발급되었습니다. 코드는 열린 창에서 한 번만 확인할 수 있습니다.');
    } catch (error) {
      await handleFailure(error);
    } finally {
      setPendingAction(null);
    }
  };

  const confirmAction = async () => {
    if (!confirmation) return;
    const { action, invitation } = confirmation;
    setPendingAction(action);
    setActionError('');
    setStatusMessage('');
    try {
      if (action === 'rotate') {
        const result = await rotateTeamInvitation(teamId, invitation.inviteId, {
          expectedRevision: invitation.revision,
        });
        oneTimeCodeRef.current?.reveal({ code: result.code, kind: 'rotated' });
        await refreshTeamInvitations(queryClient, teamId);
        setStatusMessage('초대 코드가 교체되었습니다.');
      } else if (action === 'revoke') {
        await revokeTeamInvitation(teamId, invitation.inviteId, {
          expectedRevision: invitation.revision,
        });
        await refreshTeamInvitations(queryClient, teamId);
        setStatusMessage('초대가 취소되었습니다.');
      } else {
        const result = await recoverTeamInvitation(teamId, invitation.inviteId, {
          expectedRevision: invitation.revision,
        });
        if (result.membershipChanged) {
          await refreshRecoveredMembershipContext(queryClient, teamId);
        } else {
          await refreshTeamInvitations(queryClient, teamId);
        }
        setStatusMessage(
          result.outcome === 'resolved'
            ? '참여 상태 조정이 완료되었습니다.'
            : result.outcome === 'still-reconciling'
              ? '참여 처리가 아직 확인 중입니다.'
              : '보호된 수동 검토가 필요합니다.',
        );
      }
      setConfirmation(null);
    } catch (error) {
      await handleFailure(error);
      setConfirmation(null);
    } finally {
      setPendingAction(null);
    }
  };

  const openConfirmation = (
    action: ConfirmAction,
    invitation: TeamInvitationAdministrationItemDto,
  ) => {
    setActionError('');
    setConfirmation({ action, invitation });
  };

  const openReissue = (invitation: TeamInvitationAdministrationItemDto) => {
    setIssueDraft({
      prospectiveUserId: invitation.prospectiveUserId,
      displayName: invitation.displayName,
      title: invitation.title ?? '',
      role: invitation.role,
    });
  };

  const renderAction = (
    action: InvitationOwnerActionDto,
    invitation: TeamInvitationAdministrationItemDto,
  ) => {
    if (action === 'reissue') {
      return (
        <button
          key={action}
          type="button"
          className={styles.secondaryButton}
          onClick={() => openReissue(invitation)}
        >
          새 초대 발급
        </button>
      );
    }
    const label =
      action === 'rotate' ? '코드 교체' : action === 'revoke' ? '초대 취소' : '상태 확인';
    return (
      <button
        key={action}
        type="button"
        className={action === 'revoke' ? styles.dangerGhostButton : styles.secondaryButton}
        onClick={() => openConfirmation(action, invitation)}
        disabled={pendingAction !== null}
        data-slot={action === 'recover' ? 'recover-action' : `${action}-action`}
      >
        {label}
      </button>
    );
  };

  if (!enabled || forbidden) {
    return (
      <section
        className={styles.section}
        data-component="invitation-administration"
        data-state="forbidden"
      >
        <div className={styles.forbidden} data-component="forbidden-state">
          <h2 ref={forbiddenHeadingRef} tabIndex={-1} data-slot="heading">
            초대 관리 권한이 없습니다
          </h2>
          <p data-slot="description">현재 팀의 초대 목록과 관리 작업에 접근할 수 없습니다.</p>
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

  const items = query.data?.items ?? [];
  const queryFailed = query.isError && !forbidden;

  return (
    <section
      className={styles.section}
      aria-labelledby="invitation-administration-heading"
      data-component="invitation-administration"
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
          <h2 id="invitation-administration-heading" data-slot="heading">
            초대
          </h2>
          <p>서버가 허용한 작업만 표시됩니다. 기존 초대 코드는 다시 조회할 수 없습니다.</p>
        </div>
        {!issueDraft && (
          <button
            type="button"
            className={styles.primaryButton}
            onClick={() => setIssueDraft({ ...EMPTY_ISSUE_DRAFT })}
            data-slot="issue-action"
          >
            새 초대
          </button>
        )}
      </div>

      {issueDraft && (
        <InvitationIssueForm
          initial={issueDraft}
          pending={pendingAction === 'issue'}
          error={pendingAction === 'issue' ? actionError : ''}
          onSubmit={input => void issue(input)}
          onCancel={() => {
            setIssueDraft(null);
            setActionError('');
          }}
        />
      )}

      {actionError && pendingAction !== 'issue' && (
        <div
          ref={errorRef}
          className={styles.errorSummary}
          role="alert"
          tabIndex={-1}
          data-slot="status"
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
          초대 목록을 불러오고 있습니다.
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
          <p>초대 목록을 불러오지 못했습니다.</p>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => void query.refetch()}
            data-slot="retry-action"
          >
            다시 시도
          </button>
        </div>
      )}
      {!query.isPending && !queryFailed && items.length === 0 && (
        <p className={styles.empty} data-slot="empty-state">
          아직 발급된 초대가 없습니다.
        </p>
      )}
      {!query.isPending && !queryFailed && items.length > 0 && (
        <ul className={styles.invitationList} data-slot="invitation-list">
          {items.map(invitation => (
            <li
              key={invitation.inviteId}
              className={styles.invitationRow}
              data-slot="invitation-row"
            >
              <div className={styles.invitationIdentity} data-visual-sensitive="true">
                <strong>{invitation.displayName}</strong>
                <span>{invitation.prospectiveUserId}</span>
                {invitation.title && <span>{invitation.title}</span>}
              </div>
              <dl className={styles.invitationMeta}>
                <div>
                  <dt>역할</dt>
                  <dd>{invitation.role === 'member' ? '멤버' : '옵저버'}</dd>
                </div>
                <div>
                  <dt>상태</dt>
                  <dd>
                    <span className={styles.statusBadge}>{STATUS_LABELS[invitation.status]}</span>
                  </dd>
                </div>
                <div>
                  <dt>만료</dt>
                  <dd>{formatDate(invitation.expiresAt)}</dd>
                </div>
              </dl>
              {invitation.reconciliation && (
                <div className={styles.reconciliation} data-component="invitation-recovery-state">
                  <strong data-slot="severity">
                    {invitation.reconciliation.state === 'manual-review'
                      ? '수동 검토 필요'
                      : '참여 상태 확인 필요'}
                  </strong>
                  <span data-slot="description">
                    {invitation.reconciliation.state === 'in-progress'
                      ? '서버가 참여 완료 여부를 확인하고 있습니다.'
                      : invitation.reconciliation.state === 'stuck'
                        ? '처리가 멈춰 서버 조정이 필요합니다.'
                        : '보호된 운영 검토가 필요합니다.'}
                  </span>
                  <span data-slot="status" role="status" aria-live="polite">
                    서버 조정 상태만 표시합니다.
                  </span>
                  <span data-slot="correlation-reference" data-visual-sensitive="true">
                    보호된 참조는 운영 로그에서 확인합니다.
                  </span>
                  {invitation.allowedActions.includes('recover') && (
                    <button
                      type="button"
                      className={styles.secondaryButton}
                      data-slot="recover-action"
                      onClick={() => openConfirmation('recover', invitation)}
                    >
                      상태 확인
                    </button>
                  )}
                  <button
                    type="button"
                    className={styles.secondaryButton}
                    data-slot="refresh-action"
                    onClick={() => void query.refetch()}
                  >
                    최신 상태 새로 고침
                  </button>
                </div>
              )}
              {invitation.allowedActions.length > 0 && (
                <div className={styles.rowActions}>
                  {invitation.allowedActions
                    .filter(action => action !== 'recover')
                    .map(action => renderAction(action, invitation))}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <OneTimeInvitationCodeDisplay ref={oneTimeCodeRef} />
      {confirmation && (
        <InvitationActionConfirmation
          open
          {...confirmationCopy(confirmation.action, confirmation.invitation.displayName)}
          pending={pendingAction === confirmation.action}
          onConfirm={() => void confirmAction()}
          onCancel={() => setConfirmation(null)}
        />
      )}
    </section>
  );
}

const EMPTY_ISSUE_DRAFT: InvitationIssueDraft = {
  prospectiveUserId: '',
  displayName: '',
  title: '',
  role: 'member',
};
