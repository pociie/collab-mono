import type { DocumentSnapshot } from './document-snapshot.js';

export type DocumentSnapshotCaptured = {
  type: 'document.snapshot_captured';
  snapshot: DocumentSnapshot;
};

export type DocumentTrackingEvent = DocumentSnapshotCaptured;
