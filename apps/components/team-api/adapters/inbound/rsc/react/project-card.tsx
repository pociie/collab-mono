import type { CSSProperties } from 'react';

export type ProjectStatusView = 'active' | 'archived';

export type ProjectView = {
  id: string;
  name: string;
  description?: string;
  color?: string;
  status: ProjectStatusView;
  /** 연결된 레포지토리 수 */
  repositoryCount: number;
  /** 활성 에이전트 수 */
  activeAgentCount: number;
  /** 활성 워크 에어리어 수 */
  activeWorkAreaCount: number;
};

export type ProjectCardClassNames = {
  root?: string;
  colorBar?: string;
  body?: string;
  header?: string;
  name?: string;
  statusBadge?: string;
  description?: string;
  statList?: string;
  statItem?: string;
  statValue?: string;
  statLabel?: string;
};

const STATUS_LABEL: Record<ProjectStatusView, string> = {
  active:   '활성',
  archived: '보관',
};

export function ProjectCard({
  project,
  classNames = {},
}: {
  project: ProjectView;
  classNames?: ProjectCardClassNames;
}) {
  const rootStyle = {
    '--project-color': project.color ?? 'var(--fg-subtle)',
  } as CSSProperties;

  return (
    <div
      className={classNames.root}
      style={rootStyle}
      data-status={project.status}
    >
      <div className={classNames.colorBar} />

      <div className={classNames.body}>
        <div className={classNames.header}>
          <span className={classNames.name}>{project.name}</span>
          <span className={classNames.statusBadge}>
            {STATUS_LABEL[project.status]}
          </span>
        </div>

        {project.description && (
          <div className={classNames.description}>{project.description}</div>
        )}

        <div className={classNames.statList}>
          <div className={classNames.statItem}>
            <span className={classNames.statValue}>{project.repositoryCount}</span>
            <span className={classNames.statLabel}>저장소</span>
          </div>
          <div className={classNames.statItem}>
            <span className={classNames.statValue}>{project.activeAgentCount}</span>
            <span className={classNames.statLabel}>에이전트</span>
          </div>
          <div className={classNames.statItem}>
            <span className={classNames.statValue}>{project.activeWorkAreaCount}</span>
            <span className={classNames.statLabel}>작업 영역</span>
          </div>
        </div>
      </div>
    </div>
  );
}
