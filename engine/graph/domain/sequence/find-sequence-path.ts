import type { ProjectedGraph } from '../document-graph.js';
import { getNextIds } from './sequence-query.js';

export const findPath = (graph: ProjectedGraph, from: string, to: string): string[] | null => {
  const queue: string[][] = [[from]];
  const visited = new Set<string>();

  while (queue.length) {
    const path = queue.shift();
    const id = path?.at(-1);
    if (!path || !id || visited.has(id)) continue;
    if (id === to) return path;
    visited.add(id);
    getNextIds(graph, id).forEach((nextId) => queue.push([...path, nextId]));
  }

  return null;
};
