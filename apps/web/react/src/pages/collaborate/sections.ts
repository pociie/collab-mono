import { withPanelLayout } from '@/features/layout';
import type { Slots } from '@/features/layout';
import type { LiveView, SetupView } from '@/pages/collaborate/layout-config';
import {
  COLLAB_DISCUSSION_RAIL_LAYOUT,
  COLLAB_LIVE_LAYOUTS,
  COLLAB_SETUP_LAYOUTS,
} from '@/pages/collaborate/layout-config';

function CollaborateSectionBase(_: { slots: Slots }) { return null; }

export const RoomDirectorySection = withPanelLayout(
  'collaborate-room-directory',
  COLLAB_SETUP_LAYOUTS.rooms,
  { storageKey: 'collaborate:setup:rooms' },
)(CollaborateSectionBase);

export const RoomComposerSection = withPanelLayout(
  'collaborate-room-composer',
  COLLAB_SETUP_LAYOUTS.create,
  { storageKey: 'collaborate:setup:create' },
)(CollaborateSectionBase);

export const DocumentPreparationSection = withPanelLayout(
  'collaborate-document-preparation',
  COLLAB_SETUP_LAYOUTS.prep,
  { storageKey: 'collaborate:setup:prep' },
)(CollaborateSectionBase);

export const HostReadinessSection = withPanelLayout(
  'collaborate-host-readiness',
  COLLAB_SETUP_LAYOUTS.host,
  { storageKey: 'collaborate:setup:host' },
)(CollaborateSectionBase);

export const LiveDiscussionSection = withPanelLayout(
  'collaborate-live-discussion',
  COLLAB_LIVE_LAYOUTS.discussion,
  { storageKey: 'collaborate:live:discussion' },
)(CollaborateSectionBase);

export const MissionAssignmentSection = withPanelLayout(
  'collaborate-mission-assignment',
  COLLAB_LIVE_LAYOUTS.allocation,
  { storageKey: 'collaborate:live:allocation' },
)(CollaborateSectionBase);

export const ProgressReviewSection = withPanelLayout(
  'collaborate-progress-review',
  COLLAB_LIVE_LAYOUTS.review,
  { storageKey: 'collaborate:live:review' },
)(CollaborateSectionBase);

export const MeetingDocumentLibrarySection = withPanelLayout(
  'collaborate-meeting-document-library',
  COLLAB_LIVE_LAYOUTS.docs,
  { storageKey: 'collaborate:live:docs' },
)(CollaborateSectionBase);

export const DiscussionWorkspaceSection = withPanelLayout(
  'collaborate-discussion-workspace',
  COLLAB_DISCUSSION_RAIL_LAYOUT,
  { storageKey: 'collaborate:discussion-workspace' },
)(CollaborateSectionBase);

export const COLLAB_SETUP_SECTIONS: Record<
  SetupView,
  typeof RoomDirectorySection
> = {
  rooms: RoomDirectorySection,
  create: RoomComposerSection,
  prep: DocumentPreparationSection,
  host: HostReadinessSection,
};

export const COLLAB_LIVE_SECTIONS: Record<
  LiveView,
  typeof LiveDiscussionSection
> = {
  discussion: LiveDiscussionSection,
  allocation: MissionAssignmentSection,
  review: ProgressReviewSection,
  docs: MeetingDocumentLibrarySection,
};
