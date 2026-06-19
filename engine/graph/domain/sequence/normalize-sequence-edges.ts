import type { Doc, Edge } from '../../../ast/index.js';

const edgeKey = (edge: Edge): string => (
  edge.type === 'previous'
    ? `${edge.from}::${edge.to}`
    : `${edge.to}::${edge.from}`
);

const asPrevious = (edge: Edge): Edge => (
  edge.type === 'previous'
    ? edge
    : { ...edge, type: 'previous', from: edge.to, to: edge.from }
);

export const normalizeEdges = (doc: Doc, declared: Edge[] = []): Edge[] => {
  const edges = new Map<string, Edge>();

  const add = (edge: Edge): void => {
    const current = edges.get(edgeKey(edge));
    const normalized = asPrevious(edge);
    edges.set(edgeKey(edge), {
      ...normalized,
      reason: current?.reason ?? normalized.reason,
      confidence: current?.confidence ?? normalized.confidence,
    });
  };

  declared.forEach(add);
  doc.missions.forEach((mission) => {
    mission.previous.forEach((to) => add({ type: 'previous', from: mission.id, to }));
    mission.next.forEach((to) => add({ type: 'next', from: mission.id, to }));
    mission.goals.forEach((goal) => {
      goal.previous.forEach((to) => add({ type: 'previous', from: goal.id, to }));
      goal.next.forEach((to) => add({ type: 'next', from: goal.id, to }));
    });
  });

  return [...edges.values()];
};
