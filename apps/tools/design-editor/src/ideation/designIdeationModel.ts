import type { AiDesignVariant } from '../mcp/toolTypes';

export const DESIGN_IDEATION_BRIEF_VERSION = 'design-editor/ideation-brief/v1' as const;
export const DESIGN_CONCEPT_SET_VERSION = 'design-editor/design-concept-sets/v1' as const;

export type DesignDiversityAxis =
  | 'visual-metaphor-chart-grammar'
  | 'information-hierarchy-density'
  | 'layout-composition'
  | 'color-mood-material'
  | 'interaction-motion'
  | 'accessibility-legibility'
  | 'target-data-compatibility'
  | 'implementation-feasibility';

export type DesignDirectionFamily = 'conservative' | 'core' | 'divergent' | 'experimental';

export type DesignDirectionFeasibility = 'executable' | 'convertible' | 'reference-only';

export interface DesignTargetSnapshot {
  appId?: string;
  nodeId: string;
  selector: string;
  targetId?: string;
  targetKind?: string;
  label?: string;
  propertyIds?: string[];
}

export interface DesignIdeationBrief {
  schemaVersion: typeof DESIGN_IDEATION_BRIEF_VERSION;
  request: string;
  targetSnapshot?: DesignTargetSnapshot;
  preserve: string[];
  change: string[];
  avoid: string[];
  usageContext?: string;
  requestedCount?: number;
  requestedDirections?: string[];
  referenceArtifactIds?: string[];
  followUp?: DesignConceptFollowUpContext;
}

export interface DesignDirectionPlan {
  id: string;
  family: DesignDirectionFamily;
  axes: DesignDiversityAxis[];
  hypothesis: string;
  promptIntent: string;
  feasibility: DesignDirectionFeasibility;
  userGoalHypothesis?: string;
  visualGrammarCandidates?: string[];
  preservationContract?: string[];
  risks?: string[];
  candidateAllocation?: number;
  whyThisDiffers?: string;
}

export interface DesignConceptFollowUpContext {
  mode: 'more-from-concept' | 'more-directions';
  parentConceptSetId: string;
  parentPlanFingerprint: string;
  parentArtifactRevision: number;
  selectedConcept?:
    | {
        kind: 'image-concept';
        id: string;
        title: string;
        summary: string;
        directionId: string;
        imageReference: {
          artifactRef: string;
          contentHash: string;
          promptProfileVersion: string;
          promptHash?: `sha256:${string}`;
        };
      }
    | {
        kind: 'executable' | 'recipe';
        id: string;
        title: string;
        summary: string;
        directionId: string;
        imageReference?: never;
      };
  selectedDirection?: DesignDirectionPlan;
  excludedDirectionIds: string[];
}

export type DesignConceptCountReason =
  | 'user-requested'
  | 'low-complexity'
  | 'default-balanced'
  | 'high-complexity'
  | 'broad-exploration';

export interface DesignConceptCountPlan {
  targetCount: number;
  batchSize: number;
  minimum: 4;
  maximum: 12;
  maxRegenerationRounds: 1;
  reason: DesignConceptCountReason;
}

export interface DesignConceptGenerationPlan {
  promptProfileVersion: string;
  targetCount: number;
  batchSize: number;
  countReason?: DesignConceptCountReason;
  directionPlanning?: {
    source: 'provider' | 'deterministic-fallback';
    promptProfileVersion:
      | 'design-editor/direction-planner/v1'
      | 'design-editor/direction-planner/v2';
    promptHash?: `sha256:${string}`;
    providerId?: string;
    modelId?: string;
    fallbackReason?: string;
  };
  directions: DesignDirectionPlan[];
  imageSpec: {
    purpose: 'work-reference';
    aspectRatios: string[];
    minLongEdge: number;
  };
  imagePromptPlan?: DesignImagePromptPlan;
  budget: {
    maxCandidates: number;
    maxRegenerationRounds: 1;
  };
}

export interface DesignImagePromptPlan {
  schemaVersion: 'design-editor/image-prompt-plan/v1';
  profileVersion: 'design-editor/image-concept-prompt/v3';
  purpose: 'ui-reference';
  requestId: string;
  target?: DesignTargetSnapshot;
  candidates: Array<{
    candidateId: string;
    directionId: string;
    title: string;
    rationale: string;
    altDescription: string;
    prompt: string;
    promptHash: `sha256:${string}`;
    size: '1024x1024' | '1536x1024' | '1024x1536';
    intendedUsage: 'reference';
  }>;
  planHash: `sha256:${string}`;
}

export type DesignImageConceptOrigin =
  | {
      kind: 'test-fixture';
      fixtureId: string;
    }
  | {
      kind: 'provider';
      providerId: string;
      modelId: string;
      promptProfileVersion: string;
      seed?: string;
    };

export interface DesignImageConcept {
  kind: 'image-concept';
  id: string;
  directionId: string;
  title: string;
  rationale: string;
  altDescription: string;
  artifactRef: string;
  mimeType: 'image/png' | 'image/webp' | 'image/jpeg';
  width: number;
  height: number;
  aspectRatio: string;
  contentHash: string;
  generationPrompt?: {
    profileVersion: string;
    promptHash: `sha256:${string}`;
  };
  perceptualHash?: `dhash64:${string}`;
  critique?: {
    profileVersion: 'design-editor/image-concept-critic/v1';
    semanticFingerprint: `sha256:${string}`;
    perceptualHash?: `dhash64:${string}`;
    deduplicationDisposition: 'accepted';
    quality?: {
      profileVersion: 'design-editor/image-quality-critic/v1';
      providerId: string;
      modelId: string;
      scores: {
        requestFit: number;
        visualDistinctiveness: number;
        legibility: number;
        accessibility: number;
        dataFidelity: number;
        implementationFeasibility: number;
      };
      overallScore: number;
      disposition: 'accepted';
      rejectedCriteria: [];
      findings: string[];
      regenerationGuidance: string;
      evaluatedAt: string;
    };
  };
  origin: DesignImageConceptOrigin;
  executable: false;
  sourceApplyAllowed: false;
}

export type DesignConceptGenerationState =
  | 'legacy'
  | 'planned'
  | 'generating'
  | 'partial'
  | 'completed'
  | 'unavailable'
  | 'blocked'
  | 'failed'
  | 'cancelled';

export interface DesignConceptSetView {
  schemaVersion: typeof DESIGN_CONCEPT_SET_VERSION;
  id: string;
  requestId: string;
  source: 'native' | 'legacy-v1';
  followUp?: DesignConceptFollowUpContext;
  targetSnapshot?: DesignTargetSnapshot;
  brief: DesignIdeationBrief | null;
  directions: readonly DesignDirectionPlan[];
  countPlan: DesignConceptCountPlan | null;
  generationState: DesignConceptGenerationState;
  executableVariantIds: readonly AiDesignVariant['id'][];
  imageConcepts: readonly DesignImageConcept[];
}

export type DesignConceptSet = DesignConceptSetView;

export interface DesignConceptSetCollectionView {
  schemaVersion: typeof DESIGN_CONCEPT_SET_VERSION;
  sets: readonly DesignConceptSetView[];
}
