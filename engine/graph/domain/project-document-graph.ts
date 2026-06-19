import type { Doc, Edge } from '../../ast/index.js';
import type { ProjectedGraph } from './document-graph.js';
import { materializeHierarchy } from './hierarchy/project-hierarchy.js';
import { indexEdges } from './sequence/index-sequence-edges.js';
import { normalizeEdges } from './sequence/normalize-sequence-edges.js';

export const projectGraph = (doc: Doc, declared: Edge[] = []): ProjectedGraph => {
  const edges = normalizeEdges(doc, declared);
  return {
    hierarchy: materializeHierarchy(doc),
    edges,
    adjacency: indexEdges(edges),
  };
};
