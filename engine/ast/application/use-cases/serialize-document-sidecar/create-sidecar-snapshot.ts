import type { Doc } from '../../../domain/document/active-document.js';
import type { SidecarManifest } from '../../../domain/document/sidecar-manifest.js';
import type { Edge } from '../../../domain/hierarchy/vertex-hierarchy.js';

export const createSidecarSnapshot = (doc: Doc, edges: Edge[] = []): SidecarManifest => {
  const {
    missions,
    promptTemplates,
    workflows,
    adjustmentRequests,
    shareSessions,
    kind: _kind,
    ...docProperties
  } = doc;

  return {
    version: doc.manifestVersion ?? 1,
    doc: docProperties,
    missions,
    edges,
    promptTemplates,
    workflows,
    adjustmentRequests,
    shareSessions,
  };
};
