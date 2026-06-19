import type { TrackingGraph } from './tracking-graph.js';
import type { TrackingLink } from './tracking-link.js';
import type { TrackingNode } from './tracking-node.js';

const append = (
  index: Record<string, TrackingLink[]>,
  nodeId: string,
  link: TrackingLink,
): void => {
  index[nodeId] = [...(index[nodeId] ?? []), link];
};

export const indexTrackingGraph = (
  nodesById: Record<string, TrackingNode>,
  links: TrackingLink[],
): TrackingGraph => {
  const outgoingByNodeId: Record<string, TrackingLink[]> = {};
  const incomingByNodeId: Record<string, TrackingLink[]> = {};

  links.forEach((link) => {
    append(outgoingByNodeId, link.from, link);
    append(incomingByNodeId, link.to, link);
  });

  return { nodesById, links, outgoingByNodeId, incomingByNodeId };
};
