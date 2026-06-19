import type { TrackingGraph } from '../graph/tracking-graph.js';
import {
  walkTrackingGraph,
  type TraversalPolicy,
} from '../graph/walk-tracking-graph.js';
import type { ProvenancePath } from './provenance-path.js';

const provenancePolicy: TraversalPolicy = {
  direction: 'incoming',
  allowedLinks: ['published_as', 'produced', 'raised_during', 'contains'],
  maxDepth: 12,
};

export const traceProvenance = (
  graph: TrackingGraph,
  targetId: string,
): ProvenancePath[] => (
  walkTrackingGraph(graph, targetId, provenancePolicy)
    .map((walk) => ({
      origin: walk.nodeIds.at(-1) ?? targetId,
      target: targetId,
      nodes: [...walk.nodeIds].reverse().map((nodeId) => graph.nodesById[nodeId]),
      links: [...walk.links].reverse(),
      truncated: walk.depthExceeded,
    }))
);
