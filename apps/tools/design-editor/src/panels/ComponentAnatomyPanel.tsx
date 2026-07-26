import { useEffect, useMemo, useState } from 'react';
import { CONTROL_PREVIEW_EVENT, type ControlPreviewRequest } from '../preview/previewMessages';
import type { EditableAnatomyGraph, EditableElementTarget } from '../anatomy/anatomyTypes';
import { controlSurfaceForTarget, targetById } from '../anatomy/modulePriorityAnatomy';
import {
  buildLayoutPreviewRequest,
  defaultLayoutValues,
  layoutCapabilitiesForTarget,
  type LayoutCapability,
} from '../layout/layoutOperationModel';

export function ComponentAnatomyPanel({
  graph,
  selectedTargetId,
  onSelectTarget,
}: {
  graph: EditableAnatomyGraph | null;
  selectedTargetId?: string;
  onSelectTarget(target: EditableElementTarget): void;
}) {
  const selectedTarget = graph
    ? (targetById(graph, selectedTargetId) ?? targetById(graph, graph.rootTargetId))
    : null;
  const controlSurface =
    graph && selectedTarget ? controlSurfaceForTarget(graph, selectedTarget) : null;
  const layoutCapabilities = useMemo(
    () =>
      selectedTarget && controlSurface
        ? layoutCapabilitiesForTarget(selectedTarget, controlSurface.layoutCapabilityIds)
        : [],
    [controlSurface, selectedTarget],
  );
  const defaultLayout = useMemo(
    () => defaultLayoutValues(layoutCapabilities),
    [layoutCapabilities],
  );
  const [layoutValues, setLayoutValues] = useState<Record<string, number>>(defaultLayout);

  useEffect(() => {
    setLayoutValues(defaultLayout);
  }, [defaultLayout]);

  const updateLayoutValue = (capability: LayoutCapability, value: number) => {
    if (!selectedTarget) return;
    const nextValues = { ...layoutValues, [capability.id]: value };
    setLayoutValues(nextValues);
    dispatchControlPreview(
      buildLayoutPreviewRequest(selectedTarget, layoutCapabilities, nextValues),
    );
  };

  if (!graph) {
    return (
      <section className="anatomy-panel" aria-label="컴포넌트 구조">
        <header>
          <span>구조</span>
          <strong>구조 계약 없음</strong>
        </header>
        <p className="empty-state">구조 그래프가 등록된 컴포넌트를 선택하세요.</p>
      </section>
    );
  }

  return (
    <section className="anatomy-panel" aria-label="컴포넌트 구조">
      <header>
        <span>구조</span>
        <strong>{graph.nodeId}</strong>
      </header>
      <div className="anatomy-tree">
        {graph.targets.map(target => (
          <button
            key={target.id}
            type="button"
            className={target.id === selectedTarget?.id ? 'active' : undefined}
            data-depth={targetDepth(graph, target)}
            onClick={() => onSelectTarget(target)}
          >
            <span>{target.kind}</span>
            <strong>{target.label}</strong>
            <em>{target.repeatable ? '반복' : targetStatusLabel(target.status)}</em>
          </button>
        ))}
      </div>
      {controlSurface && selectedTarget ? (
        <article className="element-control-surface">
          <header>
            <span>선택 요소</span>
            <strong>{controlSurface.label}</strong>
          </header>
          <p>{controlSurface.breadcrumb.join(' / ')}</p>
          <code>{selectedTarget.selector}</code>
          <div className="element-action-grid">
            <button type="button" onClick={() => onSelectTarget(selectedTarget)}>
              선택
            </button>
            <button
              type="button"
              onClick={() =>
                dispatchElementPreview(
                  selectedTarget,
                  'outline',
                  '3px solid var(--border-focus, var(--primary))',
                )
              }
            >
              강조
            </button>
            <button
              type="button"
              disabled={!selectedTarget.editableActions.includes('visibility')}
              title={visibilityReason(selectedTarget)}
              onClick={() => dispatchElementPreview(selectedTarget, 'display', 'none')}
            >
              숨김
            </button>
            <button
              type="button"
              disabled={!selectedTarget.editableActions.includes('visibility')}
              title={visibilityReason(selectedTarget)}
              onClick={() => dispatchElementPreview(selectedTarget, 'display', '')}
            >
              표시
            </button>
          </div>
          <ul className="element-action-policy">
            {controlSurface.actions.map(action => (
              <li key={action.id} className={action.enabled ? 'enabled' : 'disabled'}>
                <span>{action.label}</span>
                <em>
                  {action.enabled
                    ? action.previewOnly
                      ? '미리보기 전용'
                      : '소스 승인 필요'
                    : action.disabledReason}
                </em>
              </li>
            ))}
          </ul>
          {layoutCapabilities.length > 0 ? (
            <section className="layout-resize-panel" aria-label="레이아웃 크기 미리보기 컨트롤">
              <header>
                <span>레이아웃 미리보기</span>
                <strong>크기 조절</strong>
              </header>
              {layoutCapabilities.map(capability => (
                <label key={capability.id} className="layout-resize-control">
                  <span>{capability.label}</span>
                  <div>
                    <input
                      type="range"
                      min={capability.min}
                      max={capability.max}
                      step={capability.step}
                      value={layoutValues[capability.id] ?? capability.defaultValue}
                      onChange={event =>
                        updateLayoutValue(capability, Number(event.currentTarget.value))
                      }
                    />
                    <input
                      type="number"
                      min={capability.min}
                      max={capability.max}
                      step={capability.step}
                      value={layoutValues[capability.id] ?? capability.defaultValue}
                      onChange={event =>
                        updateLayoutValue(capability, Number(event.currentTarget.value))
                      }
                    />
                    <output>
                      {layoutValues[capability.id] ?? capability.defaultValue}
                      {capability.unit}
                    </output>
                  </div>
                </label>
              ))}
              <ul>
                {layoutCapabilities
                  .flatMap(capability => capability.constraints)
                  .map(constraint => (
                    <li key={constraint}>{constraint}</li>
                  ))}
              </ul>
            </section>
          ) : null}
        </article>
      ) : null}
    </section>
  );
}

function targetDepth(graph: EditableAnatomyGraph, target: EditableElementTarget) {
  let depth = 0;
  let parentId = target.parentId;
  while (parentId) {
    const parent = graph.targets.find(candidate => candidate.id === parentId);
    if (!parent) break;
    depth += 1;
    parentId = parent.parentId;
  }
  return depth;
}

function targetStatusLabel(status: EditableElementTarget['status']) {
  if (status === 'editable') return '편집 가능';
  if (status === 'inspect-only') return '점검 전용';
  if (status === 'candidate') return '후보';
  return '차단';
}

function dispatchElementPreview(
  target: EditableElementTarget,
  property: 'outline' | 'display',
  value: string,
) {
  const request: ControlPreviewRequest = {
    nodeId: target.nodeId,
    controlId: `element-${property}-${target.id}`,
    label: `${target.label} ${property}`,
    operations: [
      {
        id: `element-${property}-${target.id}`,
        kind: 'inline-style',
        nodeId: target.nodeId,
        selector: target.selector,
        property,
        value,
      },
    ],
  };

  window.dispatchEvent(
    new CustomEvent<ControlPreviewRequest>(CONTROL_PREVIEW_EVENT, {
      detail: request,
    }),
  );
}

function dispatchControlPreview(request: ControlPreviewRequest) {
  window.dispatchEvent(
    new CustomEvent<ControlPreviewRequest>(CONTROL_PREVIEW_EVENT, {
      detail: request,
    }),
  );
}

function visibilityReason(target: EditableElementTarget) {
  return target.editableActions.includes('visibility')
    ? '미리보기 전용 표시 여부 작업입니다.'
    : '이 요소 대상에는 표시 여부 변경이 활성화되어 있지 않습니다.';
}
