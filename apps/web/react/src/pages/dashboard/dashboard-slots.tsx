import type { CSSProperties, ReactNode } from 'react';
import type { DashboardMissionLane } from '@/pages/dashboard/dashboard-view-model';
import { useStorageStatusQuery } from '@/application/queries/use-storage-status-query';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { useTeamSessionAuthority } from '@/application/authorization/use-session-authority';
import styles from '@/pages/dashboard/dashboard.module.css';

const PANEL_COLORS = [
  'var(--primary)',
  'var(--agent-design)',
  'var(--info)',
  'var(--warn)',
] as const;

// ── DashboardPanel ─────────────────────────────────────────────────────────────

export function DashboardPanel({
  label,
  colorIndex,
  headerRight,
  variant = 'accent',
  children,
}: {
  label: string;
  colorIndex?: number;
  headerRight?: ReactNode;
  variant?: 'accent' | 'section' | 'bare';
  children: ReactNode;
}) {
  const color =
    colorIndex !== undefined ? PANEL_COLORS[colorIndex % PANEL_COLORS.length] : 'var(--fg-muted)';

  return (
    <div className={styles.panel}>
      {variant === 'accent' ? (
        <div className={styles.panelHeaderAccent} style={{ color }}>
          <span className={styles.panelAccentBar} style={{ background: color }} />
          <span className={styles.panelAccentLabel}>{label}</span>
          {headerRight && <span className={styles.panelHeaderRight}>{headerRight}</span>}
        </div>
      ) : variant === 'section' ? (
        <div className={styles.panelHeaderSection}>
          <span className={styles.panelSectionLabel}>{label}</span>
          {headerRight && <span className={styles.panelHeaderRight}>{headerRight}</span>}
        </div>
      ) : null}
      <div className={styles.panelBody}>{children}</div>
    </div>
  );
}

// ── DashboardHeader ────────────────────────────────────────────────────────────

export function DashboardHeader({ onOpenDocumentEditor }: { onOpenDocumentEditor?: () => void }) {
  const activeTeamId = useProjectWorkspaceStore(state => state.activeTeamId);
  const authority = useTeamSessionAuthority(activeTeamId || undefined);
  const { data: status } = useStorageStatusQuery(authority.canManageStorage);

  function handleOpenStorage() {
    if (!status) return;
    const notionDocumentsUrl = status.endpoints.workspace.details?.['notionDocumentsUrl'];
    if (status.current === 'notion' && typeof notionDocumentsUrl === 'string') {
      window.open(notionDocumentsUrl, '_blank', 'noopener,noreferrer');
    } else if (status.current === 'obsidian') {
      window.open('obsidian://', '_self');
    }
  }

  return (
    <div className={styles.header}>
      <div className={styles.headerMeta}>
        <h2 className={styles.headerTitle}>대시보드</h2>
        <div className={styles.headerSubtitle}>
          팀 계획 문서를 읽고 <span className={styles.headerSubtitleAccent}>Mission으로 추출</span>
          한 뒤, 카드를 끌어다 내 작업에 할당하세요.
        </div>
      </div>
      <div className={styles.headerActions}>
        <button
          className={styles.actionBtn}
          onClick={onOpenDocumentEditor}
          disabled={!authority.canWrite}
          title={authority.canWrite ? undefined : '옵저버는 문서를 작성할 수 없습니다.'}
        >
          문서 작성
        </button>
        {authority.canManageStorage && (
          <button
            className={`${styles.actionBtn} ${styles.actionBtnPrimary}`}
            onClick={handleOpenStorage}
          >
            문서 저장소 열기
          </button>
        )}
      </div>
    </div>
  );
}

// ── MissionLaneSlot ────────────────────────────────────────────────────────────

export function MissionLaneSlot({
  lane,
  children,
}: {
  lane: DashboardMissionLane;
  colorIndex: number;
  children?: ReactNode;
}) {
  return (
    <div
      className={styles.missionLane}
      data-is-mine={lane.id === 'mine' ? '1' : '0'}
      style={{ '--lane-color': lane.color } as CSSProperties}
    >
      <div className={styles.laneHeaderRow}>
        <div className={styles.laneTitleGroup}>
          <span className={styles.laneAccentBar} />
          <div>
            <div className={styles.laneTitle}>{lane.label}</div>
            {lane.subtitle && <div className={styles.laneSubtitle}>{lane.subtitle}</div>}
          </div>
        </div>
        <span className={styles.laneCountChip}>{lane.count}</span>
      </div>

      <div className={styles.missionList}>
        {children ??
          Array.from({ length: lane.count }).map((_, i) => (
            <div key={i} className={styles.missionCardSkeleton}>
              <div className={styles.missionSkeletonTop} />
              <div className={styles.missionSkeletonTitle} />
              <div className={styles.missionSkeletonMeta} />
            </div>
          ))}
      </div>
    </div>
  );
}
