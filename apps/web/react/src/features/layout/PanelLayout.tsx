import { useEffect, useState } from 'react';
import type { ReactNode, CSSProperties } from 'react';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
  type DragEndEvent,
  type DragStartEvent,
  type DragOverEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  horizontalListSortingStrategy,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { PANEL_CSS, PANEL_STYLES_CSS } from '@shared/workspace/panel-layout';
import type { PanelDef, PanelLayoutDef } from '@shared/workspace/panel-layout';
import { usePanelLayout } from '@/features/layout/usePanelLayout';

// ─── SortablePanel ────────────────────────────────────────────────────────────

interface SortablePanelProps {
  id: string;
  size: number;
  direction: 'horizontal' | 'vertical';
  children: ReactNode;
  definition: PanelDef;
  onResizeStart?: (e: React.PointerEvent) => void;
  isLast: boolean;
  isDropTarget: boolean;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

const SortablePanel = ({
  id, size, direction, children, definition, onResizeStart, isLast, isDropTarget,
  collapsed, onToggleCollapse,
}: SortablePanelProps) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id, disabled: definition.movable === false });

  const panelStyle: CSSProperties = {
    flex: collapsed ? '0 0 42px' : size,
    transform: CSS.Transform.toString(transform),
    transition,
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    minWidth: 0,
    minHeight: 0,
    overflow: 'hidden',
  };

  const cls = [
    PANEL_CSS.panel,
    isDragging   ? PANEL_CSS.panelDragging   : '',
    isDropTarget ? PANEL_CSS.panelDropTarget : '',
  ].filter(Boolean).join(' ');

  return (
    <>
      <div
        ref={setNodeRef}
        style={panelStyle}
        className={cls}
        data-panel-id={id}
      >
        {definition.movable !== false && (
          <div className={PANEL_CSS.dragHandle} {...attributes} {...listeners} />
        )}
        {definition.collapsible && (
          <button
            type="button"
            className="panel-layout__collapse"
            onClick={onToggleCollapse}
            aria-label={collapsed ? `${id} 패널 펼치기` : `${id} 패널 접기`}
            title={collapsed ? '패널 펼치기' : '패널 접기'}
          >
            {direction === 'horizontal'
              ? (collapsed ? '>' : '<')
              : (collapsed ? 'v' : '^')}
          </button>
        )}
        {!collapsed && (
          <div style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
            {children}
          </div>
        )}
      </div>

      {!isLast && onResizeStart && (
        <ResizeHandle direction={direction} onPointerDown={onResizeStart} />
      )}
    </>
  );
};

// ─── ResizeHandle ─────────────────────────────────────────────────────────────

const ResizeHandle = ({
  direction,
  onPointerDown,
}: {
  direction: 'horizontal' | 'vertical';
  onPointerDown: (e: React.PointerEvent) => void;
}) => {
  const [active, setActive] = useState(false);

  return (
    <div
      className={`${PANEL_CSS.resizeHandle}${active ? ` ${PANEL_CSS.resizeActive}` : ''}`}
      onPointerDown={e => {
        setActive(true);
        const up = () => { setActive(false); window.removeEventListener('pointerup', up); };
        window.addEventListener('pointerup', up);
        onPointerDown(e);
      }}
      title={direction === 'horizontal' ? '드래그 — 좌우 크기 조정' : '드래그 — 상하 크기 조정'}
    />
  );
};

// ─── PanelLayout ──────────────────────────────────────────────────────────────

export interface PanelContent {
  id: string;
  content: ReactNode;
}

interface PanelLayoutProps {
  layoutDef: PanelLayoutDef;
  panels: PanelContent[];
  /**
   * 외부 DndContext(LayoutBoard)를 사용할 때 주입합니다.
   * 제공되면 내부 DndContext를 생성하지 않습니다.
   */
  externalDrag?: { draggingId: string | null; overId: string | null };
  storageKey?: string;
}

export const PanelLayout = ({
  layoutDef,
  panels: panelContents,
  externalDrag,
  storageKey,
}: PanelLayoutProps) => {
  const { direction, panels: defs } = layoutDef;
  const { panels, containerRef, startResize, reorder } = usePanelLayout(defs, direction, storageKey);
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    if (!storageKey) {
      setCollapsedIds(new Set());
      return;
    }
    try {
      const raw = localStorage.getItem(`panel-layout:${storageKey}:collapsed`);
      setCollapsedIds(raw ? new Set(JSON.parse(raw) as string[]) : new Set());
    } catch {
      setCollapsedIds(new Set());
    }
  }, [storageKey]);

  // 내부 drag 상태 (externalDrag가 없을 때만 사용)
  const [internalDraggingId, setInternalDraggingId] = useState<string | null>(null);
  const [internalOverId,     setInternalOverId]     = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  );

  const draggingId = externalDrag ? externalDrag.draggingId : internalDraggingId;
  const overId     = externalDrag ? externalDrag.overId     : internalOverId;

  const sortedIds = panels.map(p => p.id);
  const strategy  = direction === 'horizontal'
    ? horizontalListSortingStrategy
    : verticalListSortingStrategy;

  const setContainerRef = (el: HTMLDivElement | null) => {
    (containerRef as React.MutableRefObject<HTMLElement | null>).current = el;
  };

  // 패널 목록 + drop-target 계산
  const panelRows = panels.map((panel, idx) => {
    const content      = panelContents.find(c => c.id === panel.id);
    const definition   = defs.find(def => def.id === panel.id) ?? defs[idx];
    const nextPanel    = panels[idx + 1];
    const nextDef      = nextPanel ? defs.find(def => def.id === nextPanel.id) : undefined;
    const collapsed    =
      definition.collapsible === true && collapsedIds.has(panel.id);
    const isDropTarget = draggingId !== null && overId === panel.id && overId !== draggingId;
    const canResize = !collapsed &&
      definition.resizable !== false &&
      nextDef?.resizable !== false &&
      !collapsedIds.has(nextPanel?.id ?? '');

    const toggleCollapsed = () => {
      setCollapsedIds(prev => {
        const next = new Set(prev);
        if (next.has(panel.id)) {
          next.delete(panel.id);
        } else {
          next.add(panel.id);
        }
        if (storageKey) {
          try {
            localStorage.setItem(
              `panel-layout:${storageKey}:collapsed`,
              JSON.stringify([...next]),
            );
          } catch {
            // Storage may be unavailable in private or restricted browser contexts.
          }
        }
        return next;
      });
    };

    return (
      <SortablePanel
        key={panel.id}
        id={panel.id}
        size={panel.size}
        direction={direction}
        definition={definition}
        isLast={idx === panels.length - 1}
        onResizeStart={canResize ? startResize(idx) : undefined}
        isDropTarget={isDropTarget}
        collapsed={collapsed}
        onToggleCollapse={toggleCollapsed}
      >
        {content?.content ?? null}
      </SortablePanel>
    );
  });

  const rootCls = [
    PANEL_CSS.root,
    direction === 'horizontal' ? PANEL_CSS.rootH : PANEL_CSS.rootV,
    draggingId !== null ? PANEL_CSS.rootDragging : '',
  ].filter(Boolean).join(' ');

  const inner = (
    <>
      <style dangerouslySetInnerHTML={{ __html: PANEL_STYLES_CSS }} />
      <SortableContext items={sortedIds} strategy={strategy}>
        <div ref={setContainerRef} className={rootCls}>
          {panelRows}
        </div>
      </SortableContext>
    </>
  );

  // LayoutBoard가 없을 때(Workspace 등): 자체 DndContext + DragOverlay 유지
  if (!externalDrag) {
    const draggingContent = internalDraggingId
      ? panelContents.find(c => c.id === internalDraggingId)?.content
      : null;

    return (
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={({ active }: DragStartEvent) => setInternalDraggingId(active.id as string)}
        onDragOver={({ over }: DragOverEvent)     => setInternalOverId((over?.id as string) ?? null)}
        onDragEnd={({ active, over }: DragEndEvent) => {
          setInternalDraggingId(null);
          setInternalOverId(null);
          if (over && active.id !== over.id) reorder(active.id as string, over.id as string);
        }}
      >
        {inner}
        <DragOverlay dropAnimation={{ duration: 180, easing: 'ease' }}>
          {draggingContent ? (
            <div style={{
              opacity: 0.82,
              border: '1.5px solid var(--primary)',
              borderRadius: 10,
              boxShadow: 'var(--shadow-lg)',
              overflow: 'hidden',
              transform: 'scale(0.97)',
              background: 'var(--bg-elev-1)',
            }}>
              {draggingContent}
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    );
  }

  // LayoutBoard 내부: DndContext 없이 SortableContext만 제공
  return <>{inner}</>;
};
