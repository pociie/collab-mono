import type { VertexHierarchy, VertexType } from '../../../../ast/index.js';

export type VertexOfType<T extends VertexType> = VertexHierarchy & { type: T };

export interface DocumentHierarchyReader {
  getVertex(id: string): VertexHierarchy | undefined;
  requireVertex(id: string): VertexHierarchy;
  requireVertex<T extends VertexType>(id: string, type: T): VertexOfType<T>;
  getParent(id: string): VertexHierarchy | undefined;
  getChildren(id: string): VertexHierarchy[];
  getChildrenOfType<T extends VertexType>(id: string, type: T): VertexOfType<T>[];
  getAncestors(id: string): VertexHierarchy[];
  getDescendants(id: string): VertexHierarchy[];
}
