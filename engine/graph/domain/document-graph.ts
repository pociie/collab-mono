import type { Edge } from '../../ast/index.js';
import type { MaterializedHierarchy } from './hierarchy/materialized-hierarchy.js';
import type { GraphAdjacency } from './sequence/graph-adjacency.js';

export type ProjectedGraph = {
  hierarchy: MaterializedHierarchy;
  edges: Edge[];
  adjacency: GraphAdjacency;
};
