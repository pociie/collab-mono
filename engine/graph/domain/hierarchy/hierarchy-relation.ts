import type {
  HierarchyRelationIssue,
  InspectHierarchyRelationInput,
} from './hierarchy-snapshot.js';

const samePath = (left: string[], right: string[]): boolean => (
  left.length === right.length && left.every((value, index) => value === right[index])
);

export const inspectHierarchyRelation = ({
  parent,
  child,
}: InspectHierarchyRelationInput): HierarchyRelationIssue[] => {
  const issues: HierarchyRelationIssue[] = [];

  if (child.hierarchy.parentId !== parent.id) {
    issues.push({
      code: 'hierarchy.relation.parent_invalid',
      message: `정점 "${child.id}"의 부모가 "${parent.id}"과 일치하지 않습니다.`,
    });
  }
  if (parent.hierarchy && child.hierarchy.depth !== parent.hierarchy.depth + 1) {
    issues.push({
      code: 'hierarchy.relation.depth_invalid',
      message: `정점 "${child.id}"의 depth가 부모 "${parent.id}"과 일치하지 않습니다.`,
    });
  }
  if (parent.hierarchy && child.hierarchy.rootId !== parent.hierarchy.rootId) {
    issues.push({
      code: 'hierarchy.relation.root_invalid',
      message: `정점 "${child.id}"의 root가 부모 "${parent.id}"과 일치하지 않습니다.`,
    });
  }
  if (parent.hierarchy && !samePath(child.hierarchy.path, [...parent.hierarchy.path, child.id])) {
    issues.push({
      code: 'hierarchy.relation.path_invalid',
      message: `정점 "${child.id}"의 path가 부모 "${parent.id}" breadcrumb와 일치하지 않습니다.`,
    });
  }

  return issues;
};
