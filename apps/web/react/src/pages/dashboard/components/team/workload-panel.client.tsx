'use client';
import { useWorkloadProjection } from '@/application/selectors/workload-projection';
import { DashboardPanel } from '@/pages/dashboard/dashboard-slots';
import styles from '@/pages/dashboard/dashboard.module.css';

const DEFAULT_CAPACITY = 5;

const AVATAR_COLORS = ['#8E97E8', '#D070BC', '#5BA4FF', '#A78AF8', '#4DC8A0', '#F09060'];

function nameInitials(displayName: string): string {
  return displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0]!.toUpperCase())
    .join('');
}

function hashColor(userId: string): string {
  let h = 0;
  for (let i = 0; i < userId.length; i++) {
    h = (h * 31 + userId.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[h % AVATAR_COLORS.length]!;
}

function loadTone(ratio: number): string {
  if (ratio >= 0.95) return 'var(--danger)';
  if (ratio >= 0.7) return 'var(--warn)';
  if (ratio >= 0.3) return 'var(--success)';
  return 'var(--fg-subtle)';
}

export function WorkloadPanel() {
  const rows = useWorkloadProjection();
  const capacity = rows[0]?.capacityDays ?? DEFAULT_CAPACITY;
  const capacityHours = rows[0]?.capacityHours ?? capacity * 8;

  return (
    <DashboardPanel
      label="팀 워크로드"
      variant="section"
      headerRight={<span className={styles.workloadCaption}>주당 {capacityHours}h 기준</span>}
    >
      {rows.length === 0 ? (
        <p className={styles.workloadCaption} style={{ padding: '12px 0' }}>
          워크스페이스 스냅샷을 불러오는 중입니다…
        </p>
      ) : (
        <div className={styles.workloadList}>
          {rows.map(row => {
            const ratio = capacity > 0 ? row.estimatedDays / capacity : 0;
            const tone = loadTone(ratio);
            const over = ratio > 1;
            const fillPct = Math.min(100, ratio * 100);
            const color = hashColor(row.userId);

            return (
              <div key={row.userId} className={styles.workloadRow}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    background: color,
                    color: '#fff',
                    fontSize: 10,
                    fontWeight: 700,
                    flexShrink: 0,
                    userSelect: 'none',
                  }}
                >
                  {nameInitials(row.displayName)}
                </span>
                <div className={styles.workloadInfo}>
                  <div className={styles.workloadInfoTop}>
                    <div className={styles.workloadNameGroup}>
                      <span className={styles.workloadName}>{row.displayName}</span>
                      <span className={styles.workloadRole}>{row.role}</span>
                    </div>
                    <div className={styles.workloadLoadGroup}>
                      <span className={styles.workloadLoadValue} style={{ color: tone }}>
                        {row.estimatedHours.toFixed(1)}h
                      </span>
                      <span className={styles.workloadLoadCapacity}>/ {capacityHours}h</span>
                    </div>
                  </div>
                  <div className={styles.workloadTrack}>
                    <div
                      className={styles.workloadFill}
                      style={{ width: `${fillPct}%`, background: tone }}
                    />
                    {over && (
                      <div
                        className={styles.workloadOverload}
                        style={{ width: `${(ratio - 1) * 100}%` }}
                      />
                    )}
                  </div>
                </div>
                <span className={styles.workloadCount}>{row.activeMissionCount}건</span>
              </div>
            );
          })}
        </div>
      )}
    </DashboardPanel>
  );
}
