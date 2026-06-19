import type { TrackingDiagnostic } from '../../../domain/diagnostics/tracking-diagnostic.js';
import type { InspectTrackingHierarchyRelationInput } from '../../../domain/graph/tracking-hierarchy-relation.js';

export interface TrackingHierarchyRelationInspector {
  inspect(input: InspectTrackingHierarchyRelationInput): TrackingDiagnostic[];
}
