import type { DesignImageConcept } from './design-concept-contracts.js';

export const DESIGN_IMAGE_OPERATION_ARTIFACT_SCHEMA_VERSION =
  'design-editor/image-generation-operations/v1' as const;
export const DESIGN_IMAGE_OPERATION_SCHEMA_VERSION =
  'design-editor/image-generation-operation/v1' as const;

export type DesignImageOperationState =
  | 'queued'
  | 'generating'
  | 'partial'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'unavailable';

export interface DesignImageProviderAttempt {
  candidateId: string;
  directionId: string;
  providerId: string;
  modelId: string;
  round: number;
  outcome: 'succeeded' | 'failed';
  attemptCount: number;
  providerRequestId?: string;
  failureCode?: string;
  retryable?: boolean;
}

export interface DesignImageCancellationIntent {
  operationId: string;
  reason: string;
  requestedAt: string;
}

export interface DesignImageCancellationEvidence extends DesignImageCancellationIntent {
  origin: 'user' | 'timeout' | 'provider' | 'runtime-recovery';
  runtimeAbortObserved: boolean;
  providerCompletion:
    | 'not-dispatched'
    | 'completed-before-cancel'
    | 'uncertain-after-abort'
    | 'uncertain-after-runtime-loss';
  settlement: 'not-authorized' | 'released' | 'settled-observed-units';
}

export interface DesignImageGenerationOperation {
  schemaVersion: typeof DESIGN_IMAGE_OPERATION_SCHEMA_VERSION;
  id: string;
  revision: number;
  idempotencyKey: string;
  requestId: string;
  requestFingerprint: `sha256:${string}`;
  candidateCount: number;
  generationMetrics: {
    initialCandidateCount: number;
    regeneratedCandidateCount: number;
    regenerationRounds: number;
    providerCandidateDispatchCount: number;
    qualityCriticProviderStartCount: number;
    qualityEvaluatedCandidateCount: number;
    qualityRejectedCandidateCount: number;
    qualityCritiqueFailureCount: number;
  };
  state: DesignImageOperationState;
  providerId?: string;
  modelId?: string;
  governance?: {
    authorizationId: string;
    currency: string;
    unitCostMinor: number;
    authorizedMinorUnits: number;
    unitLimit: number;
    status: 'authorized' | 'settled' | 'released';
    consumedUnits: number;
    settledMinorUnits: number;
    critic?: {
      providerId: string;
      modelId: string;
      unitCostMinor: number;
      authorizedMinorUnits: number;
      unitLimit: number;
      consumedUnits: number;
      settledMinorUnits: number;
    };
  };
  imageConceptIds: string[];
  imageConcepts: DesignImageConcept[];
  /** Redacted provider evidence. Temporary asset refs and response bodies are excluded. */
  providerAttempts: DesignImageProviderAttempt[];
  cancellation?: DesignImageCancellationEvidence;
  failures: Array<{
    candidateId: string;
    directionId: string;
    reason: string;
    retryable: boolean;
  }>;
  reason?: string;
  retryOfOperationId?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  sourceApplyAllowed: false;
}

export interface DesignImageGenerationOperationArtifact {
  schemaVersion: typeof DESIGN_IMAGE_OPERATION_ARTIFACT_SCHEMA_VERSION;
  appId: string;
  runId: string;
  revision: number;
  generatedAt: string;
  operations: DesignImageGenerationOperation[];
  /** Additive durable intent log. Older v1 artifacts omit this field. */
  cancellationIntents?: DesignImageCancellationIntent[];
  sourceApplyAllowed: false;
  notes: string[];
}

export interface DesignImageCancellationCommandResult {
  status: 'committed' | 'replayed' | 'already-terminal';
  revision: number;
  intent?: DesignImageCancellationIntent;
  operation?: DesignImageGenerationOperation;
}

export interface DesignImageOperationCommandResult {
  status: 'committed' | 'replayed';
  revision: number;
  operation: DesignImageGenerationOperation;
}
