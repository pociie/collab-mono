import type {
  PreviewComponentRecipeCatalogEntry,
  PreviewComponentRecipeExecutionReceipt,
  PreviewBaselineAwareVariantRendererPort,
  PreviewExecutableVariantPlacement,
  PreviewPlacementApplyBlockReason,
  PreviewPlacementApplyResult,
  PreviewPlacementBlockReason,
  PreviewPlacementReport,
  PreviewPlacementResetInput,
  PreviewPlacementResetResult,
  PreviewRendererBaselineReceipt,
  PreviewRendererBaselineRestoreResult,
  PreviewVariantPlacement,
} from '@collab/app-design-preview';
import {
  validatePreviewComponentRecipeCandidate,
  validatePreviewExecutableComponentRecipeCandidate,
} from '@collab/app-design-preview';
import {
  canonicalFingerprint,
  sha256Fingerprint,
  type CanonicalSha256,
} from '../components/analysis/runtime-correlation/canonicalFingerprint';
import { compileRuntimeCorrelationRecipeReport } from '../components/analysis/runtime-correlation/runtimeCorrelationRecipeCompiler';
import {
  RUNTIME_CORRELATION_RECIPE_CAPABILITY,
  RUNTIME_CORRELATION_RECIPE_REGISTRY_MANIFEST,
  RUNTIME_CORRELATION_RECIPE_TARGET,
  runtimeCorrelationRecipeDefinitions,
} from '../components/analysis/runtime-correlation/runtimeCorrelationRecipeRegistry';
import {
  RUNTIME_CORRELATION_DATA_BINDING_REF,
  type RuntimeCorrelationReadModel,
} from '../components/analysis/runtime-correlation/runtimeCorrelationReadModel';
import type { RuntimeCorrelationRecipePreviewStore } from '../components/analysis/runtime-correlation/runtimeCorrelationRecipePreviewStore';

const RUNTIME_CORRELATION_RECIPE_ZONE_ID = 'runtime-static-correlation:component';
const RUNTIME_CORRELATION_RECIPE_SELECTOR = "[data-component='runtime-static-correlation']";

export type RuntimeCorrelationRecipeReportBinding = PreviewBaselineAwareVariantRendererPort & {
  readonly mode: 'state-driven-preview';
  readonly bindingHash: CanonicalSha256;
  readonly targetNodeId: typeof RUNTIME_CORRELATION_RECIPE_TARGET;
  readonly requiredCapability: typeof RUNTIME_CORRELATION_RECIPE_CAPABILITY;
};

const BINDING_HASH = canonicalFingerprint({
  mode: 'state-driven-preview',
  targetNodeId: RUNTIME_CORRELATION_RECIPE_TARGET,
  requiredCapability: RUNTIME_CORRELATION_RECIPE_CAPABILITY,
  registryManifestHash: RUNTIME_CORRELATION_RECIPE_REGISTRY_MANIFEST.manifestHash,
});

export function createRuntimeCorrelationRecipeReportBinding(
  readModel: RuntimeCorrelationReadModel | (() => RuntimeCorrelationReadModel),
  previewStore: RuntimeCorrelationRecipePreviewStore,
): RuntimeCorrelationRecipeReportBinding {
  let activeReceipt: PreviewComponentRecipeExecutionReceipt | undefined;
  const baselines = new Map<
    string,
    {
      receipt: PreviewRendererBaselineReceipt;
      snapshot: ReturnType<RuntimeCorrelationRecipePreviewStore['getSnapshot']>;
      activeReceipt?: PreviewComponentRecipeExecutionReceipt;
    }
  >();
  let baselineSequence = 0;
  const currentReadModel = () =>
    typeof readModel === 'function' ? readModel() : readModel;
  return Object.freeze({
    mode: 'state-driven-preview' as const,
    bindingHash: BINDING_HASH,
    targetNodeId: RUNTIME_CORRELATION_RECIPE_TARGET,
    requiredCapability: RUNTIME_CORRELATION_RECIPE_CAPABILITY,
    listComponentRecipes: projectRecipeDescriptors,
    verifyCandidateHash(input: { candidateHash: `sha256:${string}`; canonicalKey: string }) {
      return input.candidateHash === sha256Fingerprint(input.canonicalKey);
    },
    reportPlacement(input: PreviewVariantPlacement): PreviewPlacementReport {
      return reportRuntimeCorrelationRecipePlacement(input, currentReadModel());
    },
    rendererStateRevision() {
      return previewStore.getSnapshot().revision;
    },
    applyPlacement(input: PreviewExecutableVariantPlacement): PreviewPlacementApplyResult {
      if (input.expectedRendererStateRevision !== previewStore.getSnapshot().revision) {
        return applyBlocked(input.operationId, 'renderer-state-conflict');
      }
      const report = reportRuntimeCorrelationRecipePlacement(input, currentReadModel());
      if (!report.compatible) {
        return applyBlocked(input.operationId, report.reason);
      }
      const applied = previewStore.apply({
        operationId: input.operationId,
        expectedRevision: input.expectedRendererStateRevision,
        recipeId: input.candidate.recipeId,
        props: input.candidate.props,
      });
      if (applied.status === 'blocked') {
        return applyBlocked(input.operationId, mapStoreApplyBlockReason(applied.reason));
      }
      activeReceipt = Object.freeze({
        operationId: input.operationId,
        candidateId: input.candidate.candidateId,
        candidateHash: input.candidate.candidateHash,
        recipeId: input.candidate.recipeId,
        recipeRevision: input.candidate.recipeRevision,
        recipeHash: input.candidate.recipeHash,
        dataBindingRef: input.candidate.dataBindingRef,
        requiredCapability: input.candidate.requiredCapability,
        zoneId: input.target.zoneId,
        mode: input.target.mode,
        layoutContextRevision: input.placementIntent.layoutContextRevision,
        rendererStateRevision: applied.snapshot.revision,
        atomic: true,
        rollbackSupported: true,
        domMutationApplied: false,
        sourceApplyAllowed: false,
      });
      return {
        applied: true,
        disposition: 'state-driven-preview',
        receipt: activeReceipt,
        atomic: true,
        domMutationApplied: false,
        sourceApplyAllowed: false,
      };
    },
    resetPlacement(input: PreviewPlacementResetInput): PreviewPlacementResetResult {
      if (input.expectedRendererStateRevision !== previewStore.getSnapshot().revision) {
        return resetBlocked(input.receipt.operationId, 'renderer-state-conflict');
      }
      if (!activeReceipt) {
        return resetBlocked(input.receipt.operationId, 'operation-not-found');
      }
      if (canonicalFingerprint(activeReceipt) !== canonicalFingerprint(input.receipt)) {
        return resetBlocked(input.receipt.operationId, 'receipt-mismatch');
      }
      if (!previewStore.reset(input.receipt.operationId)) {
        return resetBlocked(input.receipt.operationId, 'atomic-reset-failed');
      }
      activeReceipt = undefined;
      return {
        reset: true,
        operationId: input.receipt.operationId,
        rendererStateRevision: previewStore.getSnapshot().revision,
        atomic: true,
        domMutationApplied: false,
        sourceApplyAllowed: false,
      };
    },
    captureBaseline(): PreviewRendererBaselineReceipt {
      const snapshot = previewStore.getSnapshot();
      const baselineId = `runtime-correlation-renderer-baseline-${++baselineSequence}`;
      const receipt: PreviewRendererBaselineReceipt = {
        baselineId,
        stateHash: rendererBaselineStateHash(snapshot, activeReceipt),
        rendererStateRevision: snapshot.revision,
      };
      baselines.set(baselineId, {
        receipt,
        snapshot,
        ...(activeReceipt ? { activeReceipt } : {}),
      });
      return { ...receipt };
    },
    restoreBaseline(
      receipt: PreviewRendererBaselineReceipt,
    ): PreviewRendererBaselineRestoreResult {
      const baseline = baselines.get(receipt.baselineId);
      if (
        !baseline ||
        canonicalFingerprint(baseline.receipt) !== canonicalFingerprint(receipt) ||
        rendererBaselineStateHash(baseline.snapshot, baseline.activeReceipt) !== receipt.stateHash
      ) {
        return {
          restored: false,
          rendererStateRevision: previewStore.getSnapshot().revision,
        };
      }
      const restored = previewStore.restoreBaseline({
        recipeId: baseline.snapshot.recipeId,
        props: baseline.snapshot.props,
        ...(baseline.snapshot.operationId ? { operationId: baseline.snapshot.operationId } : {}),
      });
      activeReceipt = baseline.activeReceipt
        ? Object.freeze({
            ...baseline.activeReceipt,
            rendererStateRevision: restored.revision,
          })
        : undefined;
      return {
        restored: true,
        rendererStateRevision: restored.revision,
        ...(activeReceipt ? { activeRecipeReceipt: activeReceipt } : {}),
      };
    },
    releaseBaseline(baselineId: string): boolean {
      return baselines.delete(baselineId);
    },
  });
}

function rendererBaselineStateHash(
  snapshot: ReturnType<RuntimeCorrelationRecipePreviewStore['getSnapshot']>,
  activeReceipt: PreviewComponentRecipeExecutionReceipt | undefined,
) {
  return canonicalFingerprint({
    schemaVersion: snapshot.schemaVersion,
    recipeId: snapshot.recipeId,
    props: snapshot.props,
    operationId: snapshot.operationId ?? null,
    sourceApplyAllowed: snapshot.sourceApplyAllowed,
    mutationMode: snapshot.mutationMode,
    activeReceipt: activeReceipt
      ? { ...activeReceipt, rendererStateRevision: 0 }
      : null,
  });
}

function projectRecipeDescriptors(): PreviewComponentRecipeCatalogEntry[] {
  return runtimeCorrelationRecipeDefinitions().map(definition => ({
    kind: 'component-recipe',
    recipeId: definition.recipeId,
    recipeRevision: definition.recipeRevision,
    recipeHash: definition.definitionHash,
    requiredCapability: definition.requiredCapability,
    allowedTargetKinds: ['component'],
    allowedModes: ['replace'],
    dataBindingRefs: [definition.dataBindingRef],
    proposalOnly: false,
    executionPolicy: 'state-driven-preview',
  }));
}

function reportRuntimeCorrelationRecipePlacement(
  input: PreviewVariantPlacement | PreviewExecutableVariantPlacement,
  readModel: RuntimeCorrelationReadModel,
): PreviewPlacementReport {
  const candidate = input.candidate;
  const candidateValidation =
    candidate.executionPolicy === 'state-driven-preview'
      ? validatePreviewExecutableComponentRecipeCandidate(candidate)
      : validatePreviewComponentRecipeCandidate(candidate);
  if (!candidateValidation.valid) {
    return blocked(
      candidate.candidateId,
      candidateValidation.reason === 'invalid-props'
        ? 'invalid-props'
        : 'candidate-hash-mismatch',
    );
  }
  if (candidate.requiredCapability !== RUNTIME_CORRELATION_RECIPE_CAPABILITY) {
    return blocked(candidate.candidateId, 'drop-zone-not-compatible');
  }
  if (candidate.dataBindingRef !== RUNTIME_CORRELATION_DATA_BINDING_REF) {
    return blocked(candidate.candidateId, 'data-binding-not-registered');
  }
  if (
    input.target.zoneId !== RUNTIME_CORRELATION_RECIPE_ZONE_ID ||
    input.target.selector !== RUNTIME_CORRELATION_RECIPE_SELECTOR ||
    input.target.mode !== 'replace' ||
    input.target.compatible !== true ||
    input.placementIntent.containerTargetId !== RUNTIME_CORRELATION_RECIPE_ZONE_ID ||
    input.placementIntent.mode !== 'replace' ||
    input.placementIntent.requiredCapability !== RUNTIME_CORRELATION_RECIPE_CAPABILITY
  ) {
    return blocked(candidate.candidateId, 'drop-zone-not-compatible');
  }
  if (candidate.candidateHash !== sha256Fingerprint(candidate.candidateCanonicalKey)) {
    return blocked(candidate.candidateId, 'candidate-hash-mismatch');
  }

  const compiled = compileRuntimeCorrelationRecipeReport({
    proposal: {
      recipeId: candidate.recipeId,
      recipeRevision: candidate.recipeRevision,
      definitionHash: candidate.recipeHash,
      props: candidate.props,
    },
    readModel,
  });
  if (compiled.status === 'blocked') {
    return blocked(candidate.candidateId, mapCompilerBlockReason(compiled.reason));
  }

  return {
    compatible: true,
    disposition: 'proposal-only',
    candidateId: candidate.candidateId,
    candidateHash: candidate.candidateHash,
    recipeId: candidate.recipeId,
    recipeRevision: candidate.recipeRevision,
    recipeHash: candidate.recipeHash,
    preservesRuntimeData: true,
    preservesAccessibility: true,
    mutationApplied: false,
    sourceApplyAllowed: false,
  };
}

function mapStoreApplyBlockReason(reason: string): PreviewPlacementApplyBlockReason {
  if (reason === 'renderer-state-conflict' || reason === 'operation-conflict') {
    return reason;
  }
  return mapCompilerBlockReason(reason);
}

function applyBlocked(
  operationId: string,
  reason: PreviewPlacementApplyBlockReason,
): PreviewPlacementApplyResult {
  return {
    applied: false,
    disposition: 'blocked',
    operationId,
    reason,
    stateChanged: false,
    rollbackPerformed: false,
    atomic: true,
    domMutationApplied: false,
    sourceApplyAllowed: false,
  };
}

function resetBlocked(
  operationId: string,
  reason:
    | 'operation-not-found'
    | 'receipt-mismatch'
    | 'renderer-state-conflict'
    | 'atomic-reset-failed',
): PreviewPlacementResetResult {
  return {
    reset: false,
    operationId,
    reason,
    stateChanged: false,
    rollbackPerformed: false,
    atomic: true,
    domMutationApplied: false,
    sourceApplyAllowed: false,
  };
}

function mapCompilerBlockReason(reason: string): PreviewPlacementBlockReason {
  if (reason.startsWith('unregistered-recipe-id:')) return 'recipe-not-registered';
  if (reason === 'recipe-revision-mismatch') return 'recipe-revision-mismatch';
  if (reason === 'recipe-definition-hash-mismatch') return 'recipe-hash-mismatch';
  if (reason === 'runtime-correlation-read-model-integrity-failed') {
    return 'runtime-data-contract-not-preserved';
  }
  return 'invalid-props';
}

function blocked(candidateId: string, reason: PreviewPlacementBlockReason): PreviewPlacementReport {
  return {
    compatible: false,
    disposition: 'blocked',
    candidateId,
    mutationApplied: false,
    sourceApplyAllowed: false,
    reason,
  };
}
