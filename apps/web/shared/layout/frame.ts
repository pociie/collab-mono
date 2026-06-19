/**
 * Collab.AI — AppFrame 레이아웃 계약
 *
 * 기존 app-shell.ts 를 대체합니다.
 * 프레임워크 구현체는 이 CSS 클래스 맵과 슬롯 정의를 사용해
 * AppFrame 컴포넌트를 구현합니다.
 *
 * 레이아웃 구조:
 *   .frame (CSS grid: --frame-grid-cols)
 *   ├── [sidebar]   → .frame__sidebar
 *   └── .frame__main
 *       ├── [topbar]  → .frame__topbar (height: --topbar-h)
 *       └── [content] → .frame__body (padded) 또는 .frame__body--bleed (full)
 *
 * [panel] 은 position:fixed overlay (TweaksPanel 등)
 */

export const FRAME_SLOTS = ['sidebar', 'topbar', 'content', 'agentPanel', 'panel'] as const;
export type FrameSlot = (typeof FRAME_SLOTS)[number];

export const FRAME_CSS = {
  // 루트 grid 컨테이너
  root:            'frame',
  rootWithPanel:   'frame--with-panel',   // agent-panel 슬롯이 있을 때 3열
  sidebarOpen:     'frame--sidebar-open', // 모바일: sidebar 드로어 열림

  // 열(슬롯) 클래스 — kit.css 기존 클래스명 유지
  sidebar:         'sidebar',
  main:            'workspace',
  topbar:          'topbar',
  contentBody:     'workspace-body',
  agentPanel:      'agent-panel',

  // 모바일 UI 요소
  menuToggle:      'frame__menu-toggle',
  backdrop:        'frame__backdrop',
} as const;

/** CSS 변수로 grid-template-columns 를 참조할 때 사용 (inline style 불필요, kit.css 가 관리) */
export const FRAME_GRID = 'var(--frame-grid-cols)' as const;

export const FRAME_BLEED_STYLE = {
  flex: 1,
  minHeight: 0,
  overflow: 'hidden',
} as const;
