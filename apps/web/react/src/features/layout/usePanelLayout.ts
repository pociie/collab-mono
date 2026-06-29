/**
 * usePanelLayout — 드래그/리사이즈 패널 레이아웃 상태 훅
 *
 * shared/layout/panel-layout.ts 의 PanelDef 배열을 입력받아
 * 런타임 PanelState 배열(크기 + 순서)을 관리합니다.
 *
 * 반환값:
 *  - panels      : 현재 순서로 정렬된 패널 상태 배열
 *  - startResize : 리사이즈 핸들 pointerdown 핸들러 팩토리
 *  - reorder     : @dnd-kit onDragEnd 에서 호출하는 순서 변경 함수
 *  - resetSizes  : 초기 크기로 리셋
 */

import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import type { PanelDef, PanelState } from '@shared/workspace/panel-layout';

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

function initStates(defs: readonly PanelDef[]): PanelState[] {
  return defs.map((d, i) => ({ id: d.id, size: d.defaultSize, order: i }));
}

function loadStates(defs: readonly PanelDef[], storageKey?: string): PanelState[] {
  const fallback = initStates(defs);
  if (!storageKey) return fallback;
  try {
    const raw = localStorage.getItem(`panel-layout:${storageKey}`);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as PanelState[];
    const expected = new Set(defs.map(def => def.id));
    if (
      parsed.length === defs.length &&
      parsed.every(panel => expected.has(panel.id) && Number.isFinite(panel.size))
    ) {
      return parsed;
    }
  } catch (error) {
    void error;
  }
  return fallback;
}

export function usePanelLayout(
  defs: readonly PanelDef[],
  direction: 'horizontal' | 'vertical' = 'horizontal',
  storageKey?: string,
) {
  const stableDefs = useMemo(() => defs, [defs]);
  const [panels, setPanels] = useState<PanelState[]>(() => initStates(stableDefs));
  const [storageRestored, setStorageRestored] = useState(false);
  const containerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setPanels(loadStates(stableDefs, storageKey));
    setStorageRestored(true);
  }, [stableDefs, storageKey]);

  useEffect(() => {
    if (!storageKey || !storageRestored) return;
    try {
      localStorage.setItem(`panel-layout:${storageKey}`, JSON.stringify(panels));
    } catch (error) {
      void error;
    }
  }, [panels, storageKey, storageRestored]);

  // ── 리사이즈 핸들 ──────────────────────────────────────────────────────────
  // idx: 핸들 왼쪽(위) 패널 인덱스 (sorted 기준)
  const startResize = useCallback(
    (idx: number) => (e: React.PointerEvent) => {
      e.preventDefault();
      const container = containerRef.current;
      if (!container) return;

      const rect = container.getBoundingClientRect();
      const totalPx = direction === 'horizontal' ? rect.width : rect.height;
      const startPos = direction === 'horizontal' ? e.clientX : e.clientY;

      // 리사이즈 시작 시점의 크기 스냅샷
      const sortedSnapshot = [...panels].sort((a, b) => a.order - b.order);
      const leftDef  = stableDefs.find(d => d.id === sortedSnapshot[idx].id)!;
      const rightDef = stableDefs.find(d => d.id === sortedSnapshot[idx + 1].id)!;
      const leftSize0  = sortedSnapshot[idx].size;
      const rightSize0 = sortedSnapshot[idx + 1].size;
      const combined   = leftSize0 + rightSize0;

      const onMove = (ev: PointerEvent) => {
        const pos   = direction === 'horizontal' ? ev.clientX : ev.clientY;
        const deltaPct = ((pos - startPos) / totalPx) * 100;
        const newLeft  = clamp(
          leftSize0 + deltaPct,
          leftDef.minSize  ?? 10,
          Math.min(combined - (rightDef.minSize ?? 10), leftDef.maxSize ?? 90),
        );
        const newRight = combined - newLeft;

        setPanels(prev => {
          const next = [...prev];
          const li = next.findIndex(p => p.id === sortedSnapshot[idx].id);
          const ri = next.findIndex(p => p.id === sortedSnapshot[idx + 1].id);
          next[li] = { ...next[li], size: newLeft };
          next[ri] = { ...next[ri], size: newRight };
          return next;
        });
      };

      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup',   onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup',   onUp);
    },
    [panels, stableDefs, direction],
  );

  // ── 드래그 재배치 (@dnd-kit onDragEnd 에서 호출) ─────────────────────────
  const reorder = useCallback((fromId: string, toId: string) => {
    if (fromId === toId) return;
    setPanels(prev => {
      const next = prev.map(p => ({ ...p }));
      const from = next.find(p => p.id === fromId)!;
      const to   = next.find(p => p.id === toId)!;
      [from.order, to.order] = [to.order, from.order];
      return next;
    });
  }, []);

  // ── 초기 크기로 리셋 ───────────────────────────────────────────────────────
  const resetSizes = useCallback(() => {
    setPanels(initStates(stableDefs));
  }, [stableDefs]);

  // 현재 순서로 정렬된 패널 배열 반환
  const sorted = [...panels].sort((a, b) => a.order - b.order);

  return { panels: sorted, containerRef, startResize, reorder, resetSizes };
}
