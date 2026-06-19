import type { MouseEvent } from 'react';
import { Icon } from '@/features/display/ui/Icon';
import { NAV } from '@shared/navigation/nav';
import type { RouteId } from '@shared/navigation/routes';
import { useNavigator } from '@/features/route/navigator';
import { useTeamSelection } from '@/features/team/TeamSelectionProvider';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { RemoteSlot, withSlotBoundary } from '@/lib/rsc';

// ─── 브랜드 마크 ──────────────────────────────────────────────────────────────

const CollabMark = ({ size = 22 }: { size?: number }) => (
  <svg viewBox="0 0 32 32" width={size} height={size} fill="none">
    <circle cx="16" cy="7"  r="3"   fill="var(--primary)"/>
    <circle cx="7"  cy="24" r="2.5" fill="var(--primary)" opacity="0.7"/>
    <circle cx="16" cy="24" r="2.5" fill="var(--primary)" opacity="0.55"/>
    <circle cx="25" cy="24" r="2.5" fill="var(--primary)" opacity="0.4"/>
    <path d="M16 10 L7 21.5"  stroke="var(--primary)" strokeWidth="1.5" strokeLinecap="round" opacity="0.5"/>
    <path d="M16 10 L16 21.5" stroke="var(--primary)" strokeWidth="1.5" strokeLinecap="round" opacity="0.5"/>
    <path d="M16 10 L25 21.5" stroke="var(--primary)" strokeWidth="1.5" strokeLinecap="round" opacity="0.5"/>
  </svg>
);

function TeamNavigationRscInner({ activeTeamId }: { activeTeamId: string }) {
  return (
    <RemoteSlot
      endpoint={`/team.rsc?view=navigation&activeTeamId=${encodeURIComponent(activeTeamId)}`}
    />
  );
}

const TeamNavigationSlot = withSlotBoundary({
  slotId: 'sidebar-team-navigation',
  loadingLabel: '팀 정보를 불러오는 중입니다',
  errorTitle: '팀 정보를 불러오지 못했습니다',
  errorDetail: '내비게이션과 다른 페이지는 계속 사용할 수 있습니다.',
})(TeamNavigationRscInner);

function SidebarCurrentUserRscInner({ teamId, userId }: { teamId: string; userId: string }) {
  return (
    <RemoteSlot
      endpoint={`/team.rsc?view=member-profile&teamId=${encodeURIComponent(teamId)}&userId=${encodeURIComponent(userId)}`}
    />
  );
}

const SidebarCurrentUserSlot = withSlotBoundary({
  slotId: 'sidebar-current-user',
  loadingLabel: '사용자 정보를 불러오는 중입니다',
  errorTitle: '사용자 정보를 불러오지 못했습니다',
  errorDetail: '',
})(SidebarCurrentUserRscInner);

// ─── Sidebar ─────────────────────────────────────────────────────────────────

interface SidebarProps {
  collapsed?:        boolean;
  onToggleCollapse?: () => void;
  onOpenSettings?:   () => void;
}

export const Sidebar = ({ collapsed = false, onToggleCollapse, onOpenSettings }: SidebarProps) => {
  const { view, navigate } = useNavigator();
  const { activeTeamId, selectTeam } = useTeamSelection();
  const currentUserId = useProjectWorkspaceStore(s => s.currentUserId);

  const handleTeamClick = (event: MouseEvent<HTMLDivElement>) => {
    if (!(event.target instanceof Element)) return;
    const teamButton = event.target.closest<HTMLElement>('[data-team-id]');
    const teamId = teamButton?.dataset.teamId;
    if (teamId) selectTeam(teamId);
  };

  return (
    <aside className={`sidebar${collapsed ? ' sidebar--collapsed' : ''}`}>
      <div className="sidebar-brand">
        <CollabMark size={22} />
        {!collapsed && <div className="word"><b>Collab</b>.AI</div>}
      </div>

      {!collapsed && (
        <div onClick={handleTeamClick}>
          <TeamNavigationSlot activeTeamId={activeTeamId} />
        </div>
      )}

      {NAV.map(group => (
        <div key={group.group}>
          {!collapsed && <div className="sidebar-section">{group.group}</div>}
          {group.items.map(item => {
            const openAsModal = item.id === 'preset' && !!onOpenSettings;
            return (
              <div
                key={item.id}
                className={`nav-item${view === item.id ? ' is-active' : ''}`}
                onClick={() => openAsModal ? onOpenSettings() : navigate(item.id as RouteId)}
              >
                <Icon name={item.icon as Parameters<typeof Icon>[0]['name']} size={15} />
                {!collapsed && <span>{item.label}</span>}
                {!collapsed && item.badge && <span className="count">{item.badge}</span>}
              </div>
            );
          })}
        </div>
      ))}

      <button
        className="sidebar-collapse-btn"
        onClick={onToggleCollapse}
        title={collapsed ? '사이드바 펼치기' : '사이드바 접기'}
      >
        <Icon name={collapsed ? 'chevronRight' : 'chevronLeft'} size={14} />
      </button>

      <div className="sidebar-footer">
        <SidebarCurrentUserSlot teamId={activeTeamId} userId={currentUserId} />
        {!collapsed && (
          <button
            type="button"
            style={{
              appearance: 'none', border: 0, background: 'transparent',
              padding: 4, borderRadius: 6, cursor: 'pointer',
              color: 'var(--fg-muted)', display: 'flex', alignItems: 'center',
              transition: 'color 120ms',
            }}
            title="설정 열기"
            onClick={onOpenSettings}
          >
            <Icon name="settings" size={15} />
          </button>
        )}
      </div>
    </aside>
  );
};
