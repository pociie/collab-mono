/**
 * Collab.AI — 드래그 가능 패널 레이아웃 계약
 *
 * 각 프레임워크 구현체는 이 계약을 읽어 자신의 방식으로
 * 드래그(재배치) + 리사이즈(크기 조정) 패널을 구현합니다.
 */

/** 패널 행동 제약 — HOC가 읽어 drag handle / resize handle / 접기 버튼을 조건 렌더링 */
export interface SlotConstraint {
  /** false 로 설정하면 drag handle 비활성화 (기본 true) */
  movable?:     boolean;
  /** false 로 설정하면 resize handle 숨김 (기본 true) */
  resizable?:   boolean;
  /** true 로 설정하면 패널 우측 상단에 접기 버튼 추가 (기본 false) */
  collapsible?: boolean;
}

/** 패널 하나의 초기 정의 */
export interface PanelDef extends SlotConstraint {
  /** 패널 식별자 — 순서 변경 후에도 내용을 추적하는 기준 */
  id: string;
  /** 기본 크기 비율 (모든 패널 합산 = 100) */
  defaultSize: number;
  /** 최소 크기 % — 기본 10 */
  minSize?: number;
  /** 최대 크기 % — 기본 90 */
  maxSize?: number;
}

/** 런타임 패널 상태 */
export interface PanelState {
  id: string;
  /** 현재 크기 비율 */
  size: number;
  /** 현재 표시 순서 (0-based) */
  order: number;
}

/** 패널 레이아웃 전체 계약 */
export interface PanelLayoutDef {
  direction: 'horizontal' | 'vertical';
  panels: readonly PanelDef[];
}

/** 패널 CSS 클래스 계약 */
export const PANEL_CSS = {
  root:            'panel-layout',
  rootH:           'panel-layout--h',
  rootV:           'panel-layout--v',
  rootDragging:    'panel-layout--dragging',
  panel:           'panel-layout__panel',
  panelDragging:   'panel-layout__panel--dragging',
  panelDropTarget: 'panel-layout__panel--drop-target',
  dragHandle:      'panel-layout__drag-handle',
  resizeHandle:    'panel-layout__resize-handle',
  resizeActive:    'panel-layout__resize-handle--active',
} as const;

/** 패널 레이아웃 CSS */
export const PANEL_STYLES_CSS = `
  /* ─── Root ────────────────────────────────────────────────── */
  .panel-layout {
    display: flex;
    flex: 1;
    min-height: 0;
    overflow: visible;
  }
  .panel-layout--h { flex-direction: row;    gap: 0; }
  .panel-layout--v { flex-direction: column; gap: 0; }

  .panel-layout__panel {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    position: relative;
    border-radius: 10px;
  }
  .panel-layout__collapse {
    position: absolute;
    top: 10px;
    right: 8px;
    z-index: 4;
    width: 22px;
    height: 22px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--bg-elev-1);
    color: var(--fg-muted);
    cursor: pointer;
    font: 700 11px/1 var(--font-sans);
  }
  .panel-layout__collapse:hover {
    color: var(--fg);
    border-color: var(--border-strong);
  }

  /* ─── Top drag handle (패널 재배치) ───────────────────────── */
  /* 기본: 투명. 패널 hover 시 미세한 상단 선으로만 표시 */
  .panel-layout__drag-handle {
    height: 8px;
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    cursor: grab;
    z-index: 2;
  }
  .panel-layout__drag-handle::after {
    content: '';
    position: absolute;
    left: 20%; right: 20%;
    top: 3px;
    height: 2px;
    border-radius: 999px;
    background: transparent;
    transition: background 240ms ease, opacity 240ms ease;
  }
  .panel-layout__panel:hover .panel-layout__drag-handle::after {
    background: var(--primary);
    opacity: 0.3;
  }
  .panel-layout__drag-handle:hover::after {
    background: var(--primary);
    opacity: 0.75;
  }
  .panel-layout__drag-handle:active { cursor: grabbing; }

  /* ─── Resize handle (패널 크기 조정) ──────────────────────── */
  /* 기본: 완전 투명. hover 시 1px 선만 표시 */
  .panel-layout--h .panel-layout__resize-handle {
    width: 16px;
    cursor: col-resize;
    flex-shrink: 0;
    background: transparent;
    position: relative;
    z-index: 5;
  }
  .panel-layout--v .panel-layout__resize-handle {
    height: 16px;
    cursor: row-resize;
    flex-shrink: 0;
    background: transparent;
    position: relative;
    z-index: 5;
  }
  /* hit-area 확장 */
  .panel-layout__resize-handle::before {
    content: '';
    position: absolute;
    inset: 0;
    margin: 0 -4px;
  }
  .panel-layout--v .panel-layout__resize-handle::before {
    margin: -4px 0;
  }
  /* 1px 시각 선 */
  .panel-layout__resize-handle::after {
    content: '';
    position: absolute;
    top: 0; bottom: 0;
    left: calc(50% - 0.5px);
    width: 1px;
    border-radius: 1px;
    background: transparent;
    transition: background 220ms ease, opacity 220ms ease;
    pointer-events: none;
  }
  .panel-layout--v .panel-layout__resize-handle::after {
    top: calc(50% - 0.5px);
    bottom: auto;
    left: 0; right: 0;
    width: auto;
    height: 1px;
  }
  .panel-layout__resize-handle:hover::after {
    background: var(--primary);
    opacity: 0.55;
  }
  .panel-layout__resize-handle--active::after {
    opacity: 0;
  }
  /* active 시: 전체 트랙을 primary tint로 채움 */
  .panel-layout__resize-handle--active {
    background: var(--primary-soft, rgba(142,151,232,0.18));
    border-radius: 4px;
  }

  /* 패널 재배치 드래그 중: resize handle 선 숨김 */
  .panel-layout--dragging .panel-layout__resize-handle::after {
    opacity: 0;
    transition: opacity 120ms ease;
  }
  .panel-layout--dragging .panel-layout__drag-handle::after {
    opacity: 0;
    transition: opacity 120ms ease;
  }

  /* ─── 드래그 중인 패널 ─────────────────────────────────────── */
  .panel-layout__panel--dragging {
    opacity: 0.3;
    pointer-events: none;
  }

  /* ─── 드롭 대상 패널 (swap preview) ──────────────────────── */
  .panel-layout__panel--drop-target {
    outline: 2px solid var(--primary);
    outline-offset: -2px;
    border-radius: 10px;
  }
  .panel-layout__panel--drop-target::after {
    content: '';
    position: absolute;
    inset: 0;
    background: var(--primary);
    opacity: 0.06;
    pointer-events: none;
    border-radius: 10px;
  }

  @media (max-width: 900px) {
    .panel-layout--h {
      flex-direction: column;
      overflow: auto;
    }
    .panel-layout--h > .panel-layout__panel {
      flex-basis: min(480px, 65vh) !important;
      min-height: 320px;
    }
    .panel-layout--h > .panel-layout__resize-handle {
      display: none;
    }
  }
`;
