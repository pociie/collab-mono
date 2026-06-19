import { diagnostic, type Diagnostic } from '../../../ast/index.js';
import type { ProjectedGraph } from '../document-graph.js';

const hasCycle = (graph: ProjectedGraph): boolean => {
  const visiting = new Set<string>();
  const visited = new Set<string>();

  const visit = (id: string): boolean => {
    if (visiting.has(id)) return true;
    if (visited.has(id)) return false;
    visiting.add(id);
    if ((graph.adjacency.nextByVertexId[id] ?? []).some(visit)) return true;
    visiting.delete(id);
    visited.add(id);
    return false;
  };

  return Object.keys(graph.hierarchy.verticesById).some(visit);
};

export const validateGraph = (graph: ProjectedGraph): Diagnostic[] => {
  const diagnostics: Diagnostic[] = [];
  const ids = new Set(Object.keys(graph.hierarchy.verticesById));

  graph.edges.forEach((edge, index) => {
    const path = `edges[${index}]`;
    if (!ids.has(edge.from)) diagnostics.push(diagnostic('error', 'edge.from_missing', `정점 "${edge.from}"를 찾을 수 없습니다.`, `${path}.from`));
    if (!ids.has(edge.to)) diagnostics.push(diagnostic('error', 'edge.to_missing', `정점 "${edge.to}"를 찾을 수 없습니다.`, `${path}.to`));
    if (edge.from === edge.to) diagnostics.push(diagnostic('error', 'edge.self_reference', '순서 edge는 자기 자신을 가리킬 수 없습니다.', path));
  });

  if (hasCycle(graph)) {
    diagnostics.push(diagnostic('warning', 'edge.cycle', '작업 순서 그래프에 순환 관계가 있습니다.', 'edges'));
  }

  return diagnostics;
};
