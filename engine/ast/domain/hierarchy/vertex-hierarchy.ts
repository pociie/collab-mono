export type VertexType = 'ActiveDoc' | 'Mission' | 'Goal' | 'External';

export type VertexHierarchy = {
  vertexId: string;
  ref?: string;
  type: VertexType;
  rootId: string;
  parentId: string | null;
  depth: number;
  path: string[];
  order?: number;
  tags?: string[];
};

export type EdgeType = 'previous' | 'next';

export type Edge = {
  type: EdgeType;
  from: string;
  to: string;
  reason?: string;
  confidence?: 'manual' | 'inferred' | 'low' | 'medium' | 'high';
};
