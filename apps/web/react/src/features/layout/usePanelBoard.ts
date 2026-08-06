import { useState, useCallback, useEffect, useMemo } from 'react';
import { arrayMove } from '@dnd-kit/sortable';
import type { PanelLayoutDef } from '@shared/workspace/panel-layout';

// ─── Types ───────────────────────────────────────────────────────────────────

type SlotState = {
  panelId: string;
  sectionId: string;
  order: number;
};

type BoardState = {
  sectionOrder: string[];
  slots: SlotState[];
};

// ─── Init ─────────────────────────────────────────────────────────────────────

function buildInitial(defs: Record<string, PanelLayoutDef>): BoardState {
  const sectionOrder = Object.keys(defs);
  const slots: SlotState[] = [];
  Object.entries(defs).forEach(([sectionId, def]) => {
    def.panels.forEach((p, i) => slots.push({ panelId: p.id, sectionId, order: i }));
  });
  return { sectionOrder, slots };
}

function loadState(key: string, fallback: BoardState): BoardState {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed: BoardState = JSON.parse(raw);
      // Validate: all original section/panel IDs must exist
      const allSections = new Set(fallback.sectionOrder);
      const allPanels = new Set(fallback.slots.map(s => s.panelId));
      const ok =
        parsed.sectionOrder.every(id => allSections.has(id)) &&
        parsed.slots.every(s => allPanels.has(s.panelId) && allSections.has(s.sectionId));
      if (ok) return parsed;
    }
  } catch (error) {
    void error;
  }
  return fallback;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

/**
 * usePanelBoard
 *
 * 섹션 순서와 패널의 섹션 배치를 관리합니다.
 * 같은 섹션 내 패널 재배치와 섹션 간 패널 교환을 모두 처리합니다.
 */
export function usePanelBoard(
  sectionDefs: Record<string, PanelLayoutDef>,
  storageKey = 'collab:panel-board',
) {
  const initial = useMemo(() => buildInitial(sectionDefs), [sectionDefs]);
  const [state, setState] = useState<BoardState>(initial);

  // 서버와 첫 client render는 같은 기본 계약을 사용하고 저장 상태는 hydration 후 복원한다.
  useEffect(() => {
    setState(loadState(storageKey, initial));
  }, [initial, storageKey]);

  /** 섹션 순서 변경 */
  const reorderSections = useCallback(
    (fromId: string, toId: string) => {
      setState(prev => {
        const from = prev.sectionOrder.indexOf(fromId);
        const to = prev.sectionOrder.indexOf(toId);
        if (from === -1 || to === -1) return prev;
        const next = { ...prev, sectionOrder: arrayMove(prev.sectionOrder, from, to) };
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch (error) {
          void error;
        }
        return next;
      });
    },
    [storageKey],
  );

  /**
   * 두 패널 교환.
   * - 같은 섹션: 순서(order)만 스왑
   * - 다른 섹션: sectionId + order 스왑 (행 간 이동)
   */
  const swapPanels = useCallback(
    (panelA: string, panelB: string) => {
      setState(prev => {
        const a = prev.slots.find(s => s.panelId === panelA);
        const b = prev.slots.find(s => s.panelId === panelB);
        if (!a || !b) return prev;
        const next: BoardState = {
          ...prev,
          slots: prev.slots.map(s => {
            if (s.panelId === panelA) return { ...s, sectionId: b.sectionId, order: b.order };
            if (s.panelId === panelB) return { ...s, sectionId: a.sectionId, order: a.order };
            return s;
          }),
        };
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch (error) {
          void error;
        }
        return next;
      });
    },
    [storageKey],
  );

  /** 특정 섹션에 속한 패널 ID 목록 (순서대로) */
  function getPanelsForSection(sectionId: string): string[] {
    return state.slots
      .filter(s => s.sectionId === sectionId)
      .sort((a, b) => a.order - b.order)
      .map(s => s.panelId);
  }

  /** 패널이 속한 섹션 ID */
  function sectionOfPanel(panelId: string): string | undefined {
    return state.slots.find(s => s.panelId === panelId)?.sectionId;
  }

  return {
    sectionOrder: state.sectionOrder,
    getPanelsForSection,
    sectionOfPanel,
    reorderSections,
    swapPanels,
    /** 전체 패널 ID 목록 */
    allPanelIds: state.slots.map(s => s.panelId),
  };
}

export type PanelBoardHandle = ReturnType<typeof usePanelBoard>;
