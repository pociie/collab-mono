import { useState } from 'react';
import type { ComponentType, CSSProperties } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface SectionOptions {
  /** 섹션 콘텐츠 영역 높이 (px). 생략 시 자동 높이. */
  height?: number;
}

/**
 * withSortableSection(sectionId, options?)
 *
 * HOC — 섹션 단위 수직 drag-to-reorder를 주입합니다.
 *
 * 인터랙션:
 *  - 상단 경계(8px 존)에 hover → 미세한 colored 선 노출
 *  - 해당 존 drag → 섹션 순서 변경
 *
 * 상위 컴포넌트에서 DndContext + SortableContext(verticalListSortingStrategy)를
 * 제공해야 합니다.
 */
export function withSortableSection(sectionId: string, options: SectionOptions = {}) {
  return function <P extends object>(
    Component: ComponentType<P>,
  ): ComponentType<P> {
    function WithSortableSection(props: P) {
      const { setNodeRef, attributes, listeners, transform, transition, isDragging } =
        useSortable({ id: sectionId });

      const [hovered, setHovered] = useState(false);

      const wrapperStyle: CSSProperties = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.35 : 1,
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
      };

      const contentStyle: CSSProperties = {
        display: 'flex',
        flexDirection: 'column',
        ...(options.height != null ? { height: options.height } : {}),
      };

      // 상단 drag zone — 투명, hover 시 1px 선만 표시
      const dragZoneStyle: CSSProperties = {
        height: 10,
        flexShrink: 0,
        cursor: 'grab',
        position: 'relative',
      };

      // hover 시 나타나는 인디케이터 선
      const indicatorStyle: CSSProperties = {
        position: 'absolute',
        left: '15%',
        right: '15%',
        top: 4,
        height: 2,
        borderRadius: 999,
        background: 'var(--primary)',
        opacity: hovered ? 0.5 : 0,
        transition: 'opacity 220ms ease',
        pointerEvents: 'none',
      };

      return (
        <div ref={setNodeRef} style={wrapperStyle}>
          {/* 상단 경계 drag zone */}
          <div
            {...attributes}
            {...listeners}
            style={dragZoneStyle}
            onPointerEnter={() => setHovered(true)}
            onPointerLeave={() => setHovered(false)}
          >
            <div style={indicatorStyle} />
          </div>

          <div style={contentStyle}>
            <Component {...props} />
          </div>
        </div>
      );
    }
    WithSortableSection.displayName = `withSortableSection(${sectionId})`;
    return WithSortableSection;
  };
}
