import type {
  HierarchyRelationIssue,
  InspectHierarchyRelationInput,
} from '../../../domain/hierarchy/hierarchy-snapshot.js';

export interface HierarchyRelationInspector {
  inspect(input: InspectHierarchyRelationInput): HierarchyRelationIssue[];
}
