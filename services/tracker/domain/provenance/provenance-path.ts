import type { TrackingLink } from '../graph/tracking-link.js';
import type { TrackingNode } from '../graph/tracking-node.js';

export type ProvenancePath = {
  origin: string;
  target: string;
  nodes: TrackingNode[];
  links: TrackingLink[];
  truncated: boolean;
};
