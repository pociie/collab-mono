import type { VertexHierarchy } from '../../../ast/index.js';

export type MaterializedHierarchy = {
  rootId: string;
  verticesById: Record<string, VertexHierarchy>;
  childrenByParentId: Record<string, string[]>;
  parentByVertexId: Record<string, string | null>;
  pathByVertexId: Record<string, string[]>;
};
