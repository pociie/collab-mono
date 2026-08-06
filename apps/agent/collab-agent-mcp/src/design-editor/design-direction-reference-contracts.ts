import type { DesignImageConcept, DesignPromptTargetSnapshot } from './design-concept-contracts.js';

export const DESIGN_DIRECTION_REFERENCE_SCHEMA_VERSION =
  'design-editor/design-direction-reference/v1' as const;
export const DESIGN_DIRECTION_REFERENCE_ARTIFACT_VERSION =
  'design-editor/design-direction-references/v1' as const;

export interface DesignDirectionReference {
  schemaVersion: typeof DESIGN_DIRECTION_REFERENCE_SCHEMA_VERSION;
  id: string;
  conceptSetId: string;
  conceptSetPlanFingerprint: string;
  conceptSetArtifactRevision: number;
  requestId: string;
  directionId: string;
  imageConceptId: string;
  imageContentHash: string;
  imageArtifactRef: string;
  imageOrigin: Extract<DesignImageConcept['origin'], { kind: 'provider' }>;
  targetSnapshot?: DesignPromptTargetSnapshot;
  status: 'selected';
  executable: false;
  sourceApplyAllowed: false;
  approvalRequired: true;
  createdAt: string;
}

export interface DesignDirectionReferenceArtifact {
  schemaVersion: typeof DESIGN_DIRECTION_REFERENCE_ARTIFACT_VERSION;
  appId: string;
  runId: string;
  revision: number;
  generatedAt: string;
  references: DesignDirectionReference[];
  idempotencyRecords: Array<{
    key: string;
    fingerprint: string;
    referenceId: string;
    createdAt: string;
  }>;
  sourceApplyAllowed: false;
  notes: string[];
}

export interface DesignDirectionReferenceSummary {
  revision: number;
  referenceCount: number;
  references: DesignDirectionReference[];
  sourceApplyAllowed: false;
  notes: string[];
}

export interface SelectDesignDirectionReferenceInput {
  conceptSetId: string;
  conceptSetArtifactRevision: number;
  imageConceptId: string;
  imageContentHash: string;
  expectedRevision?: number;
  idempotencyKey: string;
  notes?: string;
}

export interface DesignDirectionReferenceCommandResult {
  status: 'committed' | 'replayed';
  revision: number;
  reference: DesignDirectionReference;
  sourceApplyAllowed: false;
}
