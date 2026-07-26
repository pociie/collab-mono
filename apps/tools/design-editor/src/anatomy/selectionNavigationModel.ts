import type {
  EditableAnatomyGraph,
  EditableElementKind,
  EditableElementTarget,
} from './anatomyTypes';

export type SelectionNavigationTarget = {
  id: string;
  label: string;
  kind: EditableElementKind;
};

export type SelectionNavigationState = {
  parent?: SelectionNavigationTarget;
  firstChild?: SelectionNavigationTarget;
  previousSibling?: SelectionNavigationTarget;
  nextSibling?: SelectionNavigationTarget;
};

export function selectionNavigationForTarget(
  graph: EditableAnatomyGraph | null,
  selectedTarget?: EditableElementTarget | null,
): SelectionNavigationState | null {
  if (!graph || !selectedTarget) return null;

  const parent = selectedTarget.parentId
    ? graph.targets.find(target => target.id === selectedTarget.parentId)
    : undefined;
  const children = childrenForTarget(graph, selectedTarget.id);
  const siblings = parent ? childrenForTarget(graph, parent.id) : [];
  const currentSiblingIndex = siblings.findIndex(target => target.id === selectedTarget.id);

  return {
    parent: parent ? navigationTarget(parent) : undefined,
    firstChild: children[0] ? navigationTarget(children[0]) : undefined,
    previousSibling:
      currentSiblingIndex > 0 ? navigationTarget(siblings[currentSiblingIndex - 1]) : undefined,
    nextSibling:
      currentSiblingIndex >= 0 && currentSiblingIndex < siblings.length - 1
        ? navigationTarget(siblings[currentSiblingIndex + 1])
        : undefined,
  };
}

function childrenForTarget(graph: EditableAnatomyGraph, targetId: string) {
  const childIds = graph.edges.filter(edge => edge.parentId === targetId).map(edge => edge.childId);
  return childIds
    .map(childId => graph.targets.find(target => target.id === childId))
    .filter((target): target is EditableElementTarget => Boolean(target));
}

function navigationTarget(target: EditableElementTarget): SelectionNavigationTarget {
  return {
    id: target.id,
    label: displayTargetLabel(target.label),
    kind: target.kind,
  };
}

function displayTargetLabel(label: string) {
  return label
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, letter => letter.toUpperCase());
}
