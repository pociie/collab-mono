import { inspectHierarchyRelation } from '../../domain/hierarchy/hierarchy-relation.js';
import type { HierarchyRelationInspector } from '../ports/inbound/inspect-hierarchy-relation.js';

export const createHierarchyRelationInspectorUseCase = (): HierarchyRelationInspector => ({
  inspect: inspectHierarchyRelation,
});
