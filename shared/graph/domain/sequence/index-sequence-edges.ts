import type { Edge } from '../../../ast/index.js';
import type { GraphAdjacency } from './graph-adjacency.js';

const add = (index: Record<string, string[]>, from: string, to: string): void => {
  const values = index[from] ?? [];
  if (!values.includes(to)) index[from] = [...values, to];
};

export const indexEdges = (edges: Edge[]): GraphAdjacency => {
  const adjacency: GraphAdjacency = {
    previousByVertexId: {},
    nextByVertexId: {},
  };

  edges.forEach((edge) => {
    const previous = edge.type === 'previous' ? edge.to : edge.from;
    const next = edge.type === 'previous' ? edge.from : edge.to;
    add(adjacency.previousByVertexId, next, previous);
    add(adjacency.nextByVertexId, previous, next);
  });

  return adjacency;
};
