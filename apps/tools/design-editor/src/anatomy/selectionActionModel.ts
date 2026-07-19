import type { EditableElementTarget } from './anatomyTypes';
import type { ControlPreviewRequest, PreviewOperation } from '../preview/previewMessages';

export type SelectionActionId = 'highlight' | 'hide-preview' | 'show-preview' | 'delete-proposal';

export type SelectionAction = {
  id: SelectionActionId;
  label: string;
  description: string;
  enabled: boolean;
};

export function selectionActionsForTarget(
  target?: EditableElementTarget | null,
): SelectionAction[] {
  const hasTarget = Boolean(target);
  const canChangeVisibility = Boolean(target?.editableActions.includes('visibility'));
  const canProposeStructure = Boolean(
    target && target.status !== 'blocked' && target.sourceScope?.length,
  );

  return [
    {
      id: 'highlight',
      label: '강조',
      description: '선택한 요소를 미리보기에서 강조합니다.',
      enabled: hasTarget,
    },
    {
      id: 'hide-preview',
      label: '숨김',
      description: '선택한 요소를 미리보기에서만 숨깁니다.',
      enabled: canChangeVisibility,
    },
    {
      id: 'show-preview',
      label: '표시',
      description: '선택한 요소의 미리보기 숨김을 해제합니다.',
      enabled: canChangeVisibility,
    },
    {
      id: 'delete-proposal',
      label: '구조 제안',
      description: '삭제/구조 변경 후보를 승인 대기 상태로 표시합니다.',
      enabled: canProposeStructure,
    },
  ];
}

export function buildSelectionActionPreviewRequest(
  target: EditableElementTarget,
  actionId: SelectionActionId,
): ControlPreviewRequest {
  return {
    nodeId: target.nodeId,
    controlId: `selection-action-${actionId}`,
    label: actionLabel(actionId),
    operations: [previewOperationForAction(target, actionId)],
  };
}

function previewOperationForAction(
  target: EditableElementTarget,
  actionId: SelectionActionId,
): PreviewOperation {
  const operationBase = {
    id: `selection-action-${actionId}-${safeOperationSuffix(target.id)}`,
    nodeId: target.nodeId,
    selector: target.selector,
  };

  if (actionId === 'highlight') {
    return {
      ...operationBase,
      kind: 'inline-style',
      property: 'outline',
      value: '3px solid var(--border-focus, var(--primary))',
    };
  }
  if (actionId === 'hide-preview') {
    return {
      ...operationBase,
      kind: 'inline-style',
      property: 'display',
      value: 'none',
    };
  }
  if (actionId === 'show-preview') {
    return {
      ...operationBase,
      kind: 'inline-style',
      property: 'display',
      value: '',
    };
  }
  return {
    ...operationBase,
    kind: 'attribute-toggle',
    property: 'data-design-structural-proposal',
    value: 'delete',
    enabled: true,
  };
}

function actionLabel(actionId: SelectionActionId) {
  if (actionId === 'highlight') return '선택 강조';
  if (actionId === 'hide-preview') return '미리보기 숨김';
  if (actionId === 'show-preview') return '미리보기 표시';
  return '구조 변경 제안';
}

function safeOperationSuffix(value: string) {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'target'
  );
}
