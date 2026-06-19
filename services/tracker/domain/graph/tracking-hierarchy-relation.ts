import type { TrackingDiagnostic } from '../diagnostics/tracking-diagnostic.js';
import type { SnapshotHierarchy } from './tracking-node.js';

export type InspectTrackingHierarchyRelationInput = {
  parent: {
    id: string;
    hierarchy?: SnapshotHierarchy;
  };
  child: {
    id: string;
    hierarchy: SnapshotHierarchy;
  };
};

export type InspectTrackingHierarchyRelation = (
  input: InspectTrackingHierarchyRelationInput,
) => TrackingDiagnostic[];
