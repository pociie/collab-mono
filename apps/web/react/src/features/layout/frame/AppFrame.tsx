/**
 * AppFrame — 앱 전체 레이아웃 뼈대
 *
 * 원본 workspace/Collab 의 3열 구조를 그대로 유지합니다:
 *   sidebar(고정) | workspace(가변) | agent-panel(고정, 선택)
 *
 * shared/layout/app-frame.ts 의 FRAME_CSS 클래스를 사용합니다.
 * grid-template-columns 는 kit.css .frame / .frame--with-panel 이 관리합니다.
 *
 * 반응형 동작 (kit.css 미디어쿼리):
 *   ≥1281px : 3열 fullsize
 *   1100–1280px : 열 소폭 축소
 *   768–1099px  : 2열 (agent-panel 숨김)
 *   <768px      : 1열 fullscreen + sidebar 고정 드로어
 */

import { useState } from 'react';
import type { ReactNode, CSSProperties } from 'react';
import { FRAME_CSS, FRAME_BLEED_STYLE } from '@shared/layout/frame';
import styles from './app-frame.module.css';

interface AppFrameProps {
  sidebar: ReactNode;
  topbar: ReactNode;
  children: ReactNode;
  /** position:fixed overlay (SettingsPanel 등) */
  panel?: ReactNode;
  isFullBleed?: boolean;
  sidebarCollapsed?: boolean;
}

export const AppFrame = ({
  sidebar,
  topbar,
  children,
  panel,
  isFullBleed = false,
  sidebarCollapsed = false,
}: AppFrameProps) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const rootClass = [FRAME_CSS.root, styles.root, sidebarOpen ? FRAME_CSS.sidebarOpen : '']
    .filter(Boolean)
    .join(' ');

  const frameStyle = sidebarCollapsed ? ({ '--sidebar-w': '56px' } as CSSProperties) : undefined;

  return (
    <div className={rootClass} style={frameStyle} data-component="app-frame">
      {/* 열 1: 사이드바 (모바일에서는 fixed 드로어) */}
      {sidebar}

      {/* 열 2: 메인 워크스페이스 */}
      <main className={FRAME_CSS.main}>
        {/* 모바일 메뉴 토글 — topbar 내부 상단에 absolute 배치 (CSS로 제어) */}
        <button
          className={FRAME_CSS.menuToggle}
          onClick={() => setSidebarOpen(true)}
          aria-label="메뉴 열기"
        >
          <MenuIcon />
        </button>

        {topbar}

        {isFullBleed ? (
          <div style={FRAME_BLEED_STYLE}>{children}</div>
        ) : (
          <div className={FRAME_CSS.contentBody}>{children}</div>
        )}
      </main>

      {/* 모바일 sidebar 백드롭 */}
      {sidebarOpen && (
        <div className={FRAME_CSS.backdrop} onClick={() => setSidebarOpen(false)} aria-hidden />
      )}

      {/* position:fixed overlay 슬롯 (SettingsPanel 등) */}
      {panel}
    </div>
  );
};

// ─── 인라인 햄버거 아이콘 ──────────────────────────────────────────────────────

const MenuIcon = () => (
  <svg
    viewBox="0 0 16 16"
    width={16}
    height={16}
    fill="none"
    stroke="currentColor"
    strokeWidth={1.5}
    strokeLinecap="round"
  >
    <line x1="2" y1="4" x2="14" y2="4" />
    <line x1="2" y1="8" x2="14" y2="8" />
    <line x1="2" y1="12" x2="14" y2="12" />
  </svg>
);
