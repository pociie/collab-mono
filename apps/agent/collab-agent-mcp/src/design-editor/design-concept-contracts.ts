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

export interface DesignPromptTargetSnapshot {
  nodeId: string;
  selector: string;
  targetId?: string;
  targetKind?: string;
  label?: string;
  propertyIds: string[];
}

export interface DesignIdeationBrief {
  schemaVersion: 'design-editor/ideation-brief/v1';
  request: string;
  targetSnapshot?: DesignPromptTargetSnapshot;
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
  feasibility: 'executable' | 'convertible' | 'reference-only';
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

export interface DesignConceptCountPlan {
  targetCount: number;
  batchSize: number;
  minimum: 4;
  maximum: 12;
  maxRegenerationRounds: 1;
  reason:
    | 'user-requested'
    | 'low-complexity'
    | 'default-balanced'
    | 'high-complexity'
    | 'broad-exploration';
}

export interface DesignConceptGenerationPlan {
  promptProfileVersion: string;
  targetCount: number;
  batchSize: number;
  countReason?: DesignConceptCountPlan['reason'];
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
  target?: DesignPromptTargetSnapshot;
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
  origin:
    | { kind: 'test-fixture'; fixtureId: string }
    | {
        kind: 'provider';
        providerId: string;
        modelId: string;
        promptProfileVersion: string;
        seed?: string;
      };
  executable: false;
  sourceApplyAllowed: false;
}

export type DesignConceptGenerationState =
  | 'planned'
  | 'generating'
  | 'partial'
  | 'completed'
  | 'unavailable'
  | 'blocked'
  | 'failed'
  | 'cancelled';

export interface DesignConceptGenerationChannel {
  state: DesignConceptGenerationState;
  reason?: string;
}

export interface DesignConceptGenerationChannels {
  executable: DesignConceptGenerationChannel;
  image: DesignConceptGenerationChannel;
}

export interface DesignConceptSet {
  id: string;
  requestId: string;
  idempotencyKey: string;
  planFingerprint: string;
  followUp?: DesignConceptFollowUpContext;
  conversationRef?: {
    threadId: string;
    turnId: string;
    turnRevision: number;
  };
  targetSnapshot?: DesignPromptTargetSnapshot;
  brief: DesignIdeationBrief | null;
  directions: DesignDirectionPlan[];
  countPlan: DesignConceptCountPlan | null;
  generationPlan?: DesignConceptGenerationPlan;
  generationState: DesignConceptGenerationState;
  generationReason?: string;
  /**
   * Additive per-modality state. Older v1 artifacts can omit this field and
   * remain readable through the aggregate generationState.
   */
  generationChannels?: DesignConceptGenerationChannels;
  imageOperationRef?: {
    operationId: string;
    operationRevision: number;
    state:
      | 'queued'
      | 'generating'
      | 'partial'
      | 'completed'
      | 'failed'
      | 'cancelled'
      | 'unavailable';
    retryOfOperationId?: string;
    cancellation?: {
      reason: string;
      requestedAt: string;
      origin: 'user' | 'timeout' | 'provider' | 'runtime-recovery';
      runtimeAbortObserved: boolean;
      providerCompletion:
        | 'not-dispatched'
        | 'completed-before-cancel'
        | 'uncertain-after-abort'
        | 'uncertain-after-runtime-loss';
      settlement: 'not-authorized' | 'released' | 'settled-observed-units';
    };
    generationMetrics?: {
      initialCandidateCount: number;
      regeneratedCandidateCount: number;
      regenerationRounds: number;
      providerCandidateDispatchCount: number;
      qualityCriticProviderStartCount?: number;
      qualityEvaluatedCandidateCount?: number;
      qualityRejectedCandidateCount?: number;
      qualityCritiqueFailureCount?: number;
    };
    governance?: {
      status: 'authorized' | 'settled' | 'released';
      currency: string;
      authorizedMinorUnits: number;
      consumedGeneratorUnits: number;
      consumedCriticUnits: number;
      settledMinorUnits: number;
    };
  };
  executableVariantIds: string[];
  imageConcepts: DesignImageConcept[];
  createdAt: string;
  updatedAt: string;
}

export interface DesignConceptSetArtifact {
  schemaVersion: 'design-editor/design-concept-sets/v1';
  appId: string;
  runId: string;
  revision: number;
  generatedAt: string;
  sets: DesignConceptSet[];
  notes: string[];
}

export interface DesignConceptSetSummary {
  revision: number;
  setCount: number;
  sets: DesignConceptSet[];
  notes: string[];
  providerDiagnostics?: DesignImageProviderDiagnostics;
}

export interface DesignImageProviderDiagnostics {
  schemaVersion: 'design-editor/image-provider-diagnostics/v1';
  generatedAt: string;
  aggregateReadiness: 'disabled' | 'incomplete' | 'ready' | 'denied';
  generator: DesignImageProviderReadiness;
  critic: DesignImageProviderReadiness;
  governance: {
    readiness: 'ready' | 'incomplete' | 'ledger-mismatch';
    maxCostMinor?: number;
    generatorQuotaUnits?: number;
    criticQuotaUnits?: number;
    reservedMinorUnits?: number;
    settledMinorUnits?: number;
    reservedGeneratorUnits?: number;
    consumedGeneratorUnits?: number;
    reservedCriticUnits?: number;
    consumedCriticUnits?: number;
  };
  redaction: {
    credentialValuesExposed: false;
    environmentDumpExposed: false;
    authorizationHeadersExposed: false;
  };
}

export interface DesignImageProviderReadiness {
  readiness: 'disabled' | 'incomplete' | 'ready';
  code:
    | 'provider-not-selected'
    | 'credential-missing'
    | 'model-missing'
    | 'quote-missing'
    | 'quota-missing'
    | 'ready';
  providerId?: string;
  modelId?: string;
  credential: 'configured' | 'missing';
  unit: 'generator-candidate' | 'vision-critic-evaluation';
  currency?: string;
  unitCostMinor?: number;
  unitLimit?: number;
  supportsAbort?: boolean;
}

export interface DesignConceptCommandResult {
  status: 'committed' | 'replayed';
  revision: number;
  conceptSet: DesignConceptSet;
}
