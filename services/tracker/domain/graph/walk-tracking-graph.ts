import type { TrackingGraph } from './tracking-graph.js';
import type { TrackingLink, TrackingLinkType } from './tracking-link.js';

export type TraversalPolicy = {
  direction: 'incoming' | 'outgoing';
  allowedLinks: TrackingLinkType[];
  maxDepth: number;
};

export type TrackingWalk = {
  nodeIds: string[];
  links: TrackingLink[];
  depthExceeded: boolean;
};

const adjacentLinks = (
  graph: TrackingGraph,
  nodeId: string,
  policy: TraversalPolicy,
): TrackingLink[] => {
  const links = policy.direction === 'incoming'
    ? graph.incomingByNodeId[nodeId]
    : graph.outgoingByNodeId[nodeId];
  return (links ?? []).filter((link) => policy.allowedLinks.includes(link.type));
};

const nextNodeId = (link: TrackingLink, direction: TraversalPolicy['direction']): string => (
  direction === 'incoming' ? link.from : link.to
);

export const walkTrackingGraph = (
  graph: TrackingGraph,
  startId: string,
  policy: TraversalPolicy,
): TrackingWalk[] => {
  const walk = (
    nodeId: string,
    nodeIds: string[],
    links: TrackingLink[],
    visited: Set<string>,
  ): TrackingWalk[] => {
    if (links.length >= policy.maxDepth) {
      return [{ nodeIds, links, depthExceeded: adjacentLinks(graph, nodeId, policy).length > 0 }];
    }

    const candidates = adjacentLinks(graph, nodeId, policy)
      .map((link) => ({ link, nodeId: nextNodeId(link, policy.direction) }))
      .filter((candidate) => !visited.has(candidate.nodeId));
    if (!candidates.length) return [{ nodeIds, links, depthExceeded: false }];

    return candidates.flatMap((candidate) => walk(
      candidate.nodeId,
      [...nodeIds, candidate.nodeId],
      [...links, candidate.link],
      new Set([...visited, candidate.nodeId]),
    ));
  };

  return graph.nodesById[startId]
    ? walk(startId, [startId], [], new Set([startId]))
    : [];
};
