import type { ProjectedGraph } from '../document-graph.js';

export const getPreviousIds = (graph: ProjectedGraph, id: string): string[] => (
  graph.adjacency.previousByVertexId[id] ?? []
);

export const getNextIds = (graph: ProjectedGraph, id: string): string[] => (
  graph.adjacency.nextByVertexId[id] ?? []
);

const trace = (
  graph: ProjectedGraph,
  startId: string,
  next: (graph: ProjectedGraph, id: string) => string[],
): string[] => {
  const visited = new Set<string>();
  const queue = [startId];

  while (queue.length) {
    const id = queue.shift();
    if (!id || visited.has(id)) continue;
    visited.add(id);
    queue.push(...next(graph, id));
  }

  visited.delete(startId);
  return [...visited];
};

export const traceBackward = (graph: ProjectedGraph, id: string): string[] => (
  trace(graph, id, getPreviousIds)
);

export const traceForward = (graph: ProjectedGraph, id: string): string[] => (
  trace(graph, id, getNextIds)
);
