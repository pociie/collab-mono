import { AGENT_RUNTIME_OBSERVER_EDITABLE_NODES } from '../contracts/editableDesignModel';

export type PreviewEditableTarget = {
  nodeId: string;
  label: string;
  selector: string;
  propertyTargets: Record<string, string>;
};

export const PREVIEW_EDITABLE_TARGETS: PreviewEditableTarget[] =
  AGENT_RUNTIME_OBSERVER_EDITABLE_NODES.map(node => ({
    nodeId: node.id,
    label: node.label,
    selector: node.selector,
    propertyTargets: Object.fromEntries(
      node.editableProperties.map(property => [property.id, property.target]),
    ),
  }));

export function editableNodeIds() {
  return PREVIEW_EDITABLE_TARGETS.map(target => target.nodeId);
}

export function resolvePreviewSelector(nodeId: string, selector?: string, propertyId?: string) {
  const target = PREVIEW_EDITABLE_TARGETS.find(item => item.nodeId === nodeId);
  if (!target) return selector ?? null;
  if (selector) return selector;
  if (propertyId && target.propertyTargets[propertyId]) return target.propertyTargets[propertyId];
  return target.selector;
}
