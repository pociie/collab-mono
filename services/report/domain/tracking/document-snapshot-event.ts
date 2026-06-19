import type { DocumentSnapshot } from './document-snapshot.js';

export interface DocumentSnapshotCapturedEvent {
  type:     'DocumentSnapshotCaptured';
  reportId: string;
  snapshot: DocumentSnapshot;
  occurredAt: string;
}

export type DocumentTrackingEvent = DocumentSnapshotCapturedEvent;
