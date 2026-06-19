import type { TrackingLink } from './tracking-link.js';
import type { TrackingNode } from './tracking-node.js';

export type TrackingGraph = {
  nodesById: Record<string, TrackingNode>;
  links: TrackingLink[];
  outgoingByNodeId: Record<string, TrackingLink[]>;
  incomingByNodeId: Record<string, TrackingLink[]>;
};
