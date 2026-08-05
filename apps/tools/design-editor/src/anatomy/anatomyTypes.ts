export type EditableElementKind =
  | 'root'
  | 'container'
  | 'slot'
  | 'text'
  | 'image'
  | 'icon'
  | 'chart'
  | 'row'
  | 'cell'
  | 'action'
  | 'state';

export type EditableElementAction =
  | 'select'
  | 'highlight'
  | 'style'
  | 'visibility'
  | 'content'
  | 'reorder'
  | 'resize'
  | 'delete-proposal';

export type DynamicDataPolicy = 'preserve-runtime-values' | 'static-design-copy-only';

export type ElementTargetStatus = 'editable' | 'inspect-only' | 'candidate' | 'blocked';

export type EditableElementTarget = {
  id: string;
  nodeId: string;
  parentId?: string;
  label: string;
  kind: EditableElementKind;
  selector: string;
  dataSlot?: string;
  repeatable: boolean;
  editableActions: EditableElementAction[];
  sourceScope?: string[];
  dynamicDataPolicy: DynamicDataPolicy;
  status: ElementTargetStatus;
  disabledReason?: string;
};

export type EditableAnatomyGraph = {
  nodeId: string;
  rootTargetId: string;
  targets: EditableElementTarget[];
  edges: Array<{
    parentId: string;
    childId: string;
    relationship: 'contains' | 'renders-list' | 'controls-state' | 'labels' | 'decorates';
  }>;
  states: Array<{
    id: string;
    label: string;
    selector: string;
    appliesToTargetIds: string[];
  }>;
  repeatedGroups: Array<{
    id: string;
    label: string;
    itemTargetId: string;
    selector: string;
    maxPreviewItems?: number;
  }>;
};

export type ElementControlSurface = {
  targetId: string;
  label: string;
  kind: EditableElementKind;
  breadcrumb: string[];
  status: ElementTargetStatus;
  actions: Array<{
    id:
      | 'highlight'
      | 'hide-preview'
      | 'show-preview'
      | 'style'
      | 'content'
      | 'resize'
      | 'reorder'
      | 'delete-proposal';
    label: string;
    enabled: boolean;
    disabledReason?: string;
    previewOnly: boolean;
  }>;
  styleControlIds: string[];
  layoutCapabilityIds: string[];
  sourceScopes: string[];
};
