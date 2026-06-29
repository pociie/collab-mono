import { useState, useCallback, useMemo } from 'react';
import type { ReactNode } from 'react';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
  type DragOverEvent,
  type CollisionDetection,
} from '@dnd-kit/core';
import { LayoutBoardSignalContext } from '@/features/layout/layout-board-context';
import type { BoardSignal } from '@/features/layout/layout-board-context';

// ─── LayoutBoard ──────────────────────────────────────────────────────────────

interface LayoutBoardProps {
  children: ReactNode;
  sectionIds: string[];
  onSectionReorder: (from: string, to: string) => void;
  onPanelSwap: (a: string, b: string) => void;
  getPanelsForSection: (sectionId: string) => string[];
}

/**
 * LayoutBoard
 *
 * 모든 섹션/패널 drag를 하나의 DndContext로 통합합니다.
 * - 섹션 drag → onSectionReorder
 * - 패널 drag (같은 행 / 다른 행) → onPanelSwap
 *
 * 섹션 ID와 패널 ID가 겹치지 않아야 합니다.
 */
export function LayoutBoard({
  children,
  sectionIds,
  onSectionReorder,
  onPanelSwap,
  getPanelsForSection,
}: LayoutBoardProps) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [overId,     setOverId]     = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  const sectionSet = useMemo(() => new Set(sectionIds), [sectionIds]);

  // 섹션 drag → 섹션 대상만, 패널 drag → 패널 대상만
  const collisionDetection: CollisionDetection = useCallback((args) => {
    const isSection = sectionSet.has(args.active.id as string);
    return closestCenter({
      ...args,
      droppableContainers: args.droppableContainers.filter(c =>
        isSection
          ? sectionSet.has(c.id as string)
          : !sectionSet.has(c.id as string),
      ),
    });
  }, [sectionSet]);

  function handleDragStart({ active }: DragStartEvent) {
    setDraggingId(active.id as string);
  }
  function handleDragOver({ over }: DragOverEvent) {
    setOverId((over?.id as string) ?? null);
  }
  function handleDragEnd({ active, over }: DragEndEvent) {
    const aId = active.id as string;
    const oId = over?.id as string | undefined;
    setDraggingId(null);
    setOverId(null);
    if (!oId || aId === oId) return;
    if (sectionSet.has(aId)) {
      onSectionReorder(aId, oId);
    } else {
      onPanelSwap(aId, oId);
    }
  }

  const signal: BoardSignal = useMemo(
    () => ({ draggingId, overId, getPanelsForSection }),
    [draggingId, overId, getPanelsForSection],
  );

  return (
    <LayoutBoardSignalContext.Provider value={signal}>
      <DndContext
        sensors={sensors}
        collisionDetection={collisionDetection}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        {children}
      </DndContext>
    </LayoutBoardSignalContext.Provider>
  );
}
