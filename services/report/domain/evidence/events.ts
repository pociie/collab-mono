import type { Evidence } from './evidence.js';

export type EvidenceAttached = {
  type: 'evidence.attached';
  evidence: Evidence;
};

export type EvidenceEvent = EvidenceAttached;
