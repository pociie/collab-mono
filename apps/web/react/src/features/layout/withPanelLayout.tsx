import type { ComponentType, ReactNode } from 'react';
import { PanelLayout } from '@/features/layout/PanelLayout';
import type { PanelContent } from '@/features/layout/PanelLayout';
import type { PanelLayoutDef } from '@shared/workspace/panel-layout';
import { useBoardSection, useBoardDrag } from '@/features/layout/layout-board-context';

export type Slots = Record<string, ReactNode>;

interface PanelLayoutOptions {
  storageKey?: string;
}

/**
 * withPanelLayout(sectionId, layoutDef)
 *
 * HOC — resize + drag-to-reorder 기능을 주입합니다.
 * LayoutBoard 안에서는 cross-section 교환, 외부 drag 상태를 이용합니다.
 * LayoutBoard 바깥(Workspace 등)에서는 PanelLayout의 자체 DndContext를 사용합니다.
 *
 * slots prop은 패널 ID → ReactNode 전역 맵을 받습니다.
 */
export function withPanelLayout(
  sectionId: string,
  layoutDef: PanelLayoutDef,
  options: PanelLayoutOptions = {},
) {
  return function <P extends object>(
    Component: ComponentType<P & { slots: Slots }>,
  ): ComponentType<P & { slots: Slots }> {
    function WithPanelLayout(props: P & { slots: Slots }) {
      // LayoutBoard 안에 있으면 보드 상태를 읽고, 없으면 기본값 사용
      const boardPanelIds = useBoardSection(sectionId);
      const boardDrag     = useBoardDrag();

      const isInBoard      = boardPanelIds.length > 0;
      const currentIds     = isInBoard ? boardPanelIds : layoutDef.panels.map(p => p.id);
      const externalDrag   = isInBoard ? boardDrag : undefined;

      // 현재 슬롯 순서에 맞게 PanelLayoutDef를 재구성
      // (cross-section 교환 후 다른 ID가 이 섹션에 들어올 수 있음)
      const adjustedLayoutDef: PanelLayoutDef = {
        ...layoutDef,
        panels: currentIds.map((panelId, slotIdx) => ({
          ...(layoutDef.panels[slotIdx] ?? layoutDef.panels[0]),
          id: panelId,
        })),
      };

      const panelContents: PanelContent[] = currentIds.map(panelId => ({
        id: panelId,
        content: props.slots[panelId] ?? null,
      }));

      return (
        <PanelLayout
          key={currentIds.join(',')}
          layoutDef={adjustedLayoutDef}
          panels={panelContents}
          externalDrag={externalDrag}
          storageKey={options.storageKey}
        />
      );
    }
    WithPanelLayout.displayName =
      `withPanelLayout(${sectionId}/${Component.displayName ?? Component.name ?? 'Component'})`;
    return WithPanelLayout;
  };
}
