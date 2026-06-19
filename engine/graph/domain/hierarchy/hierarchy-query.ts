import type { VertexHierarchy, VertexType } from '../../../ast/index.js';
import type { ProjectedGraph } from '../document-graph.js';

export type VertexOfType<T extends VertexType> = VertexHierarchy & { type: T };

export const getVertex = (graph: ProjectedGraph, id: string): VertexHierarchy | undefined => (
  graph.hierarchy.verticesById[id]
);

export function requireVertex(graph: ProjectedGraph, id: string): VertexHierarchy;
export function requireVertex<T extends VertexType>(
  graph: ProjectedGraph,
  id: string,
  type: T,
): VertexOfType<T>;
export function requireVertex(
  graph: ProjectedGraph,
  id: string,
  type?: VertexType,
): VertexHierarchy {
  const vertex = getVertex(graph, id);
  if (!vertex) throw new Error(`Graph vertex not found: ${id}`);
  if (type && vertex.type !== type) {
    throw new Error(`Graph vertex "${id}" must be ${type}, received ${vertex.type}`);
  }
  return vertex;
}

export const getParent = (graph: ProjectedGraph, id: string): VertexHierarchy | undefined => {
  const parentId = graph.hierarchy.parentByVertexId[id];
  return parentId ? getVertex(graph, parentId) : undefined;
};

export const getChildren = (graph: ProjectedGraph, id: string): VertexHierarchy[] => (
  (graph.hierarchy.childrenByParentId[id] ?? [])
    .map((childId) => getVertex(graph, childId))
    .filter((vertex): vertex is VertexHierarchy => Boolean(vertex))
);

export const getChildrenOfType = <T extends VertexType>(
  graph: ProjectedGraph,
  id: string,
  type: T,
): VertexOfType<T>[] => (
  getChildren(graph, id)
    .filter((vertex): vertex is VertexOfType<T> => vertex.type === type)
);

export const getAncestors = (graph: ProjectedGraph, id: string): VertexHierarchy[] => {
  const ancestors: VertexHierarchy[] = [];
  const visited = new Set<string>();
  let current = getParent(graph, id);
  while (current && !visited.has(current.vertexId)) {
    visited.add(current.vertexId);
    ancestors.unshift(current);
    current = getParent(graph, current.vertexId);
  }
  return ancestors;
};

export const getDescendants = (graph: ProjectedGraph, id: string): VertexHierarchy[] => {
  const descendants: VertexHierarchy[] = [];
  const visited = new Set<string>();
  const queue = [...getChildren(graph, id)];
  while (queue.length) {
    const vertex = queue.shift();
    if (!vertex || visited.has(vertex.vertexId)) continue;
    visited.add(vertex.vertexId);
    descendants.push(vertex);
    queue.push(...getChildren(graph, vertex.vertexId));
  }
  return descendants;
};
