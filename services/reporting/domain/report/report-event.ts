import type { EvidenceEvent } from '../evidence/events.js';
import type { PublicationEvent } from '../publication/events.js';
import type { ReviewEvent } from '../review/events.js';
import type { DocumentTrackingEvent } from '../tracking/document-snapshot-event.js';
import type { WorkspaceEvent } from '../workspace/events.js';
import type { ReportLifecycleEvent } from './events.js';

export type ReportEvent =
  | ReportLifecycleEvent
  | WorkspaceEvent
  | DocumentTrackingEvent
  | ReviewEvent
  | EvidenceEvent
  | PublicationEvent;
