import { createHierarchyRelationInspector } from '@collab/engine';
import type { TrackingHierarchyRelationInspector } from '../../../application/ports/outbound/hierarchy-relation-inspector.js';
import { trackingDiagnostic } from '../../../domain/diagnostics/tracking-diagnostic.js';

const diagnosticCode = {
  'hierarchy.relation.parent_invalid': 'tracker.hierarchy_parent_invalid',
  'hierarchy.relation.depth_invalid': 'tracker.hierarchy_depth_invalid',
  'hierarchy.relation.root_invalid': 'tracker.hierarchy_root_invalid',
  'hierarchy.relation.path_invalid': 'tracker.hierarchy_path_invalid',
} as const;

export const createEngineHierarchyRelationInspector = (): TrackingHierarchyRelationInspector => {
  const inspector = createHierarchyRelationInspector();
  return {
    inspect: (input) => inspector.inspect(input).map((issue) => (
      trackingDiagnostic('error', diagnosticCode[issue.code], issue.message)
    )),
  };
};
