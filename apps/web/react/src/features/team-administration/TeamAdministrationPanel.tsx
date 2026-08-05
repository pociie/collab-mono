import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useSessionQuery } from '@/application/queries/use-session-query.js';
import { useTeamSessionAuthority } from '@/application/authorization/use-session-authority.js';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { InvitationAdministration } from './InvitationAdministration';
import { MemberAdministration } from './MemberAdministration';
import styles from './team-administration.module.css';
import { usePresetStore } from '@/pages/preset/store/preset-store';
import { clearForbiddenTeamMembers } from '@/application/workflows/manage-team-members.js';

function TeamForbiddenState({
  title,
  description,
}: {
  readonly title: string;
  readonly description: string;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const setActiveCategory = usePresetStore(state => state.setActiveCategory);

  useEffect(() => headingRef.current?.focus(), []);

  return (
    <div
      className={styles.forbidden}
      data-component="forbidden-state"
      data-state="forbidden"
      data-slot="forbidden-state"
    >
      <h2 ref={headingRef} tabIndex={-1} data-slot="heading">
        {title}
      </h2>
      <p data-slot="description">{description}</p>
      <button
        type="button"
        className={styles.secondaryButton}
        data-slot="return-action"
        onClick={() => setActiveCategory('general')}
      >
        일반 설정으로 돌아가기
      </button>
    </div>
  );
}

export function TeamAdministrationPanel() {
  const queryClient = useQueryClient();
  const activeTeamId = useProjectWorkspaceStore(state => state.activeTeamId);
  const session = useSessionQuery();
  const authority = useTeamSessionAuthority(activeTeamId || undefined);

  useEffect(() => {
    if (!activeTeamId || authority.canManageMembers) return;
    void clearForbiddenTeamMembers(queryClient, activeTeamId);
  }, [activeTeamId, authority.canManageMembers, queryClient]);

  if (session.isPending) {
    return (
      <div className={styles.root} data-component="team-administration" data-state="loading">
        <p className={styles.loading} role="status" aria-live="polite" data-slot="status">
          팀 관리 권한을 확인하고 있습니다.
        </p>
      </div>
    );
  }

  if (!activeTeamId) {
    return (
      <div className={styles.root} data-component="team-administration" data-state="forbidden">
        <TeamForbiddenState
          title="활성 팀을 확인할 수 없습니다"
          description="팀을 선택한 뒤 다시 시도해 주세요."
        />
      </div>
    );
  }

  if (!authority.canRead) {
    return (
      <div className={styles.root} data-component="team-administration" data-state="not-found">
        <TeamForbiddenState
          title="팀 관리 리소스를 사용할 수 없습니다"
          description="팀 범위를 다시 확인해 주세요."
        />
      </div>
    );
  }

  if (!authority.canManageInvitations && !authority.canManageMembers) {
    return (
      <div className={styles.root} data-component="team-administration" data-state="forbidden">
        <TeamForbiddenState
          title="팀 관리 권한이 없습니다"
          description="현재 팀의 멤버와 초대 관리 작업에 접근할 수 없습니다."
        />
      </div>
    );
  }

  return (
    <div className={styles.root} data-component="team-administration" data-state="success">
      <header className={styles.intro}>
        <h2 data-slot="heading">팀 멤버와 초대 관리</h2>
        <p>서버가 현재 세션에 허용한 멤버 및 초대 작업만 표시합니다.</p>
      </header>
      {authority.canManageMembers && (
        <div data-slot="member-section">
          <MemberAdministration teamId={activeTeamId} enabled />
        </div>
      )}
      {authority.canManageInvitations && (
        <div data-slot="invitation-section">
          <InvitationAdministration teamId={activeTeamId} enabled />
        </div>
      )}
    </div>
  );
}
