import {
  getAncestors,
  getChildren,
  getChildrenOfType,
  getDescendants,
  getParent,
  getVertex,
  requireVertex,
} from '../../domain/hierarchy/hierarchy-query.js';
import type { ProjectedGraph } from '../../domain/document-graph.js';
import type { DocumentHierarchyReader } from '../ports/inbound/read-document-hierarchy.js';

export const createDocumentHierarchyReaderUseCase = (
  graph: ProjectedGraph,
): DocumentHierarchyReader => ({
  getVertex: (id) => getVertex(graph, id),
  requireVertex: (id: string, type?: string) => requireVertex(graph, id, type as never),
  getParent: (id) => getParent(graph, id),
  getChildren: (id) => getChildren(graph, id),
  getChildrenOfType: (id, type) => getChildrenOfType(graph, id, type),
  getAncestors: (id) => getAncestors(graph, id),
  getDescendants: (id) => getDescendants(graph, id),
});
