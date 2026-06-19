/**
 * Collab.AI — Component style-var contracts
 *
 * 각 컴포넌트가 외부에서 오버라이드할 수 있는 CSS 변수를 타입으로 정의합니다.
 * App.tsx 에서 useStyleVars() 훅에 이 타입의 값을 넘기면 됩니다.
 *
 * 참조: shared/styles/component-vars.css (기본값)
 */

export interface SidebarStyleVars {
  '--sidebar-section-label-fs'?:   string;
  '--sidebar-switcher-radius'?:    string;
  '--sidebar-switcher-pad'?:       string;
  '--sidebar-team-badge-size'?:    string;
  '--sidebar-team-badge-radius'?:  string;
  '--sidebar-team-badge-fs'?:      string;
  '--sidebar-team-row-h'?:         string;
  '--sidebar-team-row-radius'?:    string;
  '--sidebar-team-row-fs'?:        string;
  '--sidebar-team-dot-size'?:      string;
  '--sidebar-member-fs'?:          string;
}

export interface TopbarStyleVars {
  '--topbar-sub-fs'?: string;
}

export interface PanelStyleVars {
  '--panel-resize-handle-size'?:   string;
  '--panel-resize-handle-color'?:  string;
  '--panel-drag-handle-h'?:        string;
}

export interface AppFrameStyleVars {
  '--frame-grid-cols'?: string;
}

/** App.tsx 에서 useStyleVars 에 전달하는 최상위 스타일 오버라이드 맵 */
export interface ShellStyleVars
  extends SidebarStyleVars,
          TopbarStyleVars,
          PanelStyleVars,
          AppFrameStyleVars {}

/** CSS 변수 맵 — Record<string, string> 의 타입-안전 alias */
export type CSSVarMap = Record<string, string>;
