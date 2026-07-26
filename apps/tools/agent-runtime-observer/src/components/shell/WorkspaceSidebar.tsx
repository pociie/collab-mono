import type { WorkspaceId } from '../../observerModel';

type BaseNavItem = {
  key: string;
  label: string;
  secondaryLabel?: string;
  workspace: WorkspaceId;
  target: string;
};

type SidebarIconName =
  | 'home'
  | 'readiness'
  | 'confidence'
  | 'coordination'
  | 'workflow'
  | 'trace'
  | 'refactor'
  | 'risk'
  | 'recommendation'
  | 'queue'
  | 'data'
  | 'import'
  | 'settings';

type NavItem = BaseNavItem & {
  icon: SidebarIconName;
  children?: NavChildItem[];
};

type NavChildItem = BaseNavItem & { icon?: SidebarIconName };

const NAV_GROUPS: Array<{ label?: string; items: NavItem[] }> = [
  {
    items: [
      {
        key: 'overview',
        label: '개요',
        secondaryLabel: '전체 상태',
        icon: 'home',
        workspace: 'refactor',
        target: 'runtime-risk',
      },
    ],
  },
  {
    label: '런타임 품질',
    items: [
      {
        key: 'harness-monitor',
        label: '하네스 모니터',
        icon: 'workflow',
        workspace: 'harness',
        target: 'harness-monitor',
      },
      {
        key: 'context-readiness',
        label: '컨텍스트 준비도',
        icon: 'readiness',
        workspace: 'context',
        target: 'runtime-risk',
      },
      {
        key: 'execution-confidence',
        label: '실행 신뢰도',
        icon: 'confidence',
        workspace: 'confidence',
        target: 'runtime-risk',
      },
      {
        key: 'coordination',
        label: '조율 상태',
        icon: 'coordination',
        workspace: 'routing',
        target: 'architecture-signals',
      },
      {
        key: 'workflow-health',
        label: '워크플로 상태',
        icon: 'workflow',
        workspace: 'workflow',
        target: 'refactor-recommendations',
      },
      {
        key: 'runtime-trace',
        label: '런타임 Trace',
        icon: 'trace',
        workspace: 'trace',
        target: 'evidence-timeline',
      },
    ],
  },
  {
    label: '아키텍처 상태',
    items: [
      {
        key: 'refactor-intelligence',
        label: '리팩터링 인텔리전스',
        icon: 'refactor',
        workspace: 'refactor',
        target: 'runtime-static-correlation',
        children: [
          {
            key: 'dependency-graph',
            label: '의존성 그래프',
            workspace: 'routing',
            target: 'architecture-signals',
          },
          {
            key: 'cycle-detection',
            label: '순환 감지',
            workspace: 'routing',
            target: 'architecture-signals',
          },
          {
            key: 'hotspots',
            label: '핫스팟',
            workspace: 'refactor',
            target: 'runtime-static-correlation',
          },
          {
            key: 'test-coverage',
            label: '테스트 커버리지',
            workspace: 'refactor',
            target: 'selected-module-detail',
          },
          {
            key: 'migration-debt',
            label: '마이그레이션 부채',
            workspace: 'refactor',
            target: 'selected-module-detail',
          },
        ],
      },
    ],
  },
  {
    label: 'AI 점검',
    items: [
      {
        key: 'risk-overview',
        label: '위험 개요',
        icon: 'risk',
        workspace: 'context',
        target: 'runtime-risk',
      },
      {
        key: 'recommendations',
        label: '추천 작업',
        icon: 'recommendation',
        workspace: 'workflow',
        target: 'refactor-recommendations',
      },
      {
        key: 'budget-queue',
        label: '예산 / 큐',
        icon: 'queue',
        workspace: 'workflow',
        target: 'refactor-recommendations',
      },
    ],
  },
  {
    label: '데이터와 연동',
    items: [
      {
        key: 'data-source',
        label: '데이터 소스',
        icon: 'data',
        workspace: 'trace',
        target: 'system-status',
      },
      {
        key: 'import-report',
        label: '리포트 가져오기',
        icon: 'import',
        workspace: 'trace',
        target: 'system-status',
      },
    ],
  },
];

function SidebarIcon({ name }: { name: SidebarIconName }) {
  return (
    <svg viewBox="0 0 24 24" role="img" focusable="false" aria-hidden="true">
      {name === 'home' && (
        <>
          <path d="M4.5 10.5 12 4l7.5 6.5" />
          <path d="M6.5 10v8.5h11V10" />
          <path d="M10 18.5v-5h4v5" />
        </>
      )}
      {name === 'readiness' && (
        <>
          <circle cx="12" cy="12" r="7" />
          <path d="M8.5 12.5 11 15l4.8-6" />
        </>
      )}
      {name === 'confidence' && (
        <>
          <circle cx="12" cy="12" r="7.5" />
          <circle cx="12" cy="12" r="2.3" />
        </>
      )}
      {name === 'coordination' && (
        <>
          <circle cx="7" cy="7" r="2.2" />
          <circle cx="17" cy="7" r="2.2" />
          <circle cx="12" cy="17" r="2.2" />
          <path d="m8.8 8.5 2.3 6.4" />
          <path d="m15.2 8.5-2.3 6.4" />
          <path d="M9.3 7h5.4" />
        </>
      )}
      {name === 'workflow' && (
        <>
          <path d="M4 8h8.5" />
          <path d="M10 5.5 12.5 8 10 10.5" />
          <path d="M20 16h-8.5" />
          <path d="M14 13.5 11.5 16 14 18.5" />
        </>
      )}
      {name === 'trace' && (
        <>
          <path d="M6 6h8.5a3.5 3.5 0 0 1 0 7H9.5a3.5 3.5 0 0 0 0 7H18" />
          <path d="M16 4l2 2-2 2" />
          <path d="m16 18 2 2-2 2" />
        </>
      )}
      {name === 'refactor' && (
        <>
          <rect x="5" y="5" width="5" height="5" rx="1" />
          <rect x="14" y="5" width="5" height="5" rx="1" />
          <rect x="5" y="14" width="5" height="5" rx="1" />
          <path d="M14 16.5h5" />
          <path d="M16.5 14v5" />
        </>
      )}
      {name === 'risk' && (
        <>
          <path d="M12 5.5 20 19H4l8-13.5Z" />
          <path d="M12 10v4" />
          <path d="M12 17h.01" />
        </>
      )}
      {name === 'recommendation' && (
        <>
          <path d="M5 12h12" />
          <path d="m13 8 4 4-4 4" />
          <path d="M5 6h7" />
          <path d="M5 18h7" />
        </>
      )}
      {name === 'queue' && (
        <>
          <rect x="5" y="5" width="14" height="14" rx="2" />
          <path d="M8 9h8" />
          <path d="M8 12h8" />
          <path d="M8 15h5" />
        </>
      )}
      {name === 'data' && (
        <>
          <ellipse cx="12" cy="6.5" rx="6" ry="2.5" />
          <path d="M6 6.5v7c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v-7" />
          <path d="M6 10c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5" />
        </>
      )}
      {name === 'import' && (
        <>
          <path d="M12 4v10" />
          <path d="m8.5 10.5 3.5 3.5 3.5-3.5" />
          <path d="M5 18.5h14" />
        </>
      )}
      {name === 'settings' && (
        <>
          <circle cx="12" cy="12" r="3" />
          <path d="M12 4.5v2" />
          <path d="M12 17.5v2" />
          <path d="M4.5 12h2" />
          <path d="M17.5 12h2" />
          <path d="m6.7 6.7 1.4 1.4" />
          <path d="m15.9 15.9 1.4 1.4" />
          <path d="m17.3 6.7-1.4 1.4" />
          <path d="m8.1 15.9-1.4 1.4" />
        </>
      )}
    </svg>
  );
}

export function WorkspaceSidebar(props: {
  activeKey: string;
  onSelect(workspace: WorkspaceId, target: string, key: string): void;
}) {
  return (
    <aside
      className="workspace-sidebar"
      data-component="shell-sidebar"
      aria-label="Observer 워크스페이스"
    >
      <div className="brand-lockup" data-component="sidebar-brand">
        <span className="brand-mark" data-component="sidebar-brand-mark" aria-hidden="true">
          <SidebarIcon name="home" />
        </span>
        <span className="brand-copy" data-component="sidebar-brand-copy">
          <strong>에이전트 런타임 Observer</strong>
        </span>
      </div>
      <nav className="workspace-nav" data-component="sidebar-nav" aria-label="대시보드 섹션">
        {NAV_GROUPS.map((group, groupIndex) => (
          <div
            key={group.label ?? `primary-${groupIndex}`}
            className="nav-group"
            data-component="sidebar-nav-group"
          >
            {group.label && (
              <span className="nav-group-label" data-component="sidebar-nav-group-label">
                {group.label}
              </span>
            )}
            {group.items.map(item => {
              const childIsActive =
                item.children?.some(child => child.key === props.activeKey) ?? false;
              const isActive = item.key === props.activeKey;
              const isOpen = Boolean(item.children?.length);

              return (
                <div key={item.key} className={isOpen ? 'nav-tree open' : 'nav-tree'}>
                  <button
                    type="button"
                    className={
                      isActive || childIsActive
                        ? 'nav-link active'
                        : isOpen
                          ? 'nav-link parent-open'
                          : 'nav-link'
                    }
                    data-component="sidebar-nav-link"
                    data-active={isActive || childIsActive}
                    aria-current={isActive ? 'page' : undefined}
                    aria-expanded={isOpen ? true : undefined}
                    onClick={() => props.onSelect(item.workspace, item.target, item.key)}
                  >
                    <span className="nav-icon" data-component="sidebar-nav-icon" aria-hidden="true">
                      <SidebarIcon name={item.icon} />
                    </span>
                    <span className="nav-copy" data-component="sidebar-nav-copy">
                      <span>{item.label}</span>
                      {item.secondaryLabel && <em>{item.secondaryLabel}</em>}
                    </span>
                  </button>
                  {item.children && (
                    <div
                      className="nav-children"
                      data-component="sidebar-nav-children"
                      aria-label={`${item.label} views`}
                    >
                      {item.children.map(child => (
                        <button
                          key={child.key}
                          type="button"
                          className={
                            child.key === props.activeKey
                              ? 'nav-link nav-child active'
                              : 'nav-link nav-child'
                          }
                          data-component="sidebar-nav-child"
                          data-active={child.key === props.activeKey}
                          aria-current={child.key === props.activeKey ? 'page' : undefined}
                          onClick={() => props.onSelect(child.workspace, child.target, child.key)}
                        >
                          <span className="nav-child-spacer" aria-hidden="true" />
                          <span className="nav-copy" data-component="sidebar-nav-copy">
                            <span>{child.label}</span>
                            {child.secondaryLabel && <em>{child.secondaryLabel}</em>}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="sidebar-note" data-component="sidebar-settings-note">
        <span
          className="sidebar-note-icon"
          data-component="sidebar-settings-icon"
          aria-hidden="true"
        >
          <SidebarIcon name="settings" />
        </span>
        <span className="sidebar-note-copy" data-component="sidebar-settings-copy">
          <strong>설정</strong>
          <span>Settings</span>
        </span>
      </div>
    </aside>
  );
}
