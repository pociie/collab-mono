import type {
  EditableDesignNode,
  EditableDesignProperty,
} from '../../contracts/editableDesignModel';

export type DesignInspectorTabId = 'overview' | 'properties' | 'source' | 'validation';

export type DesignInspectorMetric = {
  label: string;
  value: string | number;
};

export type DesignInspectorPropertyGroup = {
  kind: EditableDesignProperty['kind'];
  properties: EditableDesignProperty[];
};

export type DesignOverlayTarget = {
  id: string;
  label: string;
  kind: EditableDesignProperty['kind'];
  selector: string;
};

export type DesignInspectorSummary = {
  nodeId: string;
  label: string;
  group: string;
  selector: string;
  metrics: DesignInspectorMetric[];
  propertyGroups: DesignInspectorPropertyGroup[];
  componentFiles: string[];
  writeScopes: string[];
  validationGates: string[];
  supportedTabs: DesignInspectorTabId[];
};

export function createDesignOverlayTargets(node: EditableDesignNode): DesignOverlayTarget[] {
  const targets = new Map<string, DesignOverlayTarget>();
  for (const property of node.editableProperties) {
    const current = targets.get(property.target);
    if (!current) {
      targets.set(property.target, {
        id: property.id,
        label: property.label,
        kind: property.kind,
        selector: property.target,
      });
      continue;
    }

    targets.set(property.target, {
      ...current,
      id: `${current.id}+${property.id}`,
      label: `${current.label} + ${property.label}`,
    });
  }
  return [...targets.values()];
}

export function summarizeEditableNodeForInspector(
  node: EditableDesignNode,
): DesignInspectorSummary {
  const propertyGroups = groupPropertiesByKind(node.editableProperties);
  return {
    nodeId: node.id,
    label: node.label,
    group: node.group,
    selector: node.selector,
    metrics: [
      { label: 'Properties', value: node.editableProperties.length },
      { label: 'Files', value: node.componentFiles.length },
      { label: 'Write scopes', value: node.writeScopes.length },
      { label: 'Validation gates', value: node.validationGates.length },
    ],
    propertyGroups,
    componentFiles: node.componentFiles,
    writeScopes: node.writeScopes,
    validationGates: node.validationGates,
    supportedTabs: ['overview', 'properties', 'source', 'validation'],
  };
}

function groupPropertiesByKind(
  properties: EditableDesignProperty[],
): DesignInspectorPropertyGroup[] {
  const groups = new Map<EditableDesignProperty['kind'], EditableDesignProperty[]>();
  for (const property of properties) {
    groups.set(property.kind, [...(groups.get(property.kind) ?? []), property]);
  }
  return [...groups.entries()].map(([kind, groupedProperties]) => ({
    kind,
    properties: groupedProperties,
  }));
}
