import { createHash } from 'node:crypto';
import { stat } from 'node:fs/promises';
import type {
  DesignEditorAdapterContext,
  DesignEditorAppAdapter,
  AiDesignVariant,
  AiDesignVariantArtifact,
  AiDesignVariantRequestInput,
  AiDesignVariantSummary,
  BatchConflict,
  BatchPlanSummary,
  EditableDesignModel,
  EditableNode,
  EditableProperty,
  EnqueueAiDesignRequestInput,
  EnqueueDesignRequestInput,
  CreatePreviewPatchInput,
  ExportSourceCandidatesInput,
  ExportSourceCandidateMergeApplyReportInput,
  ExportSourceCandidateMergeProposalInput,
  ExportSourceCandidatePlanInput,
  ExportSourceCandidateWorkPacketsInput,
  PreviewPatch,
  PreviewReviewDecision,
  PreviewReviewReport,
  PreviewSummary,
  PlanBatchInput,
  QueueSnapshot,
  QueueRequest,
  QueueTask,
  QueueSummary,
  ReviewPreviewInput,
  SourceApplyWorkPackets,
  SourceCandidatePlanExport,
  SourceCandidatePlanOperation,
  SourceCandidateMergeApplyReport,
  SourceCandidateMergeApproval,
  SourceCandidateMergeProposalExport,
  SourceCandidateWorkPacket,
  SourceCandidateWorkPacketExport,
  SourceCandidateExport,
  SourcePatchPlan,
  SourcePlanSummary,
  ValidationRunState,
  VisibleControlGroup,
} from './app-adapter.js';
import {
  DEFAULT_DESIGN_EDITOR_RUN_ID,
  DESIGN_EDITOR_ARTIFACT_ROOT,
  readDesignEditorArtifact,
  resolveDesignEditorRunArtifact,
  resolveDesignEditorWorkspaceRoot,
  writeDesignEditorArtifact,
} from './app-adapter.js';
import {
  assertDesignConceptFollowUpContext,
  commitDesignConceptSet,
  fingerprintConceptPlan,
  readDesignConceptSetArtifact,
} from './design-concept-set-store.js';
import {
  DESIGN_DIRECTION_REFERENCE_SCHEMA_VERSION,
  type DesignDirectionReference,
} from './design-direction-reference-contracts.js';
import {
  readDesignDirectionReferenceArtifact,
  selectDesignDirectionReference,
} from './design-direction-reference-store.js';
import {
  commitComponentRecipeVariants,
  discardComponentRecipeVariant,
  fingerprintComponentRecipeCommand,
  readComponentRecipeVariantArtifact,
  replayComponentRecipeCommand,
  selectComponentRecipeVariant,
} from './component-recipe-variant-store.js';
import {
  publishComponentRecipeRegistryManifest,
  readComponentRecipeRegistryPublication,
} from './component-recipe-registry-store.js';
import {
  compileComponentRecipeProposals,
  validateComponentRecipeRegistryPin,
} from './component-recipe-proposal-compiler.js';
import {
  compileDesignRecipeSelectionPrompt,
  type DesignRecipeSelectionPromptDirection,
} from './design-recipe-selection-prompt-profile.js';
import { compileImageReferenceToRecipePrompt } from './image-reference-to-recipe-prompt-profile.js';
import {
  compileProviderControlProposals,
  DESIGN_VARIANT_CONTROL_PROPOSAL_VERSION,
} from './design-variant-control-registry.js';
import { compileDesignIdeationPrompt } from './design-ideation-prompt-profile.js';
import {
  runStructuredDesignDirectionPlanning,
  type DesignDirectionPlanningPort,
} from './design-direction-planning-port.js';
import type {
  DesignConceptGenerationState,
  DesignConceptSet,
  DesignConceptSetArtifact,
  DesignIdeationBrief,
  DesignImageProviderDiagnostics,
  DesignImageProviderReadiness,
} from './design-concept-contracts.js';
import type { DesignConceptImageGenerationRequest } from './design-image-generation-port.js';
import type {
  DesignImageGenerationOperation,
  DesignImageOperationState,
} from './design-image-operation-contracts.js';
import {
  readDesignImageCancellationIntent,
  readDesignImageOperationArtifact,
  reconcileInterruptedDesignImageOperations,
  requestDesignImageOperationCancellation,
} from './design-image-operation-store.js';
import type {
  ComponentRecipeRegistryManifest,
  ComponentRecipeRegistryPin,
  ComponentRecipeSha256,
  ComponentRecipeVariantCommandResult,
  ComponentRecipeVariantProvenance,
  ComponentRecipeVariantSummary,
  ConvertImageReferenceToRecipeInput,
  GenerateComponentRecipeVariantsInput,
} from './component-recipe-contracts.js';
import {
  fingerprintRuntimeCorrelationSourceOperation,
  mapRuntimeCorrelationRecipeSource,
} from './runtime-correlation-source-mapper.js';
import { composeDesignConceptGenerationState } from './design-concept-generation-state.js';
import { designConceptImageGenerationRequest } from './design-image-concept-prompt-profile.js';
import { generateAndMaterializeDesignImages } from './design-image-generation-orchestrator.js';
import {
  configuredOpenAIImageGenerationPort,
  FileSystemImageAssetMaterializationAdapter,
} from './adapters/outbound/image-generation/openai-images-http-adapter.js';
import { configuredOpenAIImageQualityCriticPort } from './adapters/outbound/image-generation/openai-responses-image-quality-critic.js';
import { type ImageGenerationGovernancePort } from './design-image-generation-governance-port.js';
import { FileTransactionalImageGenerationGovernance } from './adapters/outbound/image-generation/file-image-generation-governance.js';
import {
  appendDesignConversationTurn,
  beginDesignConversationTurn,
  finalizeDesignConversationTurn,
  linkDesignConversationVariantSet,
  readDesignConversationArtifact,
  recoverInterruptedDesignConversationTurn,
  summarizeDesignConversations,
} from './design-conversation-store.js';
import type { DesignConversationArtifact } from './design-conversation-contracts.js';
import { io, type Socket } from 'socket.io-client';

export const AGENT_RUNTIME_OBSERVER_APP_ID = 'agent-runtime-observer';
const AI_VARIANTS_ARTIFACT = 'ai-design-variants.json';
const COMPONENT_RECIPE_REGISTRY_ARTIFACT = 'component-recipe-registry-manifest.json';
const DESIGN_VARIANT_TIMEOUT_MS = Number(process.env.COLLAB_DESIGN_EDITOR_AI_TIMEOUT_MS ?? 120_000);
const IMAGE_GENERATION_TIMEOUT_MS = Number(
  process.env.COLLAB_DESIGN_EDITOR_IMAGE_TIMEOUT_MS ?? 180_000,
);
const IMAGE_OPERATION_RECOVERY_GRACE_MS = 10_000;
const MAX_IMAGE_CONCEPT_BYTES = 25 * 1024 * 1024;
const activeImageOperationControllers = new Map<string, AbortController>();
const imageGenerationGovernanceByRuntime = new Map<
  string,
  { configuration: string; port: ImageGenerationGovernancePort }
>();
const DURABLE_IMAGE_CANCELLATION_POLL_MS = 100;

function imageOperationRuntimeKey(
  workspaceRoot: string,
  activeRunId: string,
  operationId: string,
): string {
  return `${workspaceRoot}\u0000${activeRunId}\u0000${operationId}`;
}

async function attachSelectedImageConditioningReference(input: {
  request: DesignConceptImageGenerationRequest;
  brief: DesignIdeationBrief;
  artifact: DesignConceptSetArtifact;
  workspaceRoot: string;
  activeRunId: string;
}): Promise<void> {
  const selected = input.brief.followUp?.selectedConcept;
  if (selected?.kind !== 'image-concept') return;
  const concept = input.artifact.sets
    .flatMap(set => set.imageConcepts)
    .find(
      candidate =>
        candidate.id === selected.id &&
        candidate.artifactRef === selected.imageReference.artifactRef &&
        candidate.contentHash === selected.imageReference.contentHash,
    );
  if (!concept) {
    throw new Error('selected image conditioning reference is not present in durable lineage');
  }
  if (
    concept.mimeType !== 'image/png' ||
    !/^sha256:[a-f0-9]{64}$/u.test(concept.contentHash) ||
    !Number.isSafeInteger(concept.width) ||
    concept.width < 1 ||
    !Number.isSafeInteger(concept.height) ||
    concept.height < 1
  ) {
    throw new Error('selected image conditioning reference metadata is unsupported or invalid');
  }
  const referencePath = resolveDesignEditorRunArtifact(
    input.workspaceRoot,
    input.activeRunId,
    concept.artifactRef,
  );
  const referenceStat = await stat(referencePath);
  if (
    !referenceStat.isFile() ||
    referenceStat.size < 1 ||
    referenceStat.size > MAX_IMAGE_CONCEPT_BYTES
  ) {
    throw new Error('selected image conditioning reference file is unavailable or oversized');
  }
  const reference = {
    artifactRef: concept.artifactRef,
    contentHash: concept.contentHash as `sha256:${string}`,
    mimeType: concept.mimeType,
    width: concept.width,
    height: concept.height,
    byteLength: referenceStat.size,
  };
  for (const candidate of input.request.candidates) {
    candidate.conditioningReferences = [reference];
  }
}

function configuredImageGenerationGovernance(
  workspaceRoot: string,
  activeRunId: string,
  env: NodeJS.ProcessEnv = process.env,
): ImageGenerationGovernancePort | undefined {
  const maxCostMinor = Number(env.COLLAB_DESIGN_EDITOR_IMAGE_MAX_COST_MINOR);
  const quotaUnits = Number(env.COLLAB_DESIGN_EDITOR_IMAGE_QUOTA);
  const criticQuotaUnits = Number(env.COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_QUOTA ?? 0);
  if (
    !Number.isSafeInteger(maxCostMinor) ||
    maxCostMinor < 0 ||
    !Number.isSafeInteger(quotaUnits) ||
    quotaUnits < 0 ||
    !Number.isSafeInteger(criticQuotaUnits) ||
    criticQuotaUnits < 0
  ) {
    return undefined;
  }
  const key = `${workspaceRoot}\u0000${activeRunId}`;
  const configuration = `${maxCostMinor}:${quotaUnits}:${criticQuotaUnits}`;
  const existing = imageGenerationGovernanceByRuntime.get(key);
  if (existing?.configuration === configuration) return existing.port;
  const port = new FileTransactionalImageGenerationGovernance({
    ledgerPath: resolveDesignEditorRunArtifact(
      workspaceRoot,
      activeRunId,
      'image-generation-governance-ledger.json',
    ),
    maxCostMinor,
    quotaUnits,
    criticQuotaUnits,
  });
  imageGenerationGovernanceByRuntime.set(key, { configuration, port });
  return port;
}

export async function imageProviderDiagnostics(
  workspaceRoot: string,
  activeRunId: string,
  env: NodeJS.ProcessEnv = process.env,
): Promise<DesignImageProviderDiagnostics> {
  const generator = providerReadiness({
    selected: env.COLLAB_DESIGN_EDITOR_IMAGE_PROVIDER === 'openai',
    providerId: 'openai-images',
    modelId: env.COLLAB_DESIGN_EDITOR_IMAGE_MODEL,
    credentialConfigured: Boolean(env.OPENAI_API_KEY?.trim()),
    unit: 'generator-candidate',
    unitCostMinor: Number(env.COLLAB_DESIGN_EDITOR_IMAGE_COST_PER_CANDIDATE_MINOR),
    unitLimit: Number(env.COLLAB_DESIGN_EDITOR_IMAGE_QUOTA),
  });
  const critic = providerReadiness({
    selected: env.COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_PROVIDER === 'openai',
    providerId: 'openai-responses-vision',
    modelId: env.COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_MODEL,
    credentialConfigured: Boolean(env.OPENAI_API_KEY?.trim()),
    unit: 'vision-critic-evaluation',
    unitCostMinor: Number(env.COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_COST_PER_EVALUATION_MINOR),
    unitLimit: Number(env.COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_QUOTA),
  });
  const governancePort = configuredImageGenerationGovernance(workspaceRoot, activeRunId, env);
  let governance: DesignImageProviderDiagnostics['governance'] = {
    readiness: governancePort ? 'ready' : 'incomplete',
  };
  if (governancePort?.snapshot) {
    try {
      const snapshot = await governancePort.snapshot();
      governance = {
        readiness: 'ready',
        maxCostMinor: snapshot.maxCostMinor,
        generatorQuotaUnits: snapshot.quotaUnits,
        criticQuotaUnits: snapshot.criticQuotaUnits,
        reservedMinorUnits: snapshot.reservedMinorUnits,
        settledMinorUnits: snapshot.settledMinorUnits,
        reservedGeneratorUnits: snapshot.reservedUnits,
        consumedGeneratorUnits: snapshot.consumedUnits,
        reservedCriticUnits: snapshot.reservedCriticUnits,
        consumedCriticUnits: snapshot.consumedCriticUnits,
      };
    } catch {
      governance = { readiness: 'ledger-mismatch' };
    }
  }
  const aggregateReadiness =
    generator.readiness === 'disabled' && critic.readiness === 'disabled'
      ? 'disabled'
      : generator.readiness === 'incomplete' ||
          critic.readiness === 'incomplete' ||
          governance.readiness !== 'ready'
        ? 'incomplete'
        : 'ready';
  return {
    schemaVersion: 'design-editor/image-provider-diagnostics/v1',
    generatedAt: new Date().toISOString(),
    aggregateReadiness,
    generator,
    critic,
    governance,
    redaction: {
      credentialValuesExposed: false,
      environmentDumpExposed: false,
      authorizationHeadersExposed: false,
    },
  };
}

function providerReadiness(input: {
  selected: boolean;
  providerId: string;
  modelId?: string;
  credentialConfigured: boolean;
  unit: DesignImageProviderReadiness['unit'];
  unitCostMinor: number;
  unitLimit: number;
}): DesignImageProviderReadiness {
  const common = {
    providerId: input.providerId,
    credential: input.credentialConfigured ? ('configured' as const) : ('missing' as const),
    unit: input.unit,
    currency: 'USD',
    supportsAbort: true,
  };
  if (!input.selected) {
    return {
      readiness: 'disabled',
      code: 'provider-not-selected',
      credential: common.credential,
      unit: input.unit,
    };
  }
  if (!input.credentialConfigured) {
    return { ...common, readiness: 'incomplete', code: 'credential-missing' };
  }
  const modelId = input.modelId?.trim();
  if (!modelId) return { ...common, readiness: 'incomplete', code: 'model-missing' };
  if (!Number.isSafeInteger(input.unitCostMinor) || input.unitCostMinor < 0) {
    return { ...common, modelId, readiness: 'incomplete', code: 'quote-missing' };
  }
  if (!Number.isSafeInteger(input.unitLimit) || input.unitLimit < 1) {
    return {
      ...common,
      modelId,
      unitCostMinor: input.unitCostMinor,
      readiness: 'incomplete',
      code: 'quota-missing',
    };
  }
  return {
    ...common,
    modelId,
    unitCostMinor: input.unitCostMinor,
    unitLimit: input.unitLimit,
    readiness: 'ready',
    code: 'ready',
  };
}

function watchDurableImageCancellation(input: {
  workspaceRoot: string;
  runId: string;
  operationId: string;
  controller: AbortController;
}): () => void {
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const poll = async () => {
    if (stopped || input.controller.signal.aborted) return;
    try {
      const intent = await readDesignImageCancellationIntent({
        workspaceRoot: input.workspaceRoot,
        runId: input.runId,
        appId: AGENT_RUNTIME_OBSERVER_APP_ID,
        operationId: input.operationId,
      });
      if (intent) {
        input.controller.abort(intent.reason);
        return;
      }
    } catch {
      // A transient read race must not fabricate a cancellation. The next bounded poll retries.
    }
    if (stopped || input.controller.signal.aborted) return;
    timer = setTimeout(() => void poll(), DURABLE_IMAGE_CANCELLATION_POLL_MS);
    timer.unref?.();
  };
  void poll();
  return () => {
    stopped = true;
    if (timer) clearTimeout(timer);
  };
}

function runId(context: DesignEditorAdapterContext): string {
  return context.runId ?? DEFAULT_DESIGN_EDITOR_RUN_ID;
}

function imageOperationConceptState(
  state: DesignImageOperationState,
): DesignConceptGenerationState {
  return state === 'queued' ? 'planned' : state;
}

function activeImageOperationIds(workspaceRoot: string, activeRunId: string): string[] {
  const prefix = `${workspaceRoot}\u0000${activeRunId}\u0000`;
  return [...activeImageOperationControllers.keys()]
    .filter(key => key.startsWith(prefix))
    .map(key => key.slice(prefix.length));
}

async function reconcileInterruptedImageOperations(
  workspaceRoot: string,
  activeRunId: string,
): Promise<void> {
  const governance = configuredImageGenerationGovernance(workspaceRoot, activeRunId);
  const staleBefore = new Date(
    Date.now() - Math.max(1, IMAGE_GENERATION_TIMEOUT_MS) - IMAGE_OPERATION_RECOVERY_GRACE_MS,
  );
  if (governance) {
    const artifact = await readDesignImageOperationArtifact({
      workspaceRoot,
      runId: activeRunId,
      appId: AGENT_RUNTIME_OBSERVER_APP_ID,
    });
    const knownAuthorizationIds = [
      ...artifact.operations.flatMap(operation =>
        operation.governance ? [operation.governance.authorizationId] : [],
      ),
      ...activeImageOperationIds(workspaceRoot, activeRunId).map(
        operationId => `image-governance:${operationId}`,
      ),
    ];
    await governance.reconcileOrphaned({
      knownAuthorizationIds,
      staleBefore,
      reason: 'image-generation-orphaned-runtime-restart',
    });
  }
  await reconcileInterruptedDesignImageOperations({
    workspaceRoot,
    runId: activeRunId,
    appId: AGENT_RUNTIME_OBSERVER_APP_ID,
    staleBefore,
    excludeOperationIds: activeImageOperationIds(workspaceRoot, activeRunId),
    governance,
  });
}

function projectCurrentImageOperation(
  conceptSet: DesignConceptSet,
  operation: DesignImageGenerationOperation | undefined,
): DesignConceptSet {
  if (!conceptSet.imageOperationRef || !operation) return conceptSet;
  const imageState = imageOperationConceptState(operation.state);
  const executableState =
    conceptSet.generationChannels?.executable.state ??
    (conceptSet.executableVariantIds.length > 0 ? 'completed' : 'unavailable');
  const generation = composeDesignConceptGenerationState({
    executable: {
      state: executableState,
      reason: conceptSet.generationChannels?.executable.reason,
      resultCount: conceptSet.executableVariantIds.length,
    },
    image: {
      state: imageState,
      reason: operation.reason,
      resultCount: operation.imageConcepts.length,
    },
  });
  return {
    ...conceptSet,
    ...generation,
    imageOperationRef: {
      operationId: operation.id,
      operationRevision: operation.revision,
      state: operation.state,
      retryOfOperationId: operation.retryOfOperationId,
      cancellation: operation.cancellation
        ? {
            reason: operation.cancellation.reason,
            requestedAt: operation.cancellation.requestedAt,
            origin: operation.cancellation.origin,
            runtimeAbortObserved: operation.cancellation.runtimeAbortObserved,
            providerCompletion: operation.cancellation.providerCompletion,
            settlement: operation.cancellation.settlement,
          }
        : undefined,
      generationMetrics: operation.generationMetrics,
      governance: operation.governance
        ? {
            status: operation.governance.status,
            currency: operation.governance.currency,
            authorizedMinorUnits:
              operation.governance.authorizedMinorUnits +
              (operation.governance.critic?.authorizedMinorUnits ?? 0),
            consumedGeneratorUnits: operation.governance.consumedUnits,
            consumedCriticUnits: operation.governance.critic?.consumedUnits ?? 0,
            settledMinorUnits: operation.governance.settledMinorUnits,
          }
        : undefined,
    },
    imageConcepts: operation.imageConcepts,
  };
}

export function sourceCandidateWorkPacketIntegrity(
  packet: Omit<SourceCandidateWorkPacket, 'integrityHash'> | SourceCandidateWorkPacket,
): `sha256:${string}` {
  const { integrityHash: _integrityHash, ...integrityInput } = packet as SourceCandidateWorkPacket;
  return canonicalIntegrityHash(integrityInput);
}

function canonicalIntegrityHash(value: unknown): `sha256:${string}` {
  return `sha256:${createHash('sha256')
    .update(JSON.stringify(sortIntegrityJson(value)))
    .digest('hex')}`;
}

function sortIntegrityJson(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortIntegrityJson);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, child]) => [key, sortIntegrityJson(child)]),
  );
}

function propertyCategory(propertyId: string): string {
  if (
    propertyId.includes('density') ||
    propertyId.includes('rhythm') ||
    propertyId.includes('padding') ||
    propertyId.includes('gap')
  ) {
    return 'density-rhythm';
  }
  if (
    propertyId.includes('color') ||
    propertyId.includes('tone') ||
    propertyId.includes('surface')
  ) {
    return 'color-surface-state';
  }
  if (
    propertyId.includes('width') ||
    propertyId.includes('layout') ||
    propertyId.includes('min-width')
  ) {
    return 'layout';
  }
  if (
    propertyId.includes('font') ||
    propertyId.includes('text') ||
    propertyId.includes('value-scale')
  ) {
    return 'typography';
  }
  if (
    propertyId.includes('chart') ||
    propertyId.includes('sparkline') ||
    propertyId.includes('progress') ||
    propertyId.includes('marker')
  ) {
    return 'data-visualization';
  }
  return 'component-style';
}

function controlType(property: EditableProperty): string {
  if (property.controlType) return property.controlType;
  if (property.options?.length) return 'segmented-control';
  if (
    property.kind === 'layout' ||
    property.id.includes('opacity') ||
    property.id.includes('scale') ||
    property.id.includes('width') ||
    property.id.includes('padding')
  ) {
    return 'numeric-control';
  }
  if (property.kind === 'state' || property.id.includes('tone') || property.id.includes('color'))
    return 'color-or-state-control';
  return 'segmented-control';
}

function taskKindForProperties(properties: EditableProperty[]): string {
  const kinds = [...new Set(properties.map(property => property.kind).filter(Boolean))];
  if (kinds.length !== 1) return 'component';
  const [kind] = kinds;
  if (kind === 'visibility') return 'state';
  return kind ?? 'component';
}

function writeScopesForNode(node: EditableNode): string[] {
  return [
    'tools/agent-runtime-observer/src/components/design-editor/sourcePatchPlan.ts',
    'tools/agent-runtime-observer/src/contracts/editableDesignModel.ts',
    ...(node.writeScopes ?? []),
  ];
}

function parallelSafetyForScopes(scopes: string[]): 'serial-required' | 'parallel-safe' {
  return scopes.some(
    scope =>
      scope.endsWith('/src/styles.css') || scope === 'tools/agent-runtime-observer/src/styles.css',
  )
    ? 'serial-required'
    : 'parallel-safe';
}

function slug(input: string): string {
  const normalized = input
    .toLowerCase()
    .replace(/[^a-z0-9가-힣]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return normalized || 'design-edit';
}

function createRequestId(input: EnqueueDesignRequestInput, existingIds: Set<string>): string {
  const base = `req-mcp-${slug(input.targetNodeIds.join('-'))}-${Date.now().toString(36)}`;
  let id = base;
  let suffix = 2;
  while (existingIds.has(id)) {
    id = `${base}-${suffix}`;
    suffix += 1;
  }
  return id;
}

function createPreviewPatchId(input: CreatePreviewPatchInput, existingIds: Set<string>): string {
  const base = `preview-mcp-${slug(input.taskId)}-${Date.now().toString(36)}`;
  let id = base;
  let suffix = 2;
  while (existingIds.has(id)) {
    id = `${base}-${suffix}`;
    suffix += 1;
  }
  return id;
}

export function createQueuedRequest(
  input: EnqueueAiDesignRequestInput,
  id: string,
  conversationRef?: QueueRequest['conversationRef'],
) {
  const requestFingerprint = fingerprintConceptPlan({
    requestText: input.requestText,
    targetNodeIds: input.targetNodeIds,
    targetPropertyIds: input.targetPropertyIds ?? [],
    targetOverlayIds: input.targetOverlayIds ?? [],
    targetOverlaySelectors: input.targetOverlaySelectors ?? [],
    conversationRef,
    ideationBrief: input.ideationBrief,
    generationPlan: input.generationPlan,
  });
  return {
    schemaVersion: 'design-edit-request/v1',
    id,
    createdAt: new Date().toISOString(),
    surfaceId: AGENT_RUNTIME_OBSERVER_APP_ID,
    requestText: input.requestText,
    status: 'queued',
    targetNodeIds: input.targetNodeIds,
    targetPropertyIds: input.targetPropertyIds ?? [],
    targetOverlayIds: input.targetOverlayIds ?? [],
    targetOverlaySelectors: input.targetOverlaySelectors ?? [],
    conversationRef,
    idempotencyKey: input.idempotencyKey,
    requestFingerprint,
    ideationBrief: input.ideationBrief,
    generationPlan: input.generationPlan,
    gapClassification: ['editable-model-gap', 'preview-gap', 'source-apply-gap', 'batching-gap'],
    notes:
      input.notes ??
      'Queued through the MCP design editor tool. Source apply remains approval-gated.',
  };
}

export function resolveFrozenDesignGenerationInput(
  request: QueueRequest,
  input: Pick<AiDesignVariantRequestInput, 'ideationBrief' | 'generationPlan'>,
) {
  if (
    request.ideationBrief &&
    input.ideationBrief &&
    fingerprintConceptPlan(request.ideationBrief) !== fingerprintConceptPlan(input.ideationBrief)
  ) {
    throw new Error('generated design brief does not match the frozen queued brief');
  }
  if (
    request.generationPlan &&
    input.generationPlan &&
    fingerprintConceptPlan(request.generationPlan) !== fingerprintConceptPlan(input.generationPlan)
  ) {
    throw new Error('generated design plan does not match the frozen queued plan');
  }
  return {
    ideationBrief: request.ideationBrief ?? input.ideationBrief,
    generationPlan: request.generationPlan ?? input.generationPlan,
  };
}

export function completedConversationRef(
  artifact: DesignConversationArtifact,
  threadId?: string,
  turnId?: string,
): QueueRequest['conversationRef'] {
  if (!threadId && !turnId) return undefined;
  if (!threadId || !turnId) {
    throw new Error('AI design request conversationRef requires both threadId and turnId');
  }
  const turn = artifact.threads
    .find(thread => thread.id === threadId)
    ?.turns.find(candidate => candidate.id === turnId);
  if (!turn || turn.assistantState !== 'completed') {
    throw new Error(
      `AI design request requires a completed durable conversation turn: ${threadId}/${turnId}`,
    );
  }
  return {
    threadId,
    turnId,
    turnRevision: turn.revision,
  };
}

export function assertConversationCausalReference(
  reference: QueueRequest['conversationRef'],
  threadId?: string,
  turnId?: string,
) {
  if (reference && (reference.threadId !== threadId || reference.turnId !== turnId)) {
    throw new Error(
      `design concept conversation causal reference mismatch: ${reference.threadId}/${reference.turnId}`,
    );
  }
}

function emptyAiVariantArtifact(activeRunId: string): AiDesignVariantArtifact {
  return {
    schemaVersion: 'design-editor/ai-design-variants/v1',
    appId: AGENT_RUNTIME_OBSERVER_APP_ID,
    runId: activeRunId,
    generatedAt: new Date().toISOString(),
    requests: [],
    variants: [],
    notes: [
      'AI design variants are generated as artifact-backed preview suggestions.',
      'Runtime values are preserved and source apply remains approval-gated.',
    ],
  };
}

async function readAiVariantArtifact(
  root: string,
  activeRunId: string,
): Promise<AiDesignVariantArtifact> {
  try {
    return await readDesignEditorArtifact<AiDesignVariantArtifact>(
      root,
      activeRunId,
      AI_VARIANTS_ARTIFACT,
    );
  } catch {
    return emptyAiVariantArtifact(activeRunId);
  }
}

function summarizeAiVariants(artifact: AiDesignVariantArtifact): AiDesignVariantSummary {
  return {
    requestCount: artifact.requests.length,
    variantCount: artifact.variants.length,
    requests: artifact.requests,
    variants: artifact.variants,
    sourceApplyAllowed: false,
    notes: artifact.notes,
  };
}

function componentSelector(nodeId: string): string {
  return `[data-component='${nodeId}']`;
}

interface DesignEditorGatewayPromptResult {
  status: 'completed' | 'failed' | 'waiting_approval' | 'timeout';
  content?: string;
  error?: string;
}

interface ProviderVariantBuildResult {
  variants: AiDesignVariant[];
  note: string;
  generationState: DesignConceptGenerationState;
  generationReason?: string;
}

function chatNamespaceUrl(baseUrl: string): string {
  const trimmed = baseUrl.replace(/\/$/, '');
  return trimmed.endsWith('/chat') ? trimmed : `${trimmed}/chat`;
}

function compactText(text: string, max = 120): string {
  const compact = text.replace(/\s+/g, ' ').trim();
  return compact.length > max ? `${compact.slice(0, max)}...` : compact;
}

function createGatewayRequestRef(request: QueueRequest) {
  return {
    id: `design-editor-${request.id}-${Date.now().toString(36)}`,
    label: 'Design editor AI variants',
    excerpt: compactText(request.requestText ?? request.id, 160),
  };
}

function connectDesignEditorChatSocket(
  context: DesignEditorAdapterContext,
  request: QueueRequest,
): Promise<Socket> {
  const url = chatNamespaceUrl(context.ctx.env.chatApi);
  const userId = context.ctx.env.userId || 'design-editor';
  const channelId = `design-editor-${request.id}`;

  return new Promise((resolveSocket, rejectSocket) => {
    const socket = io(url, {
      path: '/socket.io',
      transports: ['polling', 'websocket'],
      timeout: Math.min(DESIGN_VARIANT_TIMEOUT_MS, 20_000),
    });
    const timer = setTimeout(() => {
      socket.close();
      rejectSocket(
        new Error(`Chat gateway connection timed out after ${DESIGN_VARIANT_TIMEOUT_MS}ms.`),
      );
    }, DESIGN_VARIANT_TIMEOUT_MS);

    socket.once('connect', () => {
      clearTimeout(timer);
      socket.emit('open_session', {
        id: channelId,
        mode: 'sequential',
        participantIds: [userId],
        workflowRef: channelId,
      });
      resolveSocket(socket);
    });

    socket.once('connect_error', error => {
      clearTimeout(timer);
      socket.close();
      rejectSocket(error);
    });
  });
}

function selectedNode(model: EditableDesignModel, request: QueueRequest): EditableNode | undefined {
  const targetNodeId = request.targetNodeIds?.[0];
  return model.nodes?.find(node => node.id === targetNodeId);
}

function nodeSelector(node: EditableNode | undefined, targetNodeId: string): string {
  return (node as { selector?: string } | undefined)?.selector ?? componentSelector(targetNodeId);
}

function designVariantPrompt(input: {
  request: QueueRequest;
  model: EditableDesignModel;
  brief?: DesignIdeationBrief;
  generationPlan?: AiDesignVariantRequestInput['generationPlan'];
}): string {
  const targetNodeId = input.request.targetNodeIds?.[0] ?? AGENT_RUNTIME_OBSERVER_APP_ID;
  const node = selectedNode(input.model, input.request);
  const requestText = input.request.requestText ?? '';
  return compileDesignIdeationPrompt({
    brief: input.brief ?? {
      schemaVersion: 'design-editor/ideation-brief/v1',
      request: requestText,
      preserve: ['runtime data', 'labels', 'counts', 'chart points', 'user content'],
      change: [requestText],
      avoid: ['source edits', 'invented runtime values'],
    },
    target: {
      nodeId: targetNodeId,
      label: node?.label ?? targetNodeId,
    },
    requestedControlIds: input.request.targetPropertyIds ?? [],
    directions: input.generationPlan?.directions,
    countPlan: input.generationPlan
      ? {
          targetCount: input.generationPlan.targetCount,
          batchSize: input.generationPlan.batchSize,
          maxRegenerationRounds: input.generationPlan.budget.maxRegenerationRounds,
          reason: input.generationPlan.countReason,
        }
      : {
          targetCount: 6,
          batchSize: 6,
          maxRegenerationRounds: 1,
        },
  });
}

async function runDesignVariantPrompt(input: {
  context: DesignEditorAdapterContext;
  request: QueueRequest;
  content: string;
  workspaceRoot?: string;
}): Promise<DesignEditorGatewayPromptResult> {
  const socket = await connectDesignEditorChatSocket(input.context, input.request);
  const requestRef = createGatewayRequestRef(input.request);
  const teamId = input.context.ctx.env.teamId || 'product';
  const userId = input.context.ctx.env.userId || 'design-editor';
  const providerId = process.env.COLLAB_DESIGN_EDITOR_AI_PROVIDER || 'codex';
  const model = process.env.COLLAB_DESIGN_EDITOR_AI_MODEL || undefined;

  return new Promise(resolveResult => {
    let settled = false;
    let content = '';
    let error = '';
    const settle = (status: DesignEditorGatewayPromptResult['status']) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      socket.close();
      resolveResult({ status, content: content || undefined, error: error || undefined });
    };
    const timer = setTimeout(() => {
      error = `Chat gateway design prompt timed out after ${DESIGN_VARIANT_TIMEOUT_MS}ms.`;
      settle('timeout');
    }, DESIGN_VARIANT_TIMEOUT_MS);

    socket.on('chat_reply_delta', payload => {
      content += String((payload as { delta?: unknown })?.delta ?? '');
    });
    socket.on('chat_reply', payload => {
      content = String((payload as { content?: unknown })?.content ?? content);
      settle('completed');
    });
    socket.on('approval_requested', () => settle('waiting_approval'));
    socket.on('chat_reply_error', payload => {
      error = String((payload as { message?: unknown })?.message ?? 'Chat prompt failed.');
      settle('failed');
    });
    socket.on('exception', payload => {
      error = String((payload as { message?: unknown })?.message ?? 'Chat socket exception.');
      settle('failed');
    });

    socket.emit('send_chat_prompt', {
      teamId,
      userId,
      content: input.content,
      history: [],
      providerId,
      model,
      reasoningEffort: 'medium',
      workspacePath: input.workspaceRoot,
      contextRefs: [],
      requestRef,
    });
  });
}

function chatGatewayDesignDirectionPlanningPort(
  context: DesignEditorAdapterContext,
  workspaceRoot: string,
): DesignDirectionPlanningPort {
  const providerId = process.env.COLLAB_DESIGN_EDITOR_AI_PROVIDER || 'codex';
  const modelId = process.env.COLLAB_DESIGN_EDITOR_AI_MODEL || 'runtime-default';
  return {
    async capability() {
      return {
        status: 'available',
        providerId: `chat-gateway:${providerId}`,
        modelId,
      };
    },
    async plan(input, signal) {
      if (signal.aborted) throw new Error(abortSignalReason(signal));
      const request: QueueRequest = {
        id: `direction-plan-${input.promptHash.slice('sha256:'.length, 'sha256:'.length + 24)}`,
        status: 'planning',
        requestText: input.brief.request,
        targetNodeIds: input.brief.targetSnapshot?.nodeId
          ? [input.brief.targetSnapshot.nodeId]
          : [],
        targetPropertyIds: input.brief.targetSnapshot?.propertyIds,
      };
      const result = await runDesignVariantPrompt({
        context,
        request,
        content: input.prompt,
        workspaceRoot,
      });
      if (signal.aborted) throw new Error(abortSignalReason(signal));
      if (result.status !== 'completed' || !result.content) {
        throw new Error(
          result.error ?? `chat gateway direction planning ended with status ${result.status}`,
        );
      }
      if (result.content.trim().startsWith('```')) {
        throw new Error('direction planner must return bare JSON');
      }
      return JSON.parse(result.content);
    },
  };
}

function abortSignalReason(signal: AbortSignal) {
  return typeof signal.reason === 'string' && signal.reason.trim()
    ? signal.reason
    : 'design-direction-planning-cancelled';
}

async function componentRecipeVariantSummary(
  root: string,
  activeRunId: string,
): Promise<ComponentRecipeVariantSummary> {
  const artifact = await readComponentRecipeVariantArtifact({
    workspaceRoot: root,
    runId: activeRunId,
    appId: AGENT_RUNTIME_OBSERVER_APP_ID,
  });
  try {
    const registry = await readComponentRecipeRegistry(root, activeRunId);
    const pin = pinComponentRecipeRegistry(registry);
    const validation = validateComponentRecipeRegistryPin(registry, pin);
    if (!validation.valid) throw new Error(validation.reason.message);
    return {
      revision: artifact.revision,
      variantCount: artifact.variants.length,
      variants: artifact.variants,
      sourceApplyAllowed: false,
      registryAvailability: {
        status: 'available',
        registryId: registry.registryId,
        registryVersion: registry.registryVersion,
        manifestHash: registry.manifestHash,
      },
      notes: artifact.notes,
    };
  } catch (error) {
    return {
      revision: artifact.revision,
      variantCount: artifact.variants.length,
      variants: artifact.variants,
      sourceApplyAllowed: false,
      registryAvailability: {
        status: 'unavailable',
        reason:
          error instanceof Error
            ? error.message
            : 'Component recipe registry manifest is unavailable.',
      },
      notes: artifact.notes,
    };
  }
}

async function generateComponentRecipeCommand(input: {
  context: DesignEditorAdapterContext;
  root: string;
  activeRunId: string;
  request: QueueRequest;
  conceptSet: DesignConceptSet;
  registryAtPlan: ComponentRecipeRegistryManifest;
  input: GenerateComponentRecipeVariantsInput | ConvertImageReferenceToRecipeInput;
  provenance: ComponentRecipeVariantProvenance;
  imageReference?: {
    conceptSetId: string;
    conceptSetRevision: number;
    imageConceptId: string;
    imageContentHash: string;
    altDescription: string;
    rationale: string;
  };
}): Promise<ComponentRecipeVariantCommandResult> {
  const target = input.conceptSet.targetSnapshot;
  if (!target) throw new Error('component recipe target snapshot is unavailable');
  const directions = componentRecipeDirections(input.conceptSet);
  if (directions.length === 0) {
    throw new Error('component recipe generation requires at least one planned direction');
  }
  const registryPin = pinComponentRecipeRegistry(input.registryAtPlan);
  const validation = validateComponentRecipeRegistryPin(input.registryAtPlan, registryPin);
  if (!validation.valid) {
    throw new Error(`${validation.reason.code}: ${validation.reason.message}`);
  }
  const allowedRecipeIds = resolveAllowedRecipeIds({
    requestedIds: input.input.allowedRecipeIds,
    recipes: validation.recipes,
    targetNodeId: target.nodeId,
  });
  const targetCount = input.imageReference
    ? 1
    : Math.min(12, Math.max(1, input.conceptSet.countPlan?.targetCount ?? directions.length));
  const commandFingerprint = {
    requestId: input.request.id,
    conceptSetId: input.conceptSet.id,
    conceptPlanFingerprint: input.conceptSet.planFingerprint,
    directions: input.conceptSet.directions,
    target,
    allowedRecipeIds,
    registryPin,
    provenance: input.provenance,
    targetCount,
  };
  const replay = await replayComponentRecipeCommand({
    workspaceRoot: input.root,
    runId: input.activeRunId,
    appId: AGENT_RUNTIME_OBSERVER_APP_ID,
    idempotencyKey: input.input.idempotencyKey,
    operation: input.imageReference ? 'convert-image-reference' : 'generate-direct',
    fingerprintInput: commandFingerprint,
  });
  if (replay) return replay;
  const prompt = input.imageReference
    ? compileImageReferenceToRecipePrompt({
        request: input.conceptSet.brief?.request ?? input.request.requestText ?? input.request.id,
        imageReference: input.imageReference,
        target: { nodeId: target.nodeId, label: target.label },
        directions,
        allowedRecipeIds,
        registry: input.registryAtPlan,
        registryPin,
      })
    : compileDesignRecipeSelectionPrompt({
        brief: {
          request: input.conceptSet.brief?.request ?? input.request.requestText ?? input.request.id,
          preserve: input.conceptSet.brief?.preserve,
          change: input.conceptSet.brief?.change,
          avoid: input.conceptSet.brief?.avoid,
          usageContext: input.conceptSet.brief?.usageContext,
        },
        target: { nodeId: target.nodeId, label: target.label },
        directions,
        targetCount,
        allowedRecipeIds,
        registry: input.registryAtPlan,
        registryPin,
      });
  const provider = await runDesignVariantPrompt({
    context: input.context,
    request: input.request,
    content: prompt,
    workspaceRoot: input.root,
  });
  if (provider.status !== 'completed' || !provider.content) {
    throw new Error(`component recipe provider unavailable: ${provider.error ?? provider.status}`);
  }

  const registryAtCommit = await readComponentRecipeRegistry(input.root, input.activeRunId);
  const compiled = compileComponentRecipeProposals({
    payload: provider.content,
    requestId: input.request.id,
    targetNodeId: target.nodeId,
    targetSelector: target.selector,
    allowedDirectionIds: directions.map(direction => direction.id),
    allowedRecipeIds,
    registry: registryAtCommit,
    registryPin,
    provenance: input.provenance,
    maxVariants: targetCount,
    createdAt: new Date().toISOString(),
    variantIdPrefix: `recipe-${slug(input.request.id)}-${fingerprintComponentRecipeCommand(
      input.input.idempotencyKey,
    ).slice(0, 12)}`,
  });
  if (compiled.status === 'blocked') {
    throw new Error(`${compiled.reason.code}: ${compiled.reason.message}`);
  }
  return commitComponentRecipeVariants({
    workspaceRoot: input.root,
    runId: input.activeRunId,
    appId: AGENT_RUNTIME_OBSERVER_APP_ID,
    expectedRevision: input.input.expectedRevision,
    idempotencyKey: input.input.idempotencyKey,
    operation: input.imageReference ? 'convert-image-reference' : 'generate-direct',
    variants: compiled.variants,
    fingerprintInput: commandFingerprint,
    notes: input.input.notes,
  });
}

function componentRecipeDirections(
  conceptSet: DesignConceptSet,
): DesignRecipeSelectionPromptDirection[] {
  return conceptSet.directions.map(direction => ({
    id: direction.id,
    family: direction.family,
    hypothesis: direction.hypothesis,
    promptIntent: direction.promptIntent,
  }));
}

function latestConceptSetForRequest(
  sets: readonly DesignConceptSet[],
  requestId: string,
): DesignConceptSet {
  const conceptSet = [...sets].reverse().find(set => set.requestId === requestId);
  if (!conceptSet) throw new Error(`design concept set not found for request: ${requestId}`);
  return conceptSet;
}

function resolveAllowedRecipeIds(input: {
  requestedIds?: readonly string[];
  recipes: ReadonlyMap<string, { targetNodeId: string }>;
  targetNodeId: string;
}): string[] {
  const available = [...input.recipes.entries()]
    .filter(([, recipe]) => recipe.targetNodeId === input.targetNodeId)
    .map(([recipeId]) => recipeId);
  const requested = input.requestedIds ? [...new Set(input.requestedIds)] : available;
  const availableSet = new Set(available);
  const unknown = requested.find(recipeId => !availableSet.has(recipeId));
  if (unknown) throw new Error(`component recipe is not allowed for target: ${unknown}`);
  if (requested.length === 0) {
    throw new Error(`no component recipes are registered for target: ${input.targetNodeId}`);
  }
  return requested;
}

async function readComponentRecipeRegistry(
  root: string,
  activeRunId: string,
): Promise<ComponentRecipeRegistryManifest> {
  const publication = await readComponentRecipeRegistryPublication({
    workspaceRoot: root,
    runId: activeRunId,
    appId: AGENT_RUNTIME_OBSERVER_APP_ID,
  });
  if (!publication.manifest) {
    throw new Error(
      `Component recipe registry is unavailable: publish a validated host manifest to ${COMPONENT_RECIPE_REGISTRY_ARTIFACT}.`,
    );
  }
  return publication.manifest;
}

function pinComponentRecipeRegistry(
  registry: ComponentRecipeRegistryManifest,
): ComponentRecipeRegistryPin {
  if (!registry || !Array.isArray(registry.recipes)) {
    throw new Error('Component recipe registry manifest is malformed.');
  }
  return {
    registryId: registry.registryId,
    registryVersion: registry.registryVersion,
    manifestHash: registry.manifestHash,
    recipes: registry.recipes.map(recipe => ({
      recipeId: recipe.recipeId,
      recipeRevision: recipe.recipeRevision,
      recipeHash: recipe.recipeHash,
      rendererId: recipe.rendererId,
      targetNodeId: recipe.targetNodeId,
      targetSelector: recipe.targetSelector,
      placementCapability: recipe.placementCapability,
      dataBinding: { ...recipe.dataBinding },
    })),
  };
}

function isComponentRecipeSha256(value: string): value is ComponentRecipeSha256 {
  return /^sha256:[a-f0-9]{64}$/u.test(value);
}

function assertPublishedComponentRecipeRegistry(
  manifest: ComponentRecipeRegistryManifest,
  model: EditableDesignModel,
) {
  for (const recipe of manifest.recipes) {
    if (recipe.targetNodeId !== 'runtime-static-correlation') {
      throw new Error(
        `component recipe registry target is outside the Phase 4 pilot: ${recipe.targetNodeId}`,
      );
    }
    const node = model.nodes?.find(candidate => candidate.id === recipe.targetNodeId);
    const selector = node ? nodeSelector(node, recipe.targetNodeId) : undefined;
    if (!node || selector !== recipe.targetSelector) {
      throw new Error(
        `component recipe registry target does not match the editable model: ${recipe.recipeId}`,
      );
    }
    if (recipe.placementCapability !== `component-recipe:${recipe.targetNodeId}`) {
      throw new Error(
        `component recipe registry capability is not target-bound: ${recipe.recipeId}`,
      );
    }
  }
}

function extractJsonPayload(text: string): unknown | null {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1];
  const candidate = fenced ?? text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
  if (!candidate.trim()) return null;
  try {
    return JSON.parse(candidate);
  } catch {
    return null;
  }
}

export function compileProviderVariantsFromJson(input: {
  text: string;
  request: QueueRequest;
  targetNodeId: string;
  targetSelector: string;
  existingIds: Set<string>;
  directions: readonly {
    id: string;
    family: 'conservative' | 'core' | 'divergent' | 'experimental';
  }[];
  targetCount: number;
}): {
  variants: AiDesignVariant[];
  blockedReasons: string[];
  parseError?: string;
} {
  const payload = extractJsonPayload(input.text);
  if (
    !isProviderVariantPayload(payload) ||
    payload.schemaVersion !== DESIGN_VARIANT_CONTROL_PROPOSAL_VERSION
  ) {
    return {
      variants: [],
      blockedReasons: [],
      parseError: 'Provider response did not match the exact versioned variant payload schema.',
    };
  }
  const candidates = payload.variants;
  const now = new Date().toISOString();
  const blockedReasons: string[] = [];
  const variants: AiDesignVariant[] = [];
  const directionById = new Map(input.directions.map(direction => [direction.id, direction]));
  const operationSignatures = new Set<string>();

  for (const [index, candidate] of candidates.slice(0, 12).entries()) {
    if (variants.length >= input.targetCount) break;
    if (!isExactProviderVariantCandidate(candidate)) {
      blockedReasons.push(`malformed-candidate: Candidate ${index + 1} has invalid fields.`);
      continue;
    }
    const direction =
      typeof candidate.directionId === 'string'
        ? directionById.get(candidate.directionId)
        : undefined;
    if (directionById.size > 0 && !direction) {
      blockedReasons.push(
        `unknown-direction: Candidate ${index + 1} did not use a supplied direction id.`,
      );
      continue;
    }
    if (directionById.size === 0 && candidate.directionId !== undefined) {
      blockedReasons.push(
        `unknown-direction: Candidate ${index + 1} supplied an unplanned direction id.`,
      );
      continue;
    }
    const compiled = compileProviderControlProposals({
      proposalSchemaVersion: payload.schemaVersion,
      targetNodeId: input.targetNodeId,
      selectedOverlaySelector: input.targetSelector,
      requestedControlIds: input.request.targetPropertyIds ?? [],
      proposals: candidate.controlProposals,
    });
    if (compiled.status === 'blocked') {
      blockedReasons.push(`${compiled.reason.code}: ${compiled.reason.message}`);
      continue;
    }
    const operationSignature = JSON.stringify(
      [...compiled.operations].sort((left, right) => left.name.localeCompare(right.name)),
    );
    if (operationSignatures.has(operationSignature)) {
      blockedReasons.push(
        `duplicate-candidate: Candidate ${index + 1} repeats an existing control combination.`,
      );
      continue;
    }
    operationSignatures.add(operationSignature);
    const base = `variant-provider-${slug(input.request.id)}-${index + 1}`;
    let id = base;
    let suffix = 2;
    while (input.existingIds.has(id)) {
      id = `${base}-${suffix}`;
      suffix += 1;
    }
    input.existingIds.add(id);
    variants.push({
      id,
      requestId: input.request.id,
      title: compactText(candidate.title, 56),
      summary: compactText(candidate.summary, 180),
      directionId: direction?.id,
      directionFamily: direction?.family,
      targetNodeId: input.targetNodeId,
      targetSelector: compiled.targetSelector,
      operations: [...compiled.operations],
      status: 'generated',
      source: 'provider',
      sourceApplyAllowed: false,
      approvalRequired: true,
      preservesRuntimeData: true,
      createdAt: now,
      validation: {
        profileVersion: 'design-editor/provider-control-safety/v1',
        targetNodeId: compiled.targetNodeId,
        targetSelector: compiled.targetSelector,
        controlIds: [...(input.request.targetPropertyIds ?? [])],
      },
    });
  }
  return { variants, blockedReasons };
}

function isProviderVariantPayload(value: unknown): value is {
  schemaVersion: unknown;
  variants: unknown[];
} {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return (
    Object.keys(record).length === 2 &&
    Object.hasOwn(record, 'schemaVersion') &&
    Array.isArray(record.variants)
  );
}

function isExactProviderVariantCandidate(value: unknown): value is {
  directionId?: string;
  title: string;
  summary: string;
  controlProposals: unknown;
} {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  const allowedKeys = new Set(['directionId', 'title', 'summary', 'controlProposals']);
  return (
    Object.keys(record).every(key => allowedKeys.has(key)) &&
    Object.keys(record).length >= 3 &&
    (record.directionId === undefined || typeof record.directionId === 'string') &&
    typeof record.title === 'string' &&
    record.title.trim().length > 0 &&
    typeof record.summary === 'string' &&
    record.summary.trim().length > 0 &&
    Array.isArray(record.controlProposals)
  );
}

async function buildProviderDesignVariants(input: {
  context: DesignEditorAdapterContext;
  request: QueueRequest;
  model: EditableDesignModel;
  existingIds: Set<string>;
  brief?: DesignIdeationBrief;
  generationPlan?: AiDesignVariantRequestInput['generationPlan'];
  providerProposal?: AiDesignVariantRequestInput['providerProposal'];
}): Promise<ProviderVariantBuildResult> {
  const targetNodeId = input.request.targetNodeIds?.[0] ?? AGENT_RUNTIME_OBSERVER_APP_ID;
  const targetSelector =
    input.request.targetOverlaySelectors?.[0] ??
    nodeSelector(selectedNode(input.model, input.request), targetNodeId);
  let proposalText: string;
  if (input.providerProposal) {
    proposalText = JSON.stringify(input.providerProposal);
  } else {
    let prompt: string;
    try {
      prompt = designVariantPrompt({
        request: input.request,
        model: input.model,
        brief: input.brief,
        generationPlan: input.generationPlan,
      });
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      return {
        variants: [],
        note: `Provider proposal compilation blocked before dispatch: ${reason}`,
        generationState: 'blocked',
        generationReason: reason,
      };
    }

    let result: DesignEditorGatewayPromptResult;
    try {
      result = await runDesignVariantPrompt({
        context: input.context,
        request: input.request,
        content: prompt,
      });
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      return {
        variants: [],
        note: `Chat gateway unavailable: ${reason}`,
        generationState: 'unavailable',
        generationReason: reason,
      };
    }
    if (result.status !== 'completed') {
      const reason =
        result.error ?? `Chat gateway design prompt did not complete: ${result.status}`;
      return {
        variants: [],
        note: reason,
        generationState: result.status === 'waiting_approval' ? 'blocked' : 'failed',
        generationReason: reason,
      };
    }
    proposalText = result.content ?? '';
  }
  const targetCount = Math.min(12, Math.max(4, Math.round(input.generationPlan?.targetCount ?? 6)));
  const compiled = compileProviderVariantsFromJson({
    text: proposalText,
    request: input.request,
    targetNodeId,
    targetSelector,
    existingIds: input.existingIds,
    directions: input.generationPlan?.directions ?? [],
    targetCount,
  });
  if (compiled.variants.length > 0) {
    const shortfall = Math.max(0, targetCount - compiled.variants.length);
    const partialReasons = [
      ...compiled.blockedReasons,
      ...(shortfall > 0
        ? [`candidate-shortfall: Provider returned ${compiled.variants.length} of ${targetCount}.`]
        : []),
    ];
    return {
      variants: compiled.variants,
      note: partialReasons.length
        ? `Generated ${compiled.variants.length} of ${targetCount} requested safe variants; excluded ${compiled.blockedReasons.length} invalid or duplicate candidate(s).`
        : `Generated ${compiled.variants.length} safe variants across the versioned direction plan.`,
      generationState: partialReasons.length ? 'partial' : 'completed',
      generationReason: partialReasons.length ? partialReasons.join(' | ') : undefined,
    };
  }
  const reason =
    compiled.parseError ??
    compiled.blockedReasons.join(' | ') ??
    'Provider response produced no safe control proposal.';
  return {
    variants: [],
    note: `No provider variant was promoted: ${reason}`,
    generationState: compiled.parseError ? 'failed' : 'blocked',
    generationReason: reason,
  };
}

function updateVariantStatus(
  artifact: AiDesignVariantArtifact,
  input: AiDesignVariantRequestInput,
  status: AiDesignVariant['status'],
) {
  let matched = false;
  const variants = artifact.variants.map(variant => {
    if (
      variant.requestId !== input.requestId ||
      (input.variantId && variant.id !== input.variantId)
    ) {
      return variant;
    }
    matched = true;
    return { ...variant, status };
  });
  if (!matched) {
    throw new Error(`design variant를 찾을 수 없습니다: ${input.variantId ?? input.requestId}`);
  }
  return {
    ...artifact,
    generatedAt: new Date().toISOString(),
    variants,
  };
}

function taskNodeId(taskId: string, tasks: QueueTask[]): string {
  const task = tasks.find(candidate => candidate.id === taskId);
  if (!task?.targetNodeId) {
    throw new Error(`preview patch를 만들 task를 찾을 수 없습니다: ${taskId}`);
  }
  return task.targetNodeId;
}

function sourceApplyStatus(
  reviewStatus: PreviewReviewDecision['reviewStatus'],
  included: boolean,
  approvalStatus: string,
): PreviewReviewDecision['sourceApplyStatus'] {
  if (reviewStatus === 'rejected') return 'rejected';
  if (!included) return 'not-selected';
  return approvalStatus === 'approved' ? 'ready-for-apply' : 'planned-pending-approval';
}

function createPreviewDecision({
  approvalStatus,
  included = false,
  nodeId,
  notes,
  patch,
  reviewStatus = 'pending-review',
}: {
  approvalStatus: string;
  included?: boolean;
  nodeId: string;
  notes?: string;
  patch: PreviewPatch;
  reviewStatus?: PreviewReviewDecision['reviewStatus'];
}): PreviewReviewDecision {
  return {
    previewPatchId: patch.id,
    taskId: patch.taskId,
    nodeId,
    targetSelector: patch.targetSelector,
    reviewStatus,
    sourceApplyStatus: sourceApplyStatus(reviewStatus, included, approvalStatus),
    sourcePatchPlanIncluded: included,
    reversible: patch.reversible,
    operationCount: patch.operations.length,
    dynamicDataPolicy: 'preserve-runtime-values',
    notes: notes ?? patch.notes ?? 'Queued for preview review through the MCP design editor tool.',
  };
}

function recalculatePreviewReview(
  report: PreviewReviewReport,
  patches: PreviewPatch[],
  sourcePlanAcceptedPreviewPatchIds: string[],
): PreviewReviewReport {
  const patchIds = new Set(patches.map(patch => patch.id));
  const decisions = report.previewDecisions.filter(decision =>
    patchIds.has(decision.previewPatchId),
  );
  const decisionIds = new Set(decisions.map(decision => decision.previewPatchId));
  const acceptedDecisions = decisions.filter(decision => decision.reviewStatus === 'accepted');
  const pendingDecisions = decisions.filter(decision => decision.reviewStatus === 'pending-review');
  const rejectedDecisions = decisions.filter(decision => decision.reviewStatus === 'rejected');
  const sourcePlanIds = new Set(sourcePlanAcceptedPreviewPatchIds);

  return {
    ...report,
    generatedAt: new Date().toISOString(),
    summary: {
      previewCount: patches.length,
      acceptedCount: acceptedDecisions.length,
      pendingCount: pendingDecisions.length,
      rejectedCount: rejectedDecisions.length,
      reversibleCount: patches.filter(patch => patch.reversible).length,
      sourcePlannedCount: decisions.filter(decision => decision.sourcePatchPlanIncluded).length,
      sourceApplyBlockedCount: decisions.filter(
        decision => decision.sourceApplyStatus === 'planned-pending-approval',
      ).length,
    },
    previewDecisions: decisions,
    assertions: {
      allPreviewPatchesReviewed: patches.every(patch => decisionIds.has(patch.id)),
      allAcceptedPreviewsReferenceSourcePlan: acceptedDecisions.every(
        decision => decision.sourcePatchPlanIncluded,
      ),
      allSourcePlanAcceptedPreviewsReviewed: sourcePlanAcceptedPreviewPatchIds.every(
        previewPatchId => {
          const decision = decisions.find(candidate => candidate.previewPatchId === previewPatchId);
          return decision?.reviewStatus === 'accepted' && sourcePlanIds.has(previewPatchId);
        },
      ),
      allPreviewPatchesReversible: patches.every(patch => patch.reversible),
      sourceApplyRemainsApprovalGated: report.sourceApprovalStatus !== 'approved',
      dynamicDataPreserved: true,
    },
  };
}

function summarizePreview(patches: PreviewPatch[], review: PreviewReviewReport): PreviewSummary {
  return {
    patchCount: patches.length,
    reviewSummary: review.summary,
    patches: patches.map(patch => ({
      id: patch.id,
      taskId: patch.taskId,
      targetSelector: patch.targetSelector,
      operationCount: patch.operations.length,
      reversible: patch.reversible,
      notes: patch.notes,
    })),
    decisions: review.previewDecisions,
    assertions: review.assertions,
  };
}

function artifactPath(runIdValue: string, filename: string): string {
  return `${DESIGN_EDITOR_ARTIFACT_ROOT}/runs/${runIdValue}/${filename}`;
}

function summarizeSourcePlan({
  activeRunId,
  approval,
  includeOperations,
  plan,
  readiness,
  sourceApplyWork,
}: {
  activeRunId: string;
  approval: {
    status?: string;
    approvedModes?: string[];
  };
  includeOperations: boolean;
  plan: SourcePatchPlan;
  readiness: {
    recommendation?: string;
    destructiveApplyAllowed?: boolean;
    destructiveRevertAllowed?: boolean;
  };
  sourceApplyWork: SourceApplyWorkPackets | null;
}): SourcePlanSummary {
  return {
    sourcePlanId: plan.id,
    status: plan.status,
    acceptedPreviewCount: plan.acceptedPreviewPatchIds?.length ?? 0,
    writeScopeCount: plan.writeScopes?.length ?? 0,
    operationCount: plan.cssVariableOperations?.length ?? 0,
    approvalStatus: approval.status,
    approvedModes: approval.approvedModes ?? [],
    readinessRecommendation: readiness.recommendation,
    destructiveApplyAllowed: readiness.destructiveApplyAllowed,
    destructiveRevertAllowed: readiness.destructiveRevertAllowed,
    dynamicDataPolicy: 'preserve-runtime-values',
    sourceApplyWorkPacketCount: sourceApplyWork?.packets?.length ?? 0,
    writeScopes: plan.writeScopes ?? [],
    operations: includeOperations ? (plan.cssVariableOperations ?? []) : undefined,
    artifacts: {
      sourcePlan: artifactPath(activeRunId, 'source-patch-plan.json'),
      sourceApproval: artifactPath(activeRunId, 'source-apply-approval.json'),
      approvalReadiness: artifactPath(activeRunId, 'source-approval-readiness-report.json'),
      sourceApplyWorkPackets: artifactPath(activeRunId, 'source-apply-work-packets.json'),
    },
  };
}

function summarizeSourceCandidates(candidates: SourceCandidateExport['candidates']) {
  return {
    total: candidates.length,
    approvalRequired: candidates.filter(candidate => candidate.status === 'approval-required')
      .length,
    blocked: candidates.filter(candidate => candidate.status === 'blocked').length,
  };
}

function assertSourceCandidateIntegrity(
  candidate: SourceCandidateExport['candidates'][number],
): void {
  const pin = candidate.componentRecipeApprovalPin;
  const mapping = candidate.componentRecipeSourceMapping;
  if (candidate.operationKind !== 'component-recipe') {
    if (pin || mapping) {
      throw new Error(
        `component recipe source metadata is not allowed on ${candidate.operationKind}: ${candidate.id}`,
      );
    }
    return;
  }
  if (
    !pin ||
    !mapping ||
    pin.schemaVersion !== 'design-editor/component-recipe-approval-pin/v1' ||
    pin.candidateId !== candidate.id ||
    pin.candidateIdentityHash !== candidate.value ||
    !isComponentRecipeSha256(pin.candidateIdentityHash) ||
    !isComponentRecipeSha256(pin.recipeHash) ||
    !isComponentRecipeSha256(pin.manifestHash) ||
    !isComponentRecipeSha256(pin.writeScopeHash) ||
    pin.sourceMappingRevision !== mapping.sourceMappingRevision ||
    mapping.schemaVersion !== 'design-editor/component-recipe-source-mapping/v1' ||
    !mapping.mapperId ||
    mapping.operationHash !== fingerprintRuntimeCorrelationSourceOperation(mapping.operation) ||
    mapping.operation.adapterId !== mapping.sourceAdapter ||
    mapping.operation.targetFile !== mapping.targetFile ||
    mapping.operation.recipeId !== candidate.property ||
    mapping.sourceAdapter !== candidate.sourceAdapter ||
    mapping.targetFile !== candidate.targetFile ||
    mapping.writeScopes.length === 0 ||
    new Set(mapping.writeScopes).size !== mapping.writeScopes.length ||
    mapping.writeScopes.some((scope, index) => scope !== [...mapping.writeScopes].sort()[index]) ||
    !mapping.writeScopes.includes(mapping.targetFile) ||
    pin.writeScopeHash !== canonicalIntegrityHash(mapping.writeScopes) ||
    candidate.sourceAdapter !== 'agent-runtime-observer/runtime-correlation-default-recipe/v1' ||
    candidate.guardrailLevel !== 'structural-review' ||
    (candidate.status !== 'blocked' && candidate.status !== 'approval-required') ||
    candidate.sourceApplyAllowed !== false ||
    !candidate.guardrailChecks.includes('source-approval-required') ||
    !candidate.guardrailChecks.includes('structural-change-reviewed') ||
    !candidate.guardrailChecks.includes('coordinator-approval-required')
  ) {
    throw new Error(
      `invalid or prematurely promotable component recipe source candidate: ${candidate.id}`,
    );
  }
}

function assertSourceCandidatePlanOperationIntegrity(
  operation: SourceCandidatePlanOperation,
): void {
  const candidateProjection = {
    ...operation,
    id: operation.candidateId,
  } as SourceCandidateExport['candidates'][number];
  assertSourceCandidateIntegrity(candidateProjection);
  const expectedPlanAction = candidatePlanAction(candidateProjection);
  if (
    operation.planAction !== expectedPlanAction ||
    operation.approvalRequired !== (operation.status === 'approval-required') ||
    operation.sourceApplyAllowed !== false
  ) {
    throw new Error(`invalid persisted source candidate plan operation: ${operation.candidateId}`);
  }
}

function candidatePlanAction(
  candidate: SourceCandidateExport['candidates'][number],
): SourceCandidatePlanOperation['planAction'] {
  if (candidate.status === 'blocked') return 'blocked';
  if (
    candidate.sourceAdapter === 'layout-edit' ||
    candidate.sourceAdapter === 'text-replace' ||
    candidate.sourceAdapter === 'asset-replace' ||
    candidate.sourceAdapter === 'icon-replace' ||
    candidate.sourceAdapter === 'component-replace' ||
    candidate.sourceAdapter === 'component-recipe-placement' ||
    candidate.sourceAdapter === 'structural-preview'
  ) {
    return 'needs-source-mapping';
  }
  if (!candidate.targetFile || !candidate.sourceAdapter) return 'needs-source-mapping';
  return 'propose-source-operation';
}

function summarizeSourceCandidatePlan(
  operations: SourceCandidatePlanOperation[],
  acceptedPreviewPatchIds: string[],
) {
  const writeScopes = [
    ...new Set(
      operations
        .map(operation => operation.targetFile)
        .filter((value): value is string => Boolean(value)),
    ),
  ];
  return {
    writeScopes,
    summary: {
      candidateCount: operations.length,
      operationCount: operations.length,
      approvalRequired: operations.filter(operation => operation.approvalRequired).length,
      blocked: operations.filter(operation => operation.status === 'blocked').length,
      writeScopeCount: writeScopes.length,
      acceptedPreviewCount: acceptedPreviewPatchIds.length,
    },
  };
}

function sourceCandidateWorkOperation(
  operation: SourceCandidatePlanOperation,
): SourceCandidateWorkPacket['sourceOperations'][number] | null {
  if (
    operation.operationKind === 'component-recipe' &&
    operation.planAction === 'propose-source-operation' &&
    operation.componentRecipeSourceMapping
  ) {
    const mapping = operation.componentRecipeSourceMapping;
    return {
      ...mapping.operation,
      operationHash: mapping.operationHash,
    };
  }
  if (!operation.value || !operation.targetFile) return null;
  if (operation.planAction === 'propose-source-operation' && operation.property?.startsWith('--')) {
    return {
      variable: operation.property,
      value: operation.value,
      targetFile: operation.targetFile,
      tokenPath: operation.tokenPath,
    };
  }

  if (
    operation.nodeId === 'module-priority-table' &&
    operation.targetSelector === "[data-component='module-table-grid']" &&
    operation.operationKind === 'inline-style' &&
    operation.property === 'min-width'
  ) {
    return {
      variable: '--module-table-min-width',
      value: operation.value,
      targetFile: operation.targetFile,
      tokenPath: operation.tokenPath,
    };
  }

  return null;
}

function sourceCandidateWorkSourceAdapter(operation: SourceCandidatePlanOperation): string {
  if (operation.sourceAdapter) return operation.sourceAdapter;
  if (
    operation.nodeId === 'module-priority-table' &&
    operation.targetSelector === "[data-component='module-table-grid']" &&
    operation.property === 'min-width'
  ) {
    return 'module-priority-table-css';
  }
  return 'unmapped-source-candidate';
}

function sourceCandidateWorkBucket(operation: SourceCandidatePlanOperation): 'mapped' | 'blocked' {
  return sourceCandidateWorkOperation(operation) ? 'mapped' : 'blocked';
}

function sourceCandidateWorkMappingNote(operation: SourceCandidatePlanOperation): string {
  if (operation.operationKind === 'component-recipe' && operation.componentRecipeSourceMapping) {
    return `App-owned mapper ${operation.componentRecipeSourceMapping.mapperId}@${operation.componentRecipeSourceMapping.sourceMappingRevision} pinned registered operation ${operation.componentRecipeSourceMapping.operationHash}; execution still requires exact merge and source approval.`;
  }
  if (
    operation.nodeId === 'module-priority-table' &&
    operation.targetSelector === "[data-component='module-table-grid']" &&
    operation.operationKind === 'inline-style' &&
    operation.property === 'min-width'
  ) {
    return 'Source-structure review maps inline min-width preview to --module-table-min-width in tools/agent-runtime-observer/src/styles.css.';
  }
  if (operation.sourceAdapter === 'layout-edit') {
    return `Layout edit candidate records strategy=${operation.editStrategy ?? 'unknown'}${operation.layoutContextSummary ? ` (${operation.layoutContextSummary})` : ''}; it requires a responsive source contract before executable source work is generated.`;
  }
  if (operation.sourceAdapter === 'text-replace') {
    return 'Text replacement candidate remains source-mapping blocked until the coordinator proves the selected text is static copy rather than runtime data.';
  }
  if (operation.sourceAdapter === 'asset-replace') {
    return 'Asset replacement candidate remains source-mapping blocked until image ownership, import path, and runtime data safety are mapped.';
  }
  if (operation.sourceAdapter === 'icon-replace') {
    return 'Icon replacement candidate remains source-mapping blocked until icon ownership, import path, and component contract safety are mapped.';
  }
  if (operation.sourceAdapter === 'component-replace') {
    return 'Component replacement candidate remains source-mapping blocked until a component registry and compatible prop contract are mapped.';
  }
  if (operation.sourceAdapter === 'structural-preview') {
    return 'Structural preview candidate records visibility/delete intent only; it requires structural source mapping before source work is generated.';
  }
  if (operation.planAction === 'propose-source-operation') {
    if (operation.sourceAdapter === 'token-reference') {
      return `Token reference candidate maps ${operation.tokenPath ?? 'the selected token'} to ${operation.property ?? 'the target style'} after source approval.`;
    }
    return 'Candidate already exposes a source operation through a declared source adapter.';
  }
  if (
    operation.nodeId === 'module-priority-table' &&
    operation.targetSelector === "[data-component='module-table-grid']" &&
    operation.operationKind === 'inline-style' &&
    operation.property === 'width'
  ) {
    return 'Inline width preview remains blocked because persisting a fixed table width would bypass the responsive --module-table-min-width contract.';
  }
  return (
    {
      'inline-style':
        'Inline style candidate still requires source-structure mapping before it can become executable source work.',
      'class-toggle':
        'Class toggle candidate still requires structural review before source work can be generated.',
      attribute:
        'Attribute candidate still requires structural review before source work can be generated.',
      'attribute-toggle':
        'Attribute candidate still requires structural review before source work can be generated.',
      'text-content':
        'Text content candidate still requires runtime-data-safe source mapping before source work can be generated.',
      'css-variable': 'CSS variable candidate could not be resolved to a safe source operation.',
    }[operation.operationKind] ??
    'Candidate still requires source-structure mapping before source work can be generated.'
  );
}

function sourceCandidateWorkStatus({
  approvedForApply,
  hasBlockedMapping,
  sourceOperationCount,
}: {
  approvedForApply: boolean;
  hasBlockedMapping: boolean;
  sourceOperationCount: number;
}): SourceCandidateWorkPacket['status'] {
  if (hasBlockedMapping) return 'blocked-source-mapping';
  if (sourceOperationCount === 0) return 'blocked-no-source-operations';
  if (!approvedForApply) return 'blocked-pending-approval';
  return 'ready-for-approval';
}

function summarizeSourceCandidateWorkPackets(packets: SourceCandidateWorkPacket[]) {
  return {
    packetCount: packets.length,
    readyForApproval: packets.filter(packet => packet.status === 'ready-for-approval').length,
    blockedSourceMapping: packets.filter(packet => packet.status === 'blocked-source-mapping')
      .length,
    blockedPendingApproval: packets.filter(packet => packet.status === 'blocked-pending-approval')
      .length,
    sourceOperationCount: packets.reduce(
      (total, packet) => total + packet.sourceOperations.length,
      0,
    ),
  };
}

function excludedMergeReason(packet: SourceCandidateWorkPacket): string {
  if (packet.status === 'blocked-source-mapping') {
    return 'Packet is excluded because at least one candidate still requires source-structure mapping review.';
  }
  if (packet.status === 'blocked-pending-approval') {
    return 'Packet is excluded because source approval does not allow the requested mode yet.';
  }
  if (packet.status === 'blocked-no-source-operations') {
    return 'Packet is excluded because it has no executable source operations.';
  }
  return `Packet is excluded because status ${packet.status} is not merge-ready.`;
}

function summarizeSourceCandidateMergeProposal(
  mergePackets: SourceCandidateMergeProposalExport['mergePackets'],
  excludedPackets: SourceCandidateMergeProposalExport['excludedPackets'],
) {
  const targetWriteScopes = new Set(mergePackets.flatMap(packet => packet.writeScopes));
  return {
    readyPacketCount: mergePackets.length,
    excludedPacketCount: excludedPackets.length,
    sourceOperationCount: mergePackets.reduce(
      (total, packet) => total + packet.sourceOperations.length,
      0,
    ),
    targetWriteScopeCount: targetWriteScopes.size,
  };
}

export function sourceCandidateMergeApproved(
  proposal: SourceCandidateMergeProposalExport,
  approval: SourceCandidateMergeApproval,
): boolean {
  const proposedIds = proposal.mergePackets.map(packet => packet.sourceCandidateWorkPacketId);
  const excludedIds = proposal.excludedPackets.map(packet => packet.sourceCandidateWorkPacketId);
  const approvedPins = new Map(
    (approval.approvedPacketIntegrity ?? []).map(pin => [
      pin.sourceCandidateWorkPacketId,
      pin.integrityHash,
    ]),
  );
  return (
    approval.status === 'approved' &&
    approval.decisionId === 'approve-merge' &&
    approval.requiresExplicitApply === true &&
    approval.writesSource === false &&
    approval.writesSourceApplyWorkPackets === false &&
    proposal.sourceApplyAllowed === false &&
    proposal.writesSource === false &&
    approval.runId === proposal.runId &&
    approval.sourceCandidateMergeProposalId === proposal.id &&
    approval.sourceCandidateWorkPacketsId === proposal.sourceCandidateWorkPacketsId &&
    approval.sourceApplyWorkPacketsId === proposal.sourceApplyWorkPacketsId &&
    approval.sourceApprovalId === proposal.sourceApprovalId &&
    approval.approvedMergePacketIds.length === proposedIds.length &&
    new Set(approval.approvedMergePacketIds).size === proposedIds.length &&
    proposedIds.every(id => approval.approvedMergePacketIds.includes(id)) &&
    approval.excludedPacketIds.length === excludedIds.length &&
    new Set(approval.excludedPacketIds).size === excludedIds.length &&
    excludedIds.every(id => approval.excludedPacketIds.includes(id)) &&
    approval.approvedPacketIntegrity.length === proposedIds.length &&
    approvedPins.size === proposedIds.length &&
    proposal.mergePackets.every(
      packet =>
        approvedPins.get(packet.sourceCandidateWorkPacketId) ===
        packet.sourceCandidateWorkPacketIntegrityHash,
    )
  );
}

function sourceCandidateMergeApplyStatus(
  proposal: SourceCandidateMergeProposalExport,
  approval: SourceCandidateMergeApproval,
): SourceCandidateMergeApplyReport['status'] {
  return sourceCandidateMergeApproved(proposal, approval) &&
    proposal.mergePackets.length > 0 &&
    proposal.assertions.onlyReadyPacketsProposed
    ? 'pass'
    : 'blocked';
}

function statusCount(checks: Array<{ status?: string }>, status: string): number {
  return checks.filter(check => check.status === status).length;
}

function summarizeValidationState({
  activeRunId,
  completion,
  nextActions,
  runManifest,
  schemaValidation,
  scoreDelta,
  validation,
  visualAudit,
}: {
  activeRunId: string;
  completion: Record<string, unknown> | null;
  nextActions: Record<string, unknown> | null;
  runManifest: Record<string, unknown> | null;
  schemaValidation: {
    assertions?: {
      allValidationsPassed?: boolean;
    };
    summary?: {
      artifactCount?: number;
      failedCount?: number;
    };
  } | null;
  scoreDelta: Record<string, unknown> | null;
  validation: {
    status?: string;
    checks?: Array<{
      id: string;
      status: string;
      evidence?: string;
    }>;
  };
  visualAudit: Record<string, unknown> | null;
}): ValidationRunState {
  const checks = validation.checks ?? [];
  return {
    validationStatus: validation.status,
    checkCount: checks.length,
    passedCheckCount: statusCount(checks, 'pass'),
    blockedCheckCount: statusCount(checks, 'blocked'),
    failedCheckCount: statusCount(checks, 'fail'),
    checks,
    schemaValidationStatus: schemaValidation?.assertions?.allValidationsPassed ? 'pass' : 'fail',
    schemaArtifactCount: schemaValidation?.summary?.artifactCount,
    schemaFailedCount: schemaValidation?.summary?.failedCount,
    runManifestStatus: typeof runManifest?.status === 'string' ? runManifest.status : undefined,
    completionStatus: typeof completion?.status === 'string' ? completion.status : undefined,
    nextActionStatus: typeof nextActions?.status === 'string' ? nextActions.status : undefined,
    visualAuditStatus: typeof visualAudit?.status === 'string' ? visualAudit.status : undefined,
    scoreDeltaStatus: typeof scoreDelta?.status === 'string' ? scoreDelta.status : undefined,
    artifacts: {
      validation: artifactPath(activeRunId, 'validation-result.json'),
      schemaValidation: artifactPath(activeRunId, 'schema-validation-report.json'),
      runManifest: artifactPath(activeRunId, 'run-manifest.json'),
      completion: artifactPath(activeRunId, 'plan-completion-audit.json'),
      nextActions: artifactPath(activeRunId, 'next-action-report.json'),
      visualAudit: artifactPath(activeRunId, 'visual-audit-run.json'),
      scoreDelta: artifactPath(activeRunId, 'score-delta-comparison.json'),
    },
  };
}

function createTasksForRequests(requests: QueueRequest[], nodes: EditableNode[]): QueueTask[] {
  return requests.flatMap(request =>
    (request.targetNodeIds ?? [])
      .map(nodeId => nodes.find(node => node.id === nodeId))
      .filter((node): node is EditableNode => Boolean(node))
      .map(node => {
        const selectedPropertyIds =
          (request.targetPropertyIds ?? []).length > 0
            ? (node.editableProperties ?? [])
                .filter(property => request.targetPropertyIds?.includes(property.id))
                .map(property => property.id)
            : (node.editableProperties ?? []).map(property => property.id);
        const selectedProperties = (node.editableProperties ?? []).filter(property =>
          selectedPropertyIds.includes(property.id),
        );
        const writeScope = writeScopesForNode(node);
        const parallelSafety = parallelSafetyForScopes(writeScope);
        return {
          schemaVersion: 'design-edit-task/v1',
          id: `task-${request.id}-${node.id}`,
          requestId: request.id,
          taskKind: taskKindForProperties(selectedProperties),
          targetNodeId: node.id,
          targetPropertyIds: selectedPropertyIds,
          targetOverlayIds: request.targetOverlayIds ?? [],
          targetOverlaySelectors: request.targetOverlaySelectors ?? [],
          status: request.status === 'previewing' ? 'preview-ready' : 'queued',
          writeScope,
          parallelSafety,
          inputs: [
            'resources/plan/design/editor-model/design-edit-request.schema.json',
            'resources/plan/design/editor-model/design-edit-task.schema.json',
            'resources/plan/design/pilots/agent-runtime-observer/preview-adapter-map.md',
          ],
          expectedOutputs: [
            (request.targetOverlayIds ?? []).length > 0
              ? 'group edit task for selected overlay targets'
              : 'decomposed design edit task',
            'preview-ready component control',
            'bounded source patch plan candidate',
          ],
        };
      }),
  );
}

function createBatchesForTasks(tasks: QueueTask[]) {
  if (tasks.length === 0) return [];

  const serialTasks = tasks.filter(task => task.parallelSafety === 'serial-required');
  const parallelTasks = tasks.filter(task => task.parallelSafety === 'parallel-safe');
  const batches: NonNullable<QueueSnapshot['snapshot']>['batches'] = [];

  if (serialTasks.length > 0) {
    batches.push({
      schemaVersion: 'design-edit-batch/v1',
      id: 'batch-design-editor-serial-preview',
      batchKind: 'serial',
      taskIds: serialTasks.map(task => task.id),
      status: serialTasks.every(task => task.status === 'preview-ready')
        ? 'preview-ready'
        : 'planned',
      conflictReasons: [
        'Tasks touch shared preview infrastructure, source patch planning, or the shared application stylesheet.',
      ],
      validationRequired: true,
    });
  }

  if (parallelTasks.length > 0) {
    batches.push({
      schemaVersion: 'design-edit-batch/v1',
      id: 'batch-design-editor-parallel-preview',
      batchKind: 'parallel-safe',
      taskIds: parallelTasks.map(task => task.id),
      status: parallelTasks.every(task => task.status === 'preview-ready')
        ? 'preview-ready'
        : 'planned',
      conflictReasons: [],
      validationRequired: true,
    });
  }

  return batches;
}

function assertQueueTargets(input: EnqueueDesignRequestInput, nodes: EditableNode[]) {
  if (input.requestText.trim().length === 0) {
    throw new Error('requestText는 비어 있을 수 없습니다.');
  }
  if (input.targetNodeIds.length === 0) {
    throw new Error('targetNodeIds는 최소 1개 이상이어야 합니다.');
  }

  const nodeMap = new Map(nodes.map(node => [node.id, node]));
  const missingNodes = input.targetNodeIds.filter(nodeId => !nodeMap.has(nodeId));
  if (missingNodes.length > 0) {
    throw new Error(`알 수 없는 design node입니다: ${missingNodes.join(', ')}`);
  }

  const propertyIds = input.targetPropertyIds ?? [];
  if (propertyIds.length === 0) return;

  const validPropertyIds = new Set(
    input.targetNodeIds.flatMap(
      nodeId => nodeMap.get(nodeId)?.editableProperties?.map(property => property.id) ?? [],
    ),
  );
  const missingProperties = propertyIds.filter(propertyId => !validPropertyIds.has(propertyId));
  if (missingProperties.length > 0) {
    throw new Error(
      `대상 node에서 찾을 수 없는 editable property입니다: ${missingProperties.join(', ')}`,
    );
  }
}

function assertAiQueueTarget(input: EnqueueDesignRequestInput, nodes: EditableNode[]) {
  if (input.targetNodeIds.length !== 1) {
    throw new Error('AI design variant generation supports exactly one target node.');
  }
  if ((input.targetOverlaySelectors?.length ?? 0) > 1) {
    throw new Error('AI design variant generation supports at most one target overlay selector.');
  }
  const node = nodes.find(candidate => candidate.id === input.targetNodeIds[0]);
  if (!node) {
    throw new Error(`알 수 없는 design node입니다: ${input.targetNodeIds[0]}`);
  }
  const selectedSelector = input.targetOverlaySelectors?.[0];
  if (!selectedSelector) return;
  const declaredSelectors = new Set<string>([
    ...(node.selector ? [node.selector] : []),
    ...(node.editableProperties ?? [])
      .map(property => property.target)
      .filter((value): value is string => Boolean(value)),
    ...selectorsFromUnknown(node.subparts),
    ...selectorsFromUnknown(node.slots),
  ]);
  if (!declaredSelectors.has(selectedSelector)) {
    throw new Error(
      `선택한 overlay selector가 target node에 선언되어 있지 않습니다: ${selectedSelector}`,
    );
  }
}

function selectorsFromUnknown(values: unknown[] | undefined) {
  return (values ?? []).flatMap(value => {
    if (!value || typeof value !== 'object') return [];
    const selector = (value as { selector?: unknown }).selector;
    return typeof selector === 'string' && selector.trim() ? [selector.trim()] : [];
  });
}

function visibleControlGroups(nodes: EditableNode[]): VisibleControlGroup[] {
  return nodes.map(node => {
    const properties = (node.editableProperties ?? []).map(property => ({
      id: property.id,
      label: property.label ?? property.id,
      category: property.category ?? propertyCategory(property.id),
      controlType: controlType(property),
      valueType: property.valueType,
      description: property.description,
      diagnosticsHidden: true,
    }));

    return {
      nodeId: node.id,
      label: node.label ?? node.componentName ?? node.id,
      controlCount: properties.length,
      categories: [...new Set(properties.map(property => property.category))],
      controls: properties,
    };
  });
}

function summarizeQueue(
  queue: QueueSnapshot,
  packets: SourceApplyWorkPackets | null,
): QueueSummary {
  const requests = queue.snapshot?.requests ?? [];
  const tasks = queue.snapshot?.tasks ?? [];
  const batches = queue.snapshot?.batches ?? [];
  const sourcePackets = packets?.packets ?? [];

  return {
    requestCount: requests.length,
    taskCount: tasks.length,
    batchCount: batches.length,
    sourcePacketCount: sourcePackets.length,
    approvalStatus: packets?.approvalStatus,
    requests: requests.map(request => ({
      id: request.id,
      status: request.status,
      text: request.requestText,
      targetNodeIds: request.targetNodeIds ?? [],
      targetPropertyIds: request.targetPropertyIds ?? [],
      targetOverlayIds: request.targetOverlayIds ?? [],
      notes: request.notes,
    })),
    tasks: tasks.map(task => ({
      id: task.id,
      requestId: task.requestId,
      status: task.status,
      targetNodeId: task.targetNodeId,
      targetPropertyIds: task.targetPropertyIds ?? [],
      targetOverlayIds: task.targetOverlayIds ?? [],
      targetOverlaySelectors: task.targetOverlaySelectors ?? [],
      writeScope: task.writeScope ?? [],
      parallelSafety: task.parallelSafety,
    })),
    batches: batches.map(batch => ({
      id: batch.id,
      status: batch.status,
      mode: batch.mode,
      batchKind: batch.batchKind,
      taskIds: batch.taskIds ?? [],
      reason: batch.reason,
      conflictReasons: batch.conflictReasons ?? [],
      validationRequired: batch.validationRequired,
    })),
    sourcePackets: sourcePackets.map(packet => ({
      id: packet.id,
      taskId: packet.taskId,
      status: packet.status,
      targetNodeId: packet.targetNodeId,
      targetPropertyIds: packet.targetPropertyIds ?? [],
      sourceOperationCount: packet.sourceOperations?.length ?? 0,
    })),
    assertions: queue.assertions ?? {},
  };
}

function createBatchPlan(queue: QueueSummary, input: PlanBatchInput = {}): BatchPlanSummary {
  const requestedIds = input.requestIds ?? queue.requests.map(request => request.id);
  const requestedIdSet = new Set(requestedIds);
  const requestedRequests = queue.requests.filter(request => requestedIdSet.has(request.id));
  const liveSyncEvidenceCount = requestedRequests.filter(request =>
    request.notes?.toLowerCase().includes('live-sync'),
  ).length;
  const tasks = queue.tasks.filter(task => task.requestId && requestedIdSet.has(task.requestId));
  const taskIds = new Set(tasks.map(task => task.id));
  const batches = queue.batches
    .map(batch => ({
      ...batch,
      taskIds: batch.taskIds.filter(taskId => taskIds.has(taskId)),
    }))
    .filter(batch => batch.taskIds.length > 0);
  const scopeMap = new Map<
    string,
    {
      requestIds: Set<string>;
      taskIds: Set<string>;
    }
  >();

  for (const task of tasks) {
    for (const scope of task.writeScope) {
      const entry = scopeMap.get(scope) ?? {
        requestIds: new Set<string>(),
        taskIds: new Set<string>(),
      };
      entry.taskIds.add(task.id);
      if (task.requestId) entry.requestIds.add(task.requestId);
      scopeMap.set(scope, entry);
    }
  }

  const conflictMatrix: BatchConflict[] = [...scopeMap.entries()]
    .map(([writeScope, entry]) => ({
      writeScope,
      taskIds: [...entry.taskIds],
      requestIds: [...entry.requestIds],
      conflict: entry.taskIds.size > 1,
    }))
    .sort(
      (left, right) =>
        Number(right.conflict) - Number(left.conflict) ||
        right.taskIds.length - left.taskIds.length ||
        left.writeScope.localeCompare(right.writeScope),
    );

  return {
    requestIds: requestedIds,
    taskCount: tasks.length,
    serialTaskCount: tasks.filter(task => task.parallelSafety === 'serial-required').length,
    parallelTaskCount: tasks.filter(task => task.parallelSafety === 'parallel-safe').length,
    blockedTaskCount: tasks.filter(task => task.parallelSafety === 'blocked').length,
    batchCount: batches.length,
    batches,
    conflictMatrix,
    validationRequired: batches.some(batch => batch.validationRequired),
    sourceApplyAllowed: false,
    notes: [
      'Batch planning is read-only and does not apply source changes.',
      'Tasks sharing write scopes are serialized by the coordinator.',
      'Source apply remains controlled by approval artifacts and explicit apply tooling.',
      liveSyncEvidenceCount > 0
        ? `${liveSyncEvidenceCount} request(s) include live-sync comment evidence for coordinator review.`
        : 'No live-sync comment evidence was attached to the selected queue requests.',
    ],
  };
}

async function workspaceRoot(context: DesignEditorAdapterContext): Promise<string> {
  return resolveDesignEditorWorkspaceRoot(context.ctx, context.workspaceRoot);
}

export const agentRuntimeObserverDesignEditorAdapter: DesignEditorAppAdapter = {
  appId: AGENT_RUNTIME_OBSERVER_APP_ID,
  label: 'Agent Runtime Observer',
  defaultRunId: DEFAULT_DESIGN_EDITOR_RUN_ID,
  artifactRoot: DESIGN_EDITOR_ARTIFACT_ROOT,
  capabilities: [
    'editable-model',
    'visible-control-model',
    'design-conversation-read',
    'design-conversation-write',
    'queue-read',
    'queue-write',
    'ai-design-variant-write',
    'ai-design-concept-read',
    'ai-design-concept-write',
    'ai-design-image-generation-cancel',
    'component-recipe-read',
    'component-recipe-write',
    'component-recipe-registry-write',
    'batch-plan-read',
    'preview-patch-write',
    'preview-review-write',
    'source-plan-read',
    'validation-read',
    'next-actions-read',
    'source-apply-artifact-read',
    'source-candidate-write',
    'source-candidate-plan-write',
    'source-candidate-work-packet-write',
    'source-candidate-merge-proposal-write',
    'source-candidate-merge-apply-report-write',
  ],

  resolveWorkspaceRoot: workspaceRoot,

  async getAppSummary(context) {
    const root = await workspaceRoot(context);
    const model = await this.getEditableModel(context);
    return {
      appId: this.appId,
      label: this.label,
      runId: runId(context),
      artifactRoot: this.artifactRoot,
      workspaceRoot: root,
      nodeCount: model.nodes?.length ?? 0,
      capabilities: this.capabilities,
    };
  },

  async getDesignConversations(context) {
    const root = await workspaceRoot(context);
    const artifact = await readDesignConversationArtifact({
      workspaceRoot: root,
      runId: runId(context),
      appId: AGENT_RUNTIME_OBSERVER_APP_ID,
    });
    return summarizeDesignConversations(artifact);
  },

  async commitDesignConversationTurn(context, input) {
    const root = await workspaceRoot(context);
    return appendDesignConversationTurn(
      {
        workspaceRoot: root,
        runId: runId(context),
        appId: AGENT_RUNTIME_OBSERVER_APP_ID,
      },
      input,
    );
  },

  async beginDesignConversationTurn(context, input) {
    const root = await workspaceRoot(context);
    return beginDesignConversationTurn(
      {
        workspaceRoot: root,
        runId: runId(context),
        appId: AGENT_RUNTIME_OBSERVER_APP_ID,
      },
      input,
    );
  },

  async finalizeDesignConversationTurn(context, input) {
    const root = await workspaceRoot(context);
    return finalizeDesignConversationTurn(
      {
        workspaceRoot: root,
        runId: runId(context),
        appId: AGENT_RUNTIME_OBSERVER_APP_ID,
      },
      input,
    );
  },

  async recoverDesignConversationTurn(context, input) {
    const root = await workspaceRoot(context);
    return recoverInterruptedDesignConversationTurn(
      {
        workspaceRoot: root,
        runId: runId(context),
        appId: AGENT_RUNTIME_OBSERVER_APP_ID,
      },
      input,
    );
  },

  async linkDesignConversationVariantSet(context, input) {
    const root = await workspaceRoot(context);
    const conceptArtifact = await readDesignConceptSetArtifact({
      workspaceRoot: root,
      runId: runId(context),
      appId: AGENT_RUNTIME_OBSERVER_APP_ID,
    });
    const conceptSet = conceptArtifact.sets.find(candidate => candidate.id === input.conceptSetId);
    if (
      !conceptSet ||
      conceptArtifact.revision !== input.conceptSetArtifactRevision ||
      conceptSet.planFingerprint !== input.planFingerprint ||
      conceptSet.requestId !== input.requestId
    ) {
      throw new Error(
        `conversation variant-set reference is stale or mismatched: ${input.conceptSetId}`,
      );
    }
    return linkDesignConversationVariantSet(
      {
        workspaceRoot: root,
        runId: runId(context),
        appId: AGENT_RUNTIME_OBSERVER_APP_ID,
      },
      input,
    );
  },

  async getEditableModel(context) {
    const root = await workspaceRoot(context);
    return readDesignEditorArtifact<EditableDesignModel>(
      root,
      runId(context),
      'editable-design-model.json',
    );
  },

  async getVisibleControlGroups(context) {
    const model = await this.getEditableModel(context);
    return visibleControlGroups(model.nodes ?? []);
  },

  async getQueueSummary(context) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const queue = await readDesignEditorArtifact<QueueSnapshot>(
      root,
      activeRunId,
      'live-queue-snapshot.json',
    );
    let packets: SourceApplyWorkPackets | null = null;
    try {
      packets = await readDesignEditorArtifact<SourceApplyWorkPackets>(
        root,
        activeRunId,
        'source-apply-work-packets.json',
      );
    } catch {
      packets = null;
    }
    return summarizeQueue(queue, packets);
  },

  async getDesignConceptSets(context) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    await reconcileInterruptedImageOperations(root, activeRunId);
    const [artifact, operationArtifact] = await Promise.all([
      readDesignConceptSetArtifact({
        workspaceRoot: root,
        runId: activeRunId,
        appId: AGENT_RUNTIME_OBSERVER_APP_ID,
      }),
      readDesignImageOperationArtifact({
        workspaceRoot: root,
        runId: activeRunId,
        appId: AGENT_RUNTIME_OBSERVER_APP_ID,
      }),
    ]);
    const operations = new Map(
      operationArtifact.operations.map(operation => [operation.id, operation] as const),
    );
    const sets = artifact.sets.map(conceptSet =>
      projectCurrentImageOperation(
        conceptSet,
        conceptSet.imageOperationRef
          ? operations.get(conceptSet.imageOperationRef.operationId)
          : undefined,
      ),
    );
    return {
      revision: artifact.revision,
      setCount: sets.length,
      sets,
      notes: artifact.notes,
      providerDiagnostics: await imageProviderDiagnostics(root, activeRunId),
    };
  },

  async getDesignDirectionReferences(context) {
    const root = await workspaceRoot(context);
    const artifact = await readDesignDirectionReferenceArtifact({
      workspaceRoot: root,
      runId: runId(context),
      appId: AGENT_RUNTIME_OBSERVER_APP_ID,
    });
    return {
      revision: artifact.revision,
      referenceCount: artifact.references.length,
      references: artifact.references,
      sourceApplyAllowed: false,
      notes: artifact.notes,
    };
  },

  async getAiDesignVariants(context) {
    const root = await workspaceRoot(context);
    return summarizeAiVariants(await readAiVariantArtifact(root, runId(context)));
  },

  async getComponentRecipeVariants(context) {
    const root = await workspaceRoot(context);
    return componentRecipeVariantSummary(root, runId(context));
  },

  async publishComponentRecipeRegistryManifest(context, input) {
    const root = await workspaceRoot(context);
    const model = await this.getEditableModel(context);
    assertPublishedComponentRecipeRegistry(input.manifest, model);
    return publishComponentRecipeRegistryManifest({
      workspaceRoot: root,
      runId: runId(context),
      appId: AGENT_RUNTIME_OBSERVER_APP_ID,
      manifest: input.manifest,
      expectedRevision: input.expectedRevision,
      idempotencyKey: input.idempotencyKey,
      notes: input.notes,
    });
  },

  async enqueueRequest(context, input) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const [model, queue] = await Promise.all([
      this.getEditableModel(context),
      readDesignEditorArtifact<QueueSnapshot>(root, activeRunId, 'live-queue-snapshot.json'),
    ]);
    const nodes = model.nodes ?? [];
    assertQueueTargets(input, nodes);

    const existingRequests = queue.snapshot?.requests ?? [];
    const request = createQueuedRequest(
      input,
      createRequestId(input, new Set(existingRequests.map(item => item.id))),
    );
    const requests = [...existingRequests, request];
    const tasks = createTasksForRequests(requests, nodes);
    const batches = createBatchesForTasks(tasks);
    const nextQueue: QueueSnapshot = {
      ...queue,
      generatedAt: new Date().toISOString(),
      snapshot: {
        requests,
        tasks,
        batches,
      },
      assertions: {
        ...(queue.assertions ?? {}),
        mcpQueueWrite: true,
        sourceApplyRemainsApprovalGated: true,
      },
    };

    await writeDesignEditorArtifact(root, activeRunId, 'live-queue-snapshot.json', nextQueue);
    let packets: SourceApplyWorkPackets | null = null;
    try {
      packets = await readDesignEditorArtifact<SourceApplyWorkPackets>(
        root,
        activeRunId,
        'source-apply-work-packets.json',
      );
    } catch {
      packets = null;
    }
    return summarizeQueue(nextQueue, packets);
  },

  async enqueueAiDesignRequest(context, input) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const [model, artifact, conversationArtifact, conceptArtifact] = await Promise.all([
      this.getEditableModel(context),
      readAiVariantArtifact(root, activeRunId),
      readDesignConversationArtifact({
        workspaceRoot: root,
        runId: activeRunId,
        appId: AGENT_RUNTIME_OBSERVER_APP_ID,
      }),
      readDesignConceptSetArtifact({
        workspaceRoot: root,
        runId: activeRunId,
        appId: AGENT_RUNTIME_OBSERVER_APP_ID,
      }),
    ]);
    assertQueueTargets(input, model.nodes ?? []);
    assertAiQueueTarget(input, model.nodes ?? []);
    const conversationRef = completedConversationRef(
      conversationArtifact,
      input.threadId,
      input.turnId,
    );
    if (input.ideationBrief?.followUp) {
      assertDesignConceptFollowUpContext(conceptArtifact, input.ideationBrief.followUp);
    }
    const request = createQueuedRequest(
      input,
      createRequestId(input, new Set(artifact.requests.map(item => item.id))),
      conversationRef,
    );
    const replay = input.idempotencyKey
      ? artifact.requests.find(candidate => candidate.idempotencyKey === input.idempotencyKey)
      : undefined;
    if (replay) {
      if (replay.requestFingerprint !== request.requestFingerprint) {
        throw new Error(`AI design enqueue idempotency conflict: ${input.idempotencyKey}`);
      }
      return summarizeAiVariants(artifact);
    }
    const nextArtifact: AiDesignVariantArtifact = {
      ...artifact,
      generatedAt: new Date().toISOString(),
      requests: [
        ...artifact.requests,
        {
          ...request,
          source: 'tools-design-editor',
          notes: input.selectedTargetLabel
            ? `${request.notes} Selected target: ${input.selectedTargetLabel}.`
            : request.notes,
        },
      ],
    };
    await writeDesignEditorArtifact(root, activeRunId, AI_VARIANTS_ARTIFACT, nextArtifact);
    return summarizeAiVariants(nextArtifact);
  },

  async planDesignDirections(context, input) {
    const root = await workspaceRoot(context);
    return runStructuredDesignDirectionPlanning({
      port: chatGatewayDesignDirectionPlanningPort(context, root),
      brief: input.brief,
      targetCount: input.targetCount,
      signal: new AbortController().signal,
    });
  },

  async generateDesignVariants(context, input) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const [artifact, model, currentConceptArtifact] = await Promise.all([
      readAiVariantArtifact(root, activeRunId),
      this.getEditableModel(context),
      readDesignConceptSetArtifact({
        workspaceRoot: root,
        runId: activeRunId,
        appId: AGENT_RUNTIME_OBSERVER_APP_ID,
      }),
    ]);
    const request = artifact.requests.find(candidate => candidate.id === input.requestId);
    if (!request) {
      throw new Error(`variant를 생성할 design request를 찾을 수 없습니다: ${input.requestId}`);
    }
    assertConversationCausalReference(request.conversationRef, input.threadId, input.turnId);
    const { ideationBrief, generationPlan } = resolveFrozenDesignGenerationInput(request, input);
    if (ideationBrief?.followUp) {
      assertDesignConceptFollowUpContext(currentConceptArtifact, ideationBrief.followUp, {
        requireCurrentArtifactRevision: false,
      });
    }
    const existingIds = new Set(artifact.variants.map(variant => variant.id));
    const existingForRequest = artifact.variants.filter(
      variant => variant.requestId === input.requestId,
    );
    const generated: ProviderVariantBuildResult = existingForRequest.length
      ? {
          variants: existingForRequest,
          note: 'Existing provider variants were reused for this design request.',
          generationState: 'completed',
        }
      : await buildProviderDesignVariants({
          context,
          request,
          model,
          existingIds,
          brief: ideationBrief,
          generationPlan,
          providerProposal: input.providerProposal,
        });
    const targetNodeId = request.targetNodeIds?.[0] ?? AGENT_RUNTIME_OBSERVER_APP_ID;
    const targetSelector =
      request.targetOverlaySelectors?.[0] ??
      nodeSelector(selectedNode(model, request), targetNodeId);
    const timestamp = new Date().toISOString();
    const targetSnapshot = {
      nodeId: targetNodeId,
      selector: targetSelector,
      label: selectedNode(model, request)?.label,
      propertyIds: request.targetPropertyIds ?? [],
    };
    const conceptIdempotencyKey = input.idempotencyKey ?? `legacy-generate:${request.id}`;
    let imageConcepts: DesignConceptSet['imageConcepts'] = [];
    let imageOperationRef: DesignConceptSet['imageOperationRef'];
    let imageState: DesignConceptGenerationState = 'unavailable';
    let imageReason = 'image-generation-plan-missing';
    if (ideationBrief && generationPlan) {
      const operationId =
        input.imageOperationId ??
        `image-operation-${createHash('sha256')
          .update(`${request.id}:${conceptIdempotencyKey}`)
          .digest('hex')
          .slice(0, 24)}`;
      if (!/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$/u.test(operationId)) {
        throw new Error(`invalid image operation id: ${operationId}`);
      }
      const imageRequest = designConceptImageGenerationRequest({
        operationId,
        requestId: request.id,
        brief: ideationBrief,
        targetSnapshot,
        plan: generationPlan,
      });
      await attachSelectedImageConditioningReference({
        request: imageRequest,
        brief: ideationBrief,
        artifact: currentConceptArtifact,
        workspaceRoot: root,
        activeRunId,
      });
      const stagingRoot = resolveDesignEditorRunArtifact(
        root,
        activeRunId,
        'image-concepts/.staging',
      );
      const imagePort = configuredOpenAIImageGenerationPort({
        stagingRoot,
        artifactRoot: resolveDesignEditorRunArtifact(root, activeRunId, '.'),
      });
      const imageQualityCritic = configuredOpenAIImageQualityCriticPort({
        artifactRoot: resolveDesignEditorRunArtifact(root, activeRunId, '.'),
      });
      const materializer = new FileSystemImageAssetMaterializationAdapter({
        stagingRoot,
        artifactRoot: resolveDesignEditorRunArtifact(root, activeRunId, 'image-concepts'),
        artifactRefPrefix: 'image-concepts',
      });
      const controller = new AbortController();
      const operationRuntimeKey = imageOperationRuntimeKey(root, activeRunId, operationId);
      await reconcileInterruptedImageOperations(root, activeRunId);
      if (activeImageOperationControllers.has(operationRuntimeKey)) {
        throw new Error(`image generation operation is already active: ${operationId}`);
      }
      activeImageOperationControllers.set(operationRuntimeKey, controller);
      const stopDurableCancellationWatch = watchDurableImageCancellation({
        workspaceRoot: root,
        runId: activeRunId,
        operationId,
        controller,
      });
      const timeout = setTimeout(
        () => controller.abort('image-generation-timeout'),
        IMAGE_GENERATION_TIMEOUT_MS,
      );
      try {
        const imageResult = await generateAndMaterializeDesignImages({
          workspaceRoot: root,
          runId: activeRunId,
          appId: AGENT_RUNTIME_OBSERVER_APP_ID,
          idempotencyKey: `image:${conceptIdempotencyKey}`,
          request: imageRequest,
          port: imagePort,
          materializer,
          qualityCritic: imageQualityCritic,
          governance: configuredImageGenerationGovernance(root, activeRunId),
          signal: controller.signal,
          maxImageBytes: MAX_IMAGE_CONCEPT_BYTES,
          retryOfOperationId: input.retryImageOperationId,
        });
        if (imageResult.dispatch === 'blocked-active') {
          throw new Error(
            `image generation operation is already active: ${imageResult.operationResult.operation.id}`,
          );
        }
        imageConcepts =
          imageResult.dispatch === 'replayed'
            ? imageResult.operationResult.operation.imageConcepts
            : imageResult.imageConcepts;
        imageState = imageOperationConceptState(imageResult.operationResult.operation.state);
        imageReason = imageResult.operationResult.operation.reason ?? '';
        imageOperationRef = {
          operationId: imageResult.operationResult.operation.id,
          operationRevision: imageResult.operationResult.operation.revision,
          state: imageResult.operationResult.operation.state,
          retryOfOperationId: imageResult.operationResult.operation.retryOfOperationId,
          cancellation: imageResult.operationResult.operation.cancellation
            ? {
                reason: imageResult.operationResult.operation.cancellation.reason,
                requestedAt: imageResult.operationResult.operation.cancellation.requestedAt,
                origin: imageResult.operationResult.operation.cancellation.origin,
                runtimeAbortObserved:
                  imageResult.operationResult.operation.cancellation.runtimeAbortObserved,
                providerCompletion:
                  imageResult.operationResult.operation.cancellation.providerCompletion,
                settlement: imageResult.operationResult.operation.cancellation.settlement,
              }
            : undefined,
          generationMetrics: imageResult.operationResult.operation.generationMetrics,
          governance: imageResult.operationResult.operation.governance
            ? {
                status: imageResult.operationResult.operation.governance.status,
                currency: imageResult.operationResult.operation.governance.currency,
                authorizedMinorUnits:
                  imageResult.operationResult.operation.governance.authorizedMinorUnits +
                  (imageResult.operationResult.operation.governance.critic?.authorizedMinorUnits ??
                    0),
                consumedGeneratorUnits:
                  imageResult.operationResult.operation.governance.consumedUnits,
                consumedCriticUnits:
                  imageResult.operationResult.operation.governance.critic?.consumedUnits ?? 0,
                settledMinorUnits:
                  imageResult.operationResult.operation.governance.settledMinorUnits,
              }
            : undefined,
        };
      } finally {
        stopDurableCancellationWatch();
        clearTimeout(timeout);
        if (activeImageOperationControllers.get(operationRuntimeKey) === controller) {
          activeImageOperationControllers.delete(operationRuntimeKey);
        }
      }
    }
    const generation = composeDesignConceptGenerationState({
      executable: {
        state: generated.generationState,
        reason: generated.generationReason,
        resultCount: generated.variants.length,
      },
      image: {
        state: imageState,
        reason: imageReason || undefined,
        resultCount: imageConcepts.length,
      },
    });
    const conceptSetInput: Omit<
      DesignConceptSet,
      'idempotencyKey' | 'planFingerprint' | 'createdAt' | 'updatedAt'
    > = {
      id: `concept-set-${slug(request.id)}-${createHash('sha256')
        .update(conceptIdempotencyKey)
        .digest('hex')
        .slice(0, 12)}`,
      requestId: request.id,
      followUp: ideationBrief?.followUp,
      conversationRef: request.conversationRef,
      targetSnapshot,
      brief: ideationBrief ?? null,
      directions: generationPlan?.directions ?? [],
      countPlan: generationPlan
        ? {
            targetCount: generationPlan.targetCount,
            batchSize: generationPlan.batchSize,
            minimum: 4,
            maximum: 12,
            maxRegenerationRounds: 1,
            reason: generationPlan.countReason ?? 'default-balanced',
          }
        : null,
      generationPlan,
      generationState: generation.generationState,
      generationReason: generation.generationReason,
      generationChannels: generation.generationChannels,
      imageOperationRef,
      executableVariantIds: generated.variants.map(variant => variant.id),
      imageConcepts,
    };
    const commandResult = await commitDesignConceptSet({
      workspaceRoot: root,
      runId: activeRunId,
      appId: AGENT_RUNTIME_OBSERVER_APP_ID,
      expectedRevision: input.expectedRevision,
      idempotencyKey: conceptIdempotencyKey,
      conceptSet: conceptSetInput,
      now: () => new Date(timestamp),
    });
    const nextVariants = existingForRequest.length
      ? artifact.variants
      : [...artifact.variants, ...generated.variants];
    const nextArtifact: AiDesignVariantArtifact = {
      ...artifact,
      generatedAt: new Date().toISOString(),
      variants: nextVariants,
      notes: [
        ...artifact.notes,
        input.notes ?? 'Generated immediately from the selected design prompt.',
        generated.note,
      ],
    };
    await writeDesignEditorArtifact(root, activeRunId, AI_VARIANTS_ARTIFACT, nextArtifact);
    const conceptArtifact = await readDesignConceptSetArtifact({
      workspaceRoot: root,
      runId: activeRunId,
      appId: AGENT_RUNTIME_OBSERVER_APP_ID,
    });
    return {
      ...summarizeAiVariants(nextArtifact),
      conceptSets: {
        revision: conceptArtifact.revision,
        setCount: conceptArtifact.sets.length,
        sets: conceptArtifact.sets,
        notes: conceptArtifact.notes,
      },
      commandResult,
    };
  },

  async cancelDesignImageGeneration(context, input) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const key = imageOperationRuntimeKey(root, activeRunId, input.operationId);
    const reason = input.reason?.trim() || 'cancelled-by-design-editor-user';
    const cancellation = await requestDesignImageOperationCancellation({
      workspaceRoot: root,
      runId: activeRunId,
      appId: AGENT_RUNTIME_OBSERVER_APP_ID,
      operationId: input.operationId,
      reason,
    });
    if (cancellation.status === 'already-terminal') {
      return {
        operationId: input.operationId,
        status: 'already-terminal',
        state: cancellation.operation?.state,
        reason: cancellation.operation?.reason,
      };
    }
    const controller = activeImageOperationControllers.get(key);
    if (controller) {
      if (!controller.signal.aborted) controller.abort(reason);
      return {
        operationId: input.operationId,
        status: 'requested',
        state: cancellation.operation?.state ?? 'generating',
        reason,
      };
    }
    return {
      operationId: input.operationId,
      status: 'requested',
      state: cancellation.operation?.state,
      reason,
    };
  },

  async previewDesignVariant(context, input) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const nextArtifact = updateVariantStatus(
      await readAiVariantArtifact(root, activeRunId),
      input,
      'previewed',
    );
    await writeDesignEditorArtifact(root, activeRunId, AI_VARIANTS_ARTIFACT, nextArtifact);
    return summarizeAiVariants(nextArtifact);
  },

  async acceptDesignVariant(context, input) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const nextArtifact = updateVariantStatus(
      await readAiVariantArtifact(root, activeRunId),
      input,
      'accepted',
    );
    await writeDesignEditorArtifact(root, activeRunId, AI_VARIANTS_ARTIFACT, nextArtifact);
    return summarizeAiVariants(nextArtifact);
  },

  async discardDesignVariant(context, input) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const nextArtifact = updateVariantStatus(
      await readAiVariantArtifact(root, activeRunId),
      input,
      'discarded',
    );
    await writeDesignEditorArtifact(root, activeRunId, AI_VARIANTS_ARTIFACT, nextArtifact);
    return summarizeAiVariants(nextArtifact);
  },

  async generateComponentRecipeVariants(context, input) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const [conceptArtifact, aiArtifact, registryAtPlan] = await Promise.all([
      readDesignConceptSetArtifact({
        workspaceRoot: root,
        runId: activeRunId,
        appId: AGENT_RUNTIME_OBSERVER_APP_ID,
      }),
      readAiVariantArtifact(root, activeRunId),
      readComponentRecipeRegistry(root, activeRunId),
    ]);
    const conceptSet = latestConceptSetForRequest(conceptArtifact.sets, input.requestId);
    const request = aiArtifact.requests.find(candidate => candidate.id === input.requestId);
    if (!request) {
      throw new Error(`component recipe request not found: ${input.requestId}`);
    }
    return generateComponentRecipeCommand({
      context,
      root,
      activeRunId,
      request,
      conceptSet,
      registryAtPlan,
      input,
      provenance: { kind: 'direct' },
    });
  },

  async convertImageReferenceToRecipe(context, input) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const [conceptArtifact, aiArtifact, registryAtPlan] = await Promise.all([
      readDesignConceptSetArtifact({
        workspaceRoot: root,
        runId: activeRunId,
        appId: AGENT_RUNTIME_OBSERVER_APP_ID,
      }),
      readAiVariantArtifact(root, activeRunId),
      readComponentRecipeRegistry(root, activeRunId),
    ]);
    if (conceptArtifact.revision !== input.conceptSetRevision) {
      throw new Error(
        `image reference concept revision conflict: expected ${input.conceptSetRevision}, current ${conceptArtifact.revision}`,
      );
    }
    const conceptSet = conceptArtifact.sets.find(set => set.id === input.conceptSetId);
    if (!conceptSet) {
      throw new Error(`image reference concept set not found: ${input.conceptSetId}`);
    }
    const imageConcept = conceptSet.imageConcepts.find(
      concept => concept.id === input.imageConceptId,
    );
    if (!imageConcept || imageConcept.contentHash !== input.imageContentHash) {
      throw new Error('image reference id or content hash is stale');
    }
    if (!isComponentRecipeSha256(imageConcept.contentHash)) {
      throw new Error('image reference content hash must be a canonical sha256 value');
    }
    if (imageConcept.origin.kind === 'test-fixture') {
      throw new Error('test fixture images cannot be converted to component recipes');
    }
    const request = aiArtifact.requests.find(candidate => candidate.id === conceptSet.requestId);
    if (!request) {
      throw new Error(`component recipe request not found: ${conceptSet.requestId}`);
    }
    return generateComponentRecipeCommand({
      context,
      root,
      activeRunId,
      request,
      conceptSet,
      registryAtPlan,
      input,
      provenance: {
        kind: 'image-reference-conversion',
        conceptSetId: conceptSet.id,
        conceptSetRevision: conceptArtifact.revision,
        imageConceptId: imageConcept.id,
        imageContentHash: imageConcept.contentHash,
      },
      imageReference: {
        conceptSetId: conceptSet.id,
        conceptSetRevision: conceptArtifact.revision,
        imageConceptId: imageConcept.id,
        imageContentHash: imageConcept.contentHash,
        altDescription: imageConcept.altDescription,
        rationale: imageConcept.rationale,
      },
    });
  },

  async discardComponentRecipeVariant(context, input) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    return discardComponentRecipeVariant({
      workspaceRoot: root,
      runId: activeRunId,
      appId: AGENT_RUNTIME_OBSERVER_APP_ID,
      expectedRevision: input.expectedRevision,
      idempotencyKey: input.idempotencyKey,
      variantId: input.variantId,
      fingerprintInput: {
        variantId: input.variantId,
        notes: input.notes,
      },
      notes: input.notes,
    });
  },

  async selectComponentRecipeVariant(context, input) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    return selectComponentRecipeVariant({
      workspaceRoot: root,
      runId: activeRunId,
      appId: AGENT_RUNTIME_OBSERVER_APP_ID,
      expectedRevision: input.expectedRevision,
      idempotencyKey: input.idempotencyKey,
      variantId: input.variantId,
      fingerprintInput: {
        variantId: input.variantId,
        intent: 'select-preview-direction',
        sourceApplyAllowed: false,
        notes: input.notes,
      },
      notes: input.notes,
    });
  },

  async mapComponentRecipeSource(context, input) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const [artifact, registry] = await Promise.all([
      readComponentRecipeVariantArtifact({
        workspaceRoot: root,
        runId: activeRunId,
        appId: AGENT_RUNTIME_OBSERVER_APP_ID,
      }),
      readComponentRecipeRegistry(root, activeRunId),
    ]);
    const variant = artifact.variants.find(candidate => candidate.id === input.variantId);
    if (!variant) {
      throw new Error(`component recipe source mapping variant not found: ${input.variantId}`);
    }
    return mapRuntimeCorrelationRecipeSource({ variant, registry });
  },

  async selectDesignDirectionReference(context, input) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const conceptArtifact = await readDesignConceptSetArtifact({
      workspaceRoot: root,
      runId: activeRunId,
      appId: AGENT_RUNTIME_OBSERVER_APP_ID,
    });
    if (input.conceptSetArtifactRevision !== conceptArtifact.revision) {
      throw new Error(
        `design concept revision conflict: expected ${input.conceptSetArtifactRevision}, current ${conceptArtifact.revision}`,
      );
    }
    const conceptSet = conceptArtifact.sets.find(candidate => candidate.id === input.conceptSetId);
    const imageConcept = conceptSet?.imageConcepts.find(
      candidate => candidate.id === input.imageConceptId,
    );
    if (!conceptSet || !imageConcept) {
      throw new Error(
        `provider image concept not found: ${input.conceptSetId}/${input.imageConceptId}`,
      );
    }
    if (imageConcept.origin.kind !== 'provider') {
      throw new Error('test fixture image concepts cannot become durable direction references');
    }
    if (imageConcept.contentHash !== input.imageContentHash) {
      throw new Error(`image concept content hash mismatch: ${input.imageConceptId}`);
    }
    const reference: DesignDirectionReference = {
      schemaVersion: DESIGN_DIRECTION_REFERENCE_SCHEMA_VERSION,
      id: `direction-reference-${fingerprintComponentRecipeCommand({
        conceptSetId: conceptSet.id,
        imageConceptId: imageConcept.id,
        imageContentHash: imageConcept.contentHash,
      }).slice(0, 24)}`,
      conceptSetId: conceptSet.id,
      conceptSetPlanFingerprint: conceptSet.planFingerprint,
      conceptSetArtifactRevision: conceptArtifact.revision,
      requestId: conceptSet.requestId,
      directionId: imageConcept.directionId,
      imageConceptId: imageConcept.id,
      imageContentHash: imageConcept.contentHash,
      imageArtifactRef: imageConcept.artifactRef,
      imageOrigin: imageConcept.origin,
      targetSnapshot: conceptSet.targetSnapshot,
      status: 'selected',
      executable: false,
      sourceApplyAllowed: false,
      approvalRequired: true,
      createdAt: new Date().toISOString(),
    };
    return selectDesignDirectionReference({
      workspaceRoot: root,
      runId: activeRunId,
      appId: AGENT_RUNTIME_OBSERVER_APP_ID,
      expectedRevision: input.expectedRevision,
      idempotencyKey: input.idempotencyKey,
      reference,
      fingerprintInput: {
        conceptSetId: input.conceptSetId,
        conceptSetArtifactRevision: input.conceptSetArtifactRevision,
        imageConceptId: input.imageConceptId,
        imageContentHash: input.imageContentHash,
        sourceApplyAllowed: false,
      },
      notes: input.notes,
    });
  },

  async planBatch(context, input = {}) {
    const queue = await this.getQueueSummary(context);
    const requestedIds = input.requestIds ?? queue.requests.map(request => request.id);
    const knownRequestIds = new Set(queue.requests.map(request => request.id));
    const missingRequestIds = requestedIds.filter(requestId => !knownRequestIds.has(requestId));
    if (missingRequestIds.length > 0) {
      throw new Error(
        `batch planning 대상 request를 찾을 수 없습니다: ${missingRequestIds.join(', ')}`,
      );
    }
    return createBatchPlan(queue, {
      requestIds: requestedIds,
    });
  },

  async getPreviewSummary(context) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const [patches, review] = await Promise.all([
      readDesignEditorArtifact<PreviewPatch[]>(root, activeRunId, 'preview-patches.json'),
      readDesignEditorArtifact<PreviewReviewReport>(
        root,
        activeRunId,
        'preview-review-report.json',
      ),
    ]);
    return summarizePreview(patches, review);
  },

  async createPreviewPatch(context, input) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    if (input.operations.length === 0) {
      throw new Error('preview patch operation은 최소 1개 이상이어야 합니다.');
    }

    const [patches, review, sourcePlan, editTasks, queue] = await Promise.all([
      readDesignEditorArtifact<PreviewPatch[]>(root, activeRunId, 'preview-patches.json'),
      readDesignEditorArtifact<PreviewReviewReport>(
        root,
        activeRunId,
        'preview-review-report.json',
      ),
      readDesignEditorArtifact<{ acceptedPreviewPatchIds?: string[] }>(
        root,
        activeRunId,
        'source-patch-plan.json',
      ),
      readDesignEditorArtifact<QueueTask[]>(root, activeRunId, 'edit-tasks.json'),
      readDesignEditorArtifact<QueueSnapshot>(root, activeRunId, 'live-queue-snapshot.json'),
    ]);
    const allTasks = [...editTasks, ...(queue.snapshot?.tasks ?? [])];
    const nodeId = taskNodeId(input.taskId, allTasks);
    const patch: PreviewPatch = {
      schemaVersion: 'preview-patch/v1',
      id: createPreviewPatchId(input, new Set(patches.map(item => item.id))),
      taskId: input.taskId,
      targetSelector: input.targetSelector,
      operations: input.operations,
      reversible: true,
      notes: input.notes ?? 'Created through MCP preview patch tooling. Runtime data remains live.',
    };
    const nextPatches = [...patches, patch];
    const nextReview = recalculatePreviewReview(
      {
        ...review,
        previewDecisions: [
          ...review.previewDecisions,
          createPreviewDecision({
            approvalStatus: review.sourceApprovalStatus,
            nodeId,
            patch,
          }),
        ],
      },
      nextPatches,
      sourcePlan.acceptedPreviewPatchIds ?? [],
    );

    await Promise.all([
      writeDesignEditorArtifact(root, activeRunId, 'preview-patches.json', nextPatches),
      writeDesignEditorArtifact(root, activeRunId, 'preview-review-report.json', nextReview),
    ]);

    return summarizePreview(nextPatches, nextReview);
  },

  async reviewPreview(context, input) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const [patches, review, sourcePlan] = await Promise.all([
      readDesignEditorArtifact<PreviewPatch[]>(root, activeRunId, 'preview-patches.json'),
      readDesignEditorArtifact<PreviewReviewReport>(
        root,
        activeRunId,
        'preview-review-report.json',
      ),
      readDesignEditorArtifact<{ acceptedPreviewPatchIds?: string[] }>(
        root,
        activeRunId,
        'source-patch-plan.json',
      ),
    ]);
    const patch = patches.find(candidate => candidate.id === input.previewPatchId);
    if (!patch) {
      throw new Error(`review할 preview patch를 찾을 수 없습니다: ${input.previewPatchId}`);
    }
    const sourcePlanIds = sourcePlan.acceptedPreviewPatchIds ?? [];
    const included = input.sourcePatchPlanIncluded ?? sourcePlanIds.includes(patch.id);
    if (included && !sourcePlanIds.includes(patch.id)) {
      throw new Error(
        'sourcePatchPlanIncluded=true는 source-patch-plan.json에 이미 포함된 preview patch에만 사용할 수 있습니다.',
      );
    }

    const existingDecision = review.previewDecisions.find(
      decision => decision.previewPatchId === patch.id,
    );
    if (!existingDecision) {
      throw new Error(`preview review decision을 찾을 수 없습니다: ${patch.id}`);
    }
    const nextDecision: PreviewReviewDecision = {
      ...existingDecision,
      reviewStatus: input.reviewStatus,
      sourcePatchPlanIncluded: input.reviewStatus === 'accepted' ? included : false,
      sourceApplyStatus: sourceApplyStatus(
        input.reviewStatus,
        input.reviewStatus === 'accepted' ? included : false,
        review.sourceApprovalStatus,
      ),
      notes: input.notes ?? existingDecision.notes,
    };
    const nextReview = recalculatePreviewReview(
      {
        ...review,
        previewDecisions: review.previewDecisions.map(decision =>
          decision.previewPatchId === patch.id ? nextDecision : decision,
        ),
      },
      patches,
      sourcePlanIds,
    );

    await writeDesignEditorArtifact(root, activeRunId, 'preview-review-report.json', nextReview);
    return summarizePreview(patches, nextReview);
  },

  async exportSourceCandidates(context, input: ExportSourceCandidatesInput) {
    input.candidates.forEach(assertSourceCandidateIntegrity);
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const exportArtifact: SourceCandidateExport = {
      schemaVersion: 'design-editor/source-candidates/v1',
      id: `source-candidates-${activeRunId}`,
      appId: AGENT_RUNTIME_OBSERVER_APP_ID,
      runId: activeRunId,
      generatedAt: new Date().toISOString(),
      sourceApplyAllowed: false,
      candidates: input.candidates,
      summary: summarizeSourceCandidates(input.candidates),
      notes: [
        input.notes ?? 'Exported from tools/design-editor live preview diagnostics.',
        'This artifact is a source planning candidate only and does not apply source changes.',
        'Destructive apply remains controlled by approval artifacts and explicit source-apply tooling.',
      ],
    };

    await writeDesignEditorArtifact(root, activeRunId, 'source-candidates.json', exportArtifact);
    return exportArtifact;
  },

  async exportSourceCandidatePlan(context, input: ExportSourceCandidatePlanInput) {
    input.candidates.forEach(assertSourceCandidateIntegrity);
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    let review: PreviewReviewReport | null = null;
    try {
      review = await readDesignEditorArtifact<PreviewReviewReport>(
        root,
        activeRunId,
        'preview-review-report.json',
      );
    } catch {
      review = null;
    }
    const acceptedPreviewPatchIds =
      input.acceptedPreviewPatchIds ??
      review?.previewDecisions
        .filter(decision => decision.reviewStatus === 'accepted')
        .map(decision => decision.previewPatchId) ??
      [];
    const operations: SourceCandidatePlanOperation[] = input.candidates.map(candidate => ({
      candidateId: candidate.id,
      nodeId: candidate.nodeId,
      targetSelector: candidate.targetSelector,
      operationKind: candidate.operationKind,
      property: candidate.property,
      value: candidate.value,
      targetFile: candidate.targetFile,
      sourceAdapter: candidate.sourceAdapter,
      tokenPath: candidate.tokenPath,
      editStrategy: candidate.editStrategy,
      layoutContextSummary: candidate.layoutContextSummary,
      editPatchIntent: candidate.editPatchIntent,
      componentRecipeApprovalPin: candidate.componentRecipeApprovalPin,
      componentRecipeSourceMapping: candidate.componentRecipeSourceMapping,
      guardrailLevel: candidate.guardrailLevel,
      guardrailChecks: candidate.guardrailChecks,
      sourceRisk: candidate.sourceRisk,
      status: candidate.status,
      planAction: candidatePlanAction(candidate),
      approvalRequired: candidate.status === 'approval-required',
      sourceApplyAllowed: false,
      reason: candidate.reason,
    }));
    const { summary, writeScopes } = summarizeSourceCandidatePlan(
      operations,
      acceptedPreviewPatchIds,
    );
    const exportArtifact: SourceCandidatePlanExport = {
      schemaVersion: 'design-editor/source-candidate-plan/v1',
      id: `source-candidate-plan-${activeRunId}`,
      appId: AGENT_RUNTIME_OBSERVER_APP_ID,
      runId: activeRunId,
      generatedAt: new Date().toISOString(),
      sourceApplyAllowed: false,
      acceptedPreviewPatchIds,
      writeScopes,
      operations,
      summary,
      notes: [
        input.notes ??
          'Serialized from live preview source candidates for approval-gated source planning.',
        'This source candidate plan is a draft artifact only and does not mutate source files.',
        'Operations with planAction=needs-source-mapping require coordinator/source-structure review before they can become source-patch-plan operations.',
        'Destructive source apply remains unavailable from ordinary design controls.',
      ],
    };

    await writeDesignEditorArtifact(
      root,
      activeRunId,
      'source-candidate-plan.json',
      exportArtifact,
    );
    return exportArtifact;
  },

  async exportSourceCandidateWorkPackets(
    context,
    input: ExportSourceCandidateWorkPacketsInput = {},
  ) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const [candidatePlan, sourceApproval, sourcePatchPlan] = await Promise.all([
      readDesignEditorArtifact<SourceCandidatePlanExport>(
        root,
        activeRunId,
        'source-candidate-plan.json',
      ),
      readDesignEditorArtifact<{ id: string; status?: string; approvedModes?: string[] }>(
        root,
        activeRunId,
        'source-apply-approval.json',
      ),
      readDesignEditorArtifact<SourcePatchPlan>(root, activeRunId, 'source-patch-plan.json'),
    ]);
    const approvedForApply =
      sourceApproval.status === 'approved' &&
      (sourceApproval.approvedModes ?? []).includes('apply');
    const operationsByPacket = new Map<string, SourceCandidatePlanOperation[]>();
    for (const operation of candidatePlan.operations) {
      assertSourceCandidatePlanOperationIntegrity(operation);
      const packetKey = [
        operation.nodeId,
        sourceCandidateWorkBucket(operation),
        sourceCandidateWorkSourceAdapter(operation),
      ].join(':');
      const existing = operationsByPacket.get(packetKey) ?? [];
      existing.push(operation);
      operationsByPacket.set(packetKey, existing);
    }
    const packets: SourceCandidateWorkPacket[] = [...operationsByPacket.entries()].map(
      ([packetKey, operations]) => {
        const [nodeId, bucket, adapterKey = 'unmapped-source-candidate'] = packetKey.split(':');
        const hasBlockedMapping = bucket === 'blocked';
        const sourceOperations = hasBlockedMapping
          ? []
          : operations
              .map(sourceCandidateWorkOperation)
              .filter(
                (
                  operation,
                ): operation is NonNullable<ReturnType<typeof sourceCandidateWorkOperation>> =>
                  Boolean(operation),
              );
        const writeScopes = [
          ...new Set(
            operations
              .map(operation => operation.targetFile)
              .filter((value): value is string => Boolean(value)),
          ),
        ];
        const firstOperation = operations[0];

        const packet: Omit<SourceCandidateWorkPacket, 'integrityHash'> = {
          schemaVersion: 'design-editor/source-candidate-work-packet/v1',
          id: `source-candidate-work-${slug(nodeId)}-${bucket}-${slug(adapterKey)}`,
          sourceCandidatePlanId: candidatePlan.id,
          sourceApprovalId: sourceApproval.id,
          status: sourceCandidateWorkStatus({
            approvedForApply,
            hasBlockedMapping,
            sourceOperationCount: sourceOperations.length,
          }),
          targetNodeId: nodeId,
          candidateOperationIds: operations.map(operation => operation.candidateId),
          writeScopes,
          sourceAdapter: firstOperation
            ? sourceCandidateWorkSourceAdapter(firstOperation)
            : 'unmapped-source-candidate',
          requiredApprovalModes: ['apply'],
          sourceApplyAllowed: false,
          sourceOperations,
          validationGates: [
            ...new Set([
              ...(sourcePatchPlan.validationGates ?? []),
              ...operations.flatMap(operation => operation.guardrailChecks),
            ]),
          ],
          dynamicDataPolicy: 'preserve-runtime-values',
          notes: [
            hasBlockedMapping
              ? 'At least one source candidate operation still requires source-structure mapping review.'
              : 'Promoted from source-candidate-plan.json into a bounded work packet draft.',
            ...operations.map(sourceCandidateWorkMappingNote),
            'This packet draft does not write source files.',
            'Runtime values, metric values, event text, chart points, workspace data, and alert counts remain excluded.',
          ],
        };
        return {
          ...packet,
          integrityHash: sourceCandidateWorkPacketIntegrity(packet),
        };
      },
    );
    const summary = summarizeSourceCandidateWorkPackets(packets);
    const exportArtifact: SourceCandidateWorkPacketExport = {
      schemaVersion: 'design-editor/source-candidate-work-packets/v1',
      id: `source-candidate-work-packets-${activeRunId}`,
      appId: AGENT_RUNTIME_OBSERVER_APP_ID,
      runId: activeRunId,
      generatedAt: new Date().toISOString(),
      sourceCandidatePlanId: candidatePlan.id,
      sourceApprovalId: sourceApproval.id,
      approvalStatus: sourceApproval.status ?? 'unknown',
      sourceApplyAllowed: false,
      packets,
      assertions: {
        allPacketsReferenceCandidatePlan: packets.every(
          packet => packet.sourceCandidatePlanId === candidatePlan.id,
        ),
        allPacketsReferenceApproval: packets.every(
          packet => packet.sourceApprovalId === sourceApproval.id,
        ),
        allPacketsPreserveDynamicData: packets.every(
          packet => packet.dynamicDataPolicy === 'preserve-runtime-values',
        ),
        unsafeMappingsRemainBlocked: packets.every(
          packet =>
            packet.sourceAdapter !== 'unmapped-source-candidate' ||
            packet.status !== 'ready-for-approval',
        ),
        sourceApplyRemainsApprovalGated: true,
      },
      summary,
      notes: [
        input.notes ??
          'Exported from source-candidate-plan.json as a post-approval work packet draft.',
        'This artifact is separate from source-apply-work-packets.json and does not overwrite queue-promoted source work.',
        'Declared CSS-variable operations and source-structure-reviewed inline min-width candidates can produce sourceOperations.',
        'Unsafe inline width candidates remain blocked until a responsive source contract is approved.',
      ],
    };

    await writeDesignEditorArtifact(
      root,
      activeRunId,
      'source-candidate-work-packets.json',
      exportArtifact,
    );
    return exportArtifact;
  },

  async exportSourceCandidateMergeProposal(
    context,
    input: ExportSourceCandidateMergeProposalInput = {},
  ) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const [candidateWorkPackets, sourceApplyWorkPackets, sourceApproval] = await Promise.all([
      readDesignEditorArtifact<SourceCandidateWorkPacketExport>(
        root,
        activeRunId,
        'source-candidate-work-packets.json',
      ),
      readDesignEditorArtifact<{ id?: string }>(
        root,
        activeRunId,
        'source-apply-work-packets.json',
      ),
      readDesignEditorArtifact<{ id: string }>(root, activeRunId, 'source-apply-approval.json'),
    ]);
    const mergeReadyPackets = candidateWorkPackets.packets.filter(
      packet => packet.status === 'ready-for-approval',
    );
    const excludedSourcePackets = candidateWorkPackets.packets.filter(
      packet => packet.status !== 'ready-for-approval',
    );
    const mergePackets: SourceCandidateMergeProposalExport['mergePackets'] = mergeReadyPackets.map(
      packet => ({
        sourceCandidateWorkPacketId: packet.id,
        targetNodeId: packet.targetNodeId,
        sourceAdapter: packet.sourceAdapter,
        writeScopes: packet.writeScopes,
        sourceOperations: packet.sourceOperations,
        requiredApprovalModes: packet.requiredApprovalModes,
        dynamicDataPolicy: packet.dynamicDataPolicy,
        sourceCandidateWorkPacketIntegrityHash: packet.integrityHash,
      }),
    );
    const excludedPackets: SourceCandidateMergeProposalExport['excludedPackets'] =
      excludedSourcePackets.map(packet => ({
        sourceCandidateWorkPacketId: packet.id,
        targetNodeId: packet.targetNodeId,
        status: packet.status,
        candidateOperationIds: packet.candidateOperationIds,
        reason: excludedMergeReason(packet),
      }));
    const summary = summarizeSourceCandidateMergeProposal(mergePackets, excludedPackets);
    const proposal: SourceCandidateMergeProposalExport = {
      schemaVersion: 'design-editor/source-candidate-merge-proposal/v1',
      id: `source-candidate-merge-proposal-${activeRunId}`,
      appId: AGENT_RUNTIME_OBSERVER_APP_ID,
      runId: activeRunId,
      generatedAt: new Date().toISOString(),
      sourceCandidateWorkPacketsId: candidateWorkPackets.id,
      sourceApplyWorkPacketsId: sourceApplyWorkPackets.id ?? 'source-apply-work-packets.json',
      sourceApprovalId: sourceApproval.id,
      proposalStatus: mergePackets.length > 0 ? 'draft' : 'blocked',
      sourceApplyAllowed: false,
      writesSource: false,
      mergePackets,
      excludedPackets,
      summary,
      assertions: {
        proposalDoesNotWriteSource: true,
        proposalDoesNotMutateSourceApplyWorkPackets: true,
        onlyReadyPacketsProposed: mergePackets.every(packet => packet.sourceOperations.length > 0),
        blockedPacketsExcluded: excludedPackets.every(
          packet => packet.status !== 'ready-for-approval',
        ),
        allProposedPacketsPreserveDynamicData: mergePackets.every(
          packet => packet.dynamicDataPolicy === 'preserve-runtime-values',
        ),
        sourceApplyRemainsApprovalGated: true,
      },
      notes: [
        input.notes ??
          'Prepared merge proposal from source-candidate-work-packets.json without mutating source-apply-work-packets.json.',
        'Only ready-for-approval candidate work packets are included in mergePackets.',
        'Blocked fixed-width candidates remain excluded from executable source work.',
        'A coordinator must explicitly approve and apply a future merge before bounded source apply work can change.',
      ],
    };

    await writeDesignEditorArtifact(
      root,
      activeRunId,
      'source-candidate-merge-proposal.json',
      proposal,
    );
    return proposal;
  },

  async exportSourceCandidateMergeApplyReport(
    context,
    input: ExportSourceCandidateMergeApplyReportInput = {},
  ) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const [proposal, approval] = await Promise.all([
      readDesignEditorArtifact<SourceCandidateMergeProposalExport>(
        root,
        activeRunId,
        'source-candidate-merge-proposal.json',
      ),
      readDesignEditorArtifact<SourceCandidateMergeApproval>(
        root,
        activeRunId,
        'source-candidate-merge-approval.json',
      ),
    ]);
    const approvedForMerge = sourceCandidateMergeApproved(proposal, approval);
    const proposedPackets: SourceCandidateMergeApplyReport['proposedPackets'] =
      proposal.mergePackets.map(packet => ({
        sourceCandidateWorkPacketId: packet.sourceCandidateWorkPacketId,
        proposedSourceApplyPacketId: `source-apply-candidate-${slug(packet.sourceCandidateWorkPacketId)}`,
        targetNodeId: packet.targetNodeId,
        writeScopes: packet.writeScopes,
        sourceAdapter: packet.sourceAdapter,
        sourceOperations: packet.sourceOperations,
        operationCount: packet.sourceOperations.length,
      }));
    const report: SourceCandidateMergeApplyReport = {
      schemaVersion: 'design-editor/source-candidate-merge-apply-report/v1',
      id: `source-candidate-merge-apply-report-${activeRunId}`,
      appId: AGENT_RUNTIME_OBSERVER_APP_ID,
      runId: activeRunId,
      generatedAt: new Date().toISOString(),
      sourceCandidateMergeProposalId: proposal.id,
      sourceCandidateWorkPacketsId: proposal.sourceCandidateWorkPacketsId,
      sourceApplyWorkPacketsId: proposal.sourceApplyWorkPacketsId,
      sourceApprovalId: proposal.sourceApprovalId,
      mode: 'dry-run',
      status: sourceCandidateMergeApplyStatus(proposal, approval),
      writeTarget: artifactPath(activeRunId, 'source-apply-work-packets.json'),
      sourceApplyAllowed: false,
      writesSource: false,
      wouldMutateSourceApplyWorkPackets: approvedForMerge && proposedPackets.length > 0,
      wroteSourceApplyWorkPackets: false,
      mergePacketCount: proposedPackets.length,
      excludedPacketCount: proposal.excludedPackets.length,
      sourceOperationCount: proposedPackets.reduce(
        (total, packet) => total + packet.operationCount,
        0,
      ),
      proposedPackets,
      excludedPackets: proposal.excludedPackets,
      assertions: {
        referencesMergeProposal: true,
        dryRunDoesNotMutateSourceApplyWorkPackets: true,
        dryRunDoesNotWriteSource: true,
        onlyReadyPacketsBecomeProposedPackets: proposedPackets.every(
          packet => packet.sourceOperations.length > 0,
        ),
        blockedPacketsRemainExcluded: proposal.excludedPackets.every(
          packet => packet.status !== 'ready-for-approval',
        ),
        dynamicDataPreserved: proposal.mergePackets.every(
          packet => packet.dynamicDataPolicy === 'preserve-runtime-values',
        ),
        explicitCoordinatorApplyStillRequired: true,
      },
      notes: [
        input.notes ??
          (approvedForMerge
            ? 'Dry-run merge apply report generated from an approved source candidate merge proposal.'
            : 'Merge is blocked because source-candidate-merge-approval.json is not approved for merge.'),
        'This report does not mutate source-apply-work-packets.json.',
        'This report does not write source files.',
        'A future coordinator-approved apply step must explicitly confirm artifact mutation before merge packets become bounded source apply work.',
      ],
    };

    await writeDesignEditorArtifact(
      root,
      activeRunId,
      'source-candidate-merge-apply-report.json',
      report,
    );
    return report;
  },

  async getSourcePlanSummary(context, input = {}) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const [plan, approval, readiness] = await Promise.all([
      readDesignEditorArtifact<SourcePatchPlan>(root, activeRunId, 'source-patch-plan.json'),
      readDesignEditorArtifact<{ status?: string; approvedModes?: string[] }>(
        root,
        activeRunId,
        'source-apply-approval.json',
      ),
      readDesignEditorArtifact<{
        recommendation?: string;
        destructiveApplyAllowed?: boolean;
        destructiveRevertAllowed?: boolean;
      }>(root, activeRunId, 'source-approval-readiness-report.json'),
    ]);
    let sourceApplyWork: SourceApplyWorkPackets | null = null;
    try {
      sourceApplyWork = await readDesignEditorArtifact<SourceApplyWorkPackets>(
        root,
        activeRunId,
        'source-apply-work-packets.json',
      );
    } catch {
      sourceApplyWork = null;
    }
    return summarizeSourcePlan({
      activeRunId,
      approval,
      includeOperations: Boolean(input.includeOperations),
      plan,
      readiness,
      sourceApplyWork,
    });
  },

  async getValidationState(context) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const validation = await readDesignEditorArtifact<{
      status?: string;
      checks?: Array<{
        id: string;
        status: string;
        evidence?: string;
      }>;
    }>(root, activeRunId, 'validation-result.json');
    const readOptional = async <T>(filename: string): Promise<T | null> => {
      try {
        return await readDesignEditorArtifact<T>(root, activeRunId, filename);
      } catch {
        return null;
      }
    };
    const [schemaValidation, runManifest, completion, nextActions, visualAudit, scoreDelta] =
      await Promise.all([
        readOptional<{
          assertions?: {
            allValidationsPassed?: boolean;
          };
          summary?: {
            artifactCount?: number;
            failedCount?: number;
          };
        }>('schema-validation-report.json'),
        readOptional<Record<string, unknown>>('run-manifest.json'),
        readOptional<Record<string, unknown>>('plan-completion-audit.json'),
        readOptional<Record<string, unknown>>('next-action-report.json'),
        readOptional<Record<string, unknown>>('visual-audit-run.json'),
        readOptional<Record<string, unknown>>('score-delta-comparison.json'),
      ]);

    return summarizeValidationState({
      activeRunId,
      completion,
      nextActions,
      runManifest,
      schemaValidation,
      scoreDelta,
      validation,
      visualAudit,
    });
  },

  async getNextActionState(context) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const nextActions = await readDesignEditorArtifact<Record<string, unknown>>(
      root,
      activeRunId,
      'next-action-report.json',
    );
    const completion = await readDesignEditorArtifact<Record<string, unknown>>(
      root,
      activeRunId,
      'plan-completion-audit.json',
    );
    const postApproval = await readDesignEditorArtifact<Record<string, unknown>>(
      root,
      activeRunId,
      'post-approval-execution-plan.json',
    );
    return {
      nextActions,
      completion,
      postApproval,
    };
  },
};
