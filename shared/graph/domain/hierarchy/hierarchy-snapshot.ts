export type HierarchySnapshot = {
  rootId: string;
  parentId: string | null;
  depth: number;
  path: string[];
};

export type HierarchyRelationNode = {
  id: string;
  hierarchy?: HierarchySnapshot;
};

export type InspectHierarchyRelationInput = {
  parent: HierarchyRelationNode;
  child: HierarchyRelationNode & { hierarchy: HierarchySnapshot };
};

export type HierarchyRelationIssue = {
  code:
    | 'hierarchy.relation.parent_invalid'
    | 'hierarchy.relation.depth_invalid'
    | 'hierarchy.relation.root_invalid'
    | 'hierarchy.relation.path_invalid';
  message: string;
};
