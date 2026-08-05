import type {
  DesignConceptGenerationPlan,
  DesignDirectionPlan,
  DesignIdeationBrief,
  DesignImageConcept,
  DesignPromptTargetSnapshot,
} from './design-concept-contracts.js';

export interface ImageGenerationCapability {
  status: 'available' | 'unavailable';
  providerId?: string;
  modelIds: string[];
  mimeTypes: DesignImageConcept['mimeType'][];
  aspectRatios: string[];
  maxBatchSize: number;
  supportsAbort: boolean;
  supportsSeed: boolean;
  billing?: {
    mode: 'free' | 'metered';
    currency?: string;
    estimatedMinorUnitsPerImage?: number;
  };
  conditioning?: {
    mode: 'none' | 'reference-image';
    mimeTypes?: DesignImageConcept['mimeType'][];
    maxReferenceImages?: number;
    maxReferenceBytes?: number;
  };
  quota?: {
    remaining: number;
    unit: 'image';
    resetsAt?: string;
  };
  reason?: string;
}

export interface DesignConceptImageGenerationRequest {
  operationId: string;
  requestId: string;
  promptProfileVersion: string;
  brief?: DesignIdeationBrief;
  targetSnapshot?: DesignPromptTargetSnapshot;
  directions: DesignDirectionPlan[];
  plan: DesignConceptGenerationPlan;
  candidates: DesignConceptImageCandidateRequest[];
}

export interface DesignConceptImageCandidateRequest {
  candidateId: string;
  directionId: string;
  title: string;
  rationale: string;
  altDescription: string;
  prompt: string;
  promptHash: `sha256:${string}`;
  size: '1024x1024' | '1536x1024' | '1024x1536';
  conditioningReferences?: Array<{
    artifactRef: string;
    contentHash: `sha256:${string}`;
    mimeType: DesignImageConcept['mimeType'];
    width: number;
    height: number;
    byteLength: number;
  }>;
}

export interface ImageProviderReceipt {
  candidateId: string;
  directionId: string;
  providerId: string;
  modelId: string;
  temporaryAssetRef: string;
  mimeType: DesignImageConcept['mimeType'];
  /** Provider-issued request identity, validated and redacted before persistence. */
  providerRequestId?: string;
  /** Bounded HTTP attempt count including the successful request. */
  attemptCount?: number;
  seed?: string;
}

export type DesignConceptImageGenerationEvent =
  | { type: 'accepted'; operationId: string }
  | { type: 'candidate-started'; operationId: string; candidateId: string; directionId: string }
  | { type: 'candidate-succeeded'; operationId: string; receipt: ImageProviderReceipt }
  | {
      type: 'candidate-failed';
      operationId: string;
      candidateId: string;
      directionId: string;
      reason: string;
      retryable: boolean;
      providerRequestId?: string;
      attemptCount?: number;
      failureCode?: string;
    }
  | { type: 'cancelled'; operationId: string; reason: string }
  | { type: 'completed'; operationId: string };

export interface DesignConceptImageGenerationPort {
  capability(): Promise<ImageGenerationCapability>;
  start(
    request: DesignConceptImageGenerationRequest,
    signal: AbortSignal,
  ): AsyncIterable<DesignConceptImageGenerationEvent>;
}

export interface ImageAssetMaterializationPort {
  materialize(input: {
    receipt: ImageProviderReceipt;
    requestId: string;
    promptProfileVersion: string;
    title: string;
    rationale: string;
    altDescription: string;
    maxBytes: number;
  }): Promise<DesignImageConcept>;
  discard?(input: { concept: DesignImageConcept; reason: string }): Promise<void>;
}

export interface ImageGenerationOperationProjection {
  operationId: string;
  state:
    | 'planned'
    | 'generating'
    | 'partial'
    | 'completed'
    | 'failed'
    | 'cancelled'
    | 'unavailable';
  terminal: boolean;
  accepted: boolean;
  startedCandidateIds: string[];
  succeededReceipts: ImageProviderReceipt[];
  failures: Array<{
    candidateId: string;
    directionId: string;
    reason: string;
    retryable: boolean;
    providerRequestId?: string;
    attemptCount?: number;
    failureCode?: string;
  }>;
  ignoredLateEventCount: number;
  reason?: string;
}

export class UnavailableDesignConceptImageGenerationAdapter implements DesignConceptImageGenerationPort {
  constructor(
    private readonly unavailableReason = 'image-generation-provider-not-configured: production image generation requires a configured provider capability.',
  ) {}

  async capability(): Promise<ImageGenerationCapability> {
    return {
      status: 'unavailable',
      modelIds: [],
      mimeTypes: [],
      aspectRatios: [],
      maxBatchSize: 0,
      supportsAbort: false,
      supportsSeed: false,
      reason: this.unavailableReason,
    };
  }

  async *start(
    request: DesignConceptImageGenerationRequest,
    _signal: AbortSignal,
  ): AsyncIterable<DesignConceptImageGenerationEvent> {
    throw new Error(
      `${this.unavailableReason} operation=${request.operationId}; no placeholder image was created.`,
    );
  }
}

export async function runDesignConceptImageGeneration(input: {
  port: DesignConceptImageGenerationPort;
  request: DesignConceptImageGenerationRequest;
  signal: AbortSignal;
  onCandidateStarted?: (
    event: Extract<DesignConceptImageGenerationEvent, { type: 'candidate-started' }>,
  ) => Promise<void>;
}): Promise<ImageGenerationOperationProjection> {
  const capability = await input.port.capability();
  if (capability.status !== 'available') {
    return {
      operationId: input.request.operationId,
      state: 'unavailable',
      terminal: true,
      accepted: false,
      startedCandidateIds: [],
      succeededReceipts: [],
      failures: [],
      ignoredLateEventCount: 0,
      reason: capability.reason ?? 'image-generation-provider-unavailable',
    };
  }
  if (
    input.request.candidates.length === 0 ||
    input.request.candidates.length !== input.request.plan.targetCount ||
    input.request.plan.targetCount > capability.maxBatchSize ||
    input.request.plan.targetCount > 12
  ) {
    return {
      operationId: input.request.operationId,
      state: 'failed',
      terminal: true,
      accepted: false,
      startedCandidateIds: [],
      succeededReceipts: [],
      failures: [],
      ignoredLateEventCount: 0,
      reason:
        input.request.candidates.length !== input.request.plan.targetCount
          ? `image generation candidate count mismatch: candidates=${input.request.candidates.length}, target=${input.request.plan.targetCount}`
          : `image generation batch exceeds provider limit: requested=${input.request.plan.targetCount}, max=${Math.min(
              capability.maxBatchSize,
              12,
            )}`,
    };
  }
  const conditioningFailure = imageConditioningCapabilityFailure(
    capability,
    input.request.candidates,
  );
  if (conditioningFailure) {
    return {
      operationId: input.request.operationId,
      state: 'unavailable',
      terminal: true,
      accepted: false,
      startedCandidateIds: [],
      succeededReceipts: [],
      failures: [],
      ignoredLateEventCount: 0,
      reason: conditioningFailure,
    };
  }

  let projection: ImageGenerationOperationProjection = {
    operationId: input.request.operationId,
    state: 'planned',
    terminal: false,
    accepted: false,
    startedCandidateIds: [],
    succeededReceipts: [],
    failures: [],
    ignoredLateEventCount: 0,
  };
  try {
    for await (const event of input.port.start(input.request, input.signal)) {
      if (event.type === 'candidate-started' && input.onCandidateStarted) {
        await input.onCandidateStarted(event);
      }
      projection = reduceImageGenerationEvent(projection, event);
    }
  } catch (error) {
    if (projection.terminal) return projection;
    return {
      ...projection,
      state: input.signal.aborted ? 'cancelled' : 'failed',
      terminal: true,
      reason: error instanceof Error ? error.message : String(error),
    };
  }
  if (!projection.terminal) {
    return {
      ...projection,
      state: projection.succeededReceipts.length ? 'partial' : 'failed',
      terminal: true,
      reason: 'image provider stream ended without a terminal event',
    };
  }
  return projection;
}

function imageConditioningCapabilityFailure(
  capability: ImageGenerationCapability,
  candidates: readonly DesignConceptImageCandidateRequest[],
): string | undefined {
  const references = candidates.flatMap(candidate => candidate.conditioningReferences ?? []);
  if (references.length === 0) return undefined;
  if (capability.conditioning?.mode !== 'reference-image') {
    return 'image-conditioning-unsupported: provider supports semantic text follow-up only';
  }
  const maxReferenceImages = capability.conditioning.maxReferenceImages ?? 0;
  const maxReferenceBytes = capability.conditioning.maxReferenceBytes ?? 0;
  const mimeTypes = capability.conditioning.mimeTypes ?? [];
  for (const candidate of candidates) {
    const candidateReferences = candidate.conditioningReferences ?? [];
    if (candidateReferences.length > maxReferenceImages) {
      return `image-conditioning-reference-count-exceeded: requested=${candidateReferences.length}, max=${maxReferenceImages}`;
    }
    const bytes = candidateReferences.reduce((total, reference) => total + reference.byteLength, 0);
    if (bytes > maxReferenceBytes) {
      return `image-conditioning-reference-bytes-exceeded: requested=${bytes}, max=${maxReferenceBytes}`;
    }
    if (
      candidateReferences.some(
        reference =>
          !mimeTypes.includes(reference.mimeType) ||
          !reference.artifactRef.trim() ||
          !/^sha256:[a-f0-9]{64}$/u.test(reference.contentHash) ||
          !Number.isSafeInteger(reference.width) ||
          reference.width < 1 ||
          !Number.isSafeInteger(reference.height) ||
          reference.height < 1 ||
          !Number.isSafeInteger(reference.byteLength) ||
          reference.byteLength < 1,
      )
    ) {
      return 'image-conditioning-reference-invalid';
    }
  }
  return undefined;
}

export function reduceImageGenerationEvent(
  current: ImageGenerationOperationProjection,
  event: DesignConceptImageGenerationEvent,
): ImageGenerationOperationProjection {
  if (event.operationId !== current.operationId) {
    return {
      ...current,
      ignoredLateEventCount: current.ignoredLateEventCount + 1,
    };
  }
  if (current.terminal) {
    return {
      ...current,
      ignoredLateEventCount: current.ignoredLateEventCount + 1,
    };
  }
  if (event.type === 'accepted') {
    return { ...current, accepted: true, state: 'generating' };
  }
  if (event.type === 'candidate-started') {
    return {
      ...current,
      state: 'generating',
      startedCandidateIds: [...new Set([...current.startedCandidateIds, event.candidateId])],
    };
  }
  if (event.type === 'candidate-succeeded') {
    return {
      ...current,
      state: 'partial',
      startedCandidateIds: [
        ...new Set([...current.startedCandidateIds, event.receipt.candidateId]),
      ],
      succeededReceipts: [...current.succeededReceipts, event.receipt],
    };
  }
  if (event.type === 'candidate-failed') {
    return {
      ...current,
      state: current.succeededReceipts.length ? 'partial' : 'generating',
      startedCandidateIds: [...new Set([...current.startedCandidateIds, event.candidateId])],
      failures: [
        ...current.failures,
        {
          candidateId: event.candidateId,
          directionId: event.directionId,
          reason: event.reason,
          retryable: event.retryable,
          ...(event.providerRequestId ? { providerRequestId: event.providerRequestId } : {}),
          ...(event.attemptCount ? { attemptCount: event.attemptCount } : {}),
          ...(event.failureCode ? { failureCode: event.failureCode } : {}),
        },
      ],
    };
  }
  if (event.type === 'cancelled') {
    return { ...current, state: 'cancelled', terminal: true, reason: event.reason };
  }
  return {
    ...current,
    state: current.succeededReceipts.length ? 'completed' : 'failed',
    terminal: true,
    reason: current.succeededReceipts.length ? undefined : 'provider completed without images',
  };
}
