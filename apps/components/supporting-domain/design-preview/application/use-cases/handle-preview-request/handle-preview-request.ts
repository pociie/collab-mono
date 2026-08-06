import {
  createPreviewErrorResponse,
  createPreviewOkResponse,
} from '../create-preview-request/create-preview-request.js';
import {
  DEFAULT_PREVIEW_SUPPORTED_KINDS,
  type PreviewHostState,
} from '../../../domain/preview-host/index.js';
import {
  DESIGN_PREVIEW_PROTOCOL,
  type DesignPreviewRequest,
  type DesignPreviewResponse,
  type DesignPreviewRequestKind,
} from '../../../domain/preview-protocol/index.js';
import type { PreviewMeasurementPort } from '../../ports/outbound/preview-measurement-port.js';
import type { PreviewOperationPort } from '../../ports/outbound/preview-operation-port.js';
import type { PreviewTargetRegistryPort } from '../../ports/outbound/preview-target-registry-port.js';
import type { PreviewHitTestPort } from '../../ports/outbound/preview-hit-test-port.js';
import type { PreviewRuntimeBaselinePort } from '../../ports/outbound/preview-runtime-baseline-port.js';
import {
  isPreviewExecutableVariantRendererPort,
  type PreviewExecutableVariantRendererPort,
  type PreviewVariantRendererPort,
} from '../../ports/outbound/preview-variant-renderer-port.js';
import {
  createBlockedPreviewPlacementReport,
  isPreviewComponentRecipeCatalogEntry,
  isPreviewPlacementApplyResultForInput,
  isPreviewPlacementReportForCandidate,
  isPreviewPlacementResetResultForInput,
  validatePreviewComponentRecipeCandidate,
  validatePreviewExecutableComponentRecipeCandidate,
  type PreviewComponentRecipeCatalogEntry,
  type PreviewExecutableVariantPlacement,
  type PreviewPlacementBlockReason,
} from '../../../domain/preview-recipe/index.js';

export type HandlePreviewRequestPorts = {
  targetRegistry: PreviewTargetRegistryPort;
  measurement: PreviewMeasurementPort;
  operation: PreviewOperationPort;
  hitTest?: PreviewHitTestPort;
  variantRenderer?: PreviewVariantRendererPort;
  runtimeBaseline?: PreviewRuntimeBaselinePort;
};

export type HandlePreviewRequestOptions = {
  appId: string;
  supportedKinds?: DesignPreviewRequestKind[];
  state: PreviewHostState;
};

export function handlePreviewRequest(
  request: DesignPreviewRequest,
  ports: HandlePreviewRequestPorts,
  options: HandlePreviewRequestOptions,
): DesignPreviewResponse {
  try {
    const configuredSupportedKinds = options.supportedKinds ?? DEFAULT_PREVIEW_SUPPORTED_KINDS;
    const executableRenderer =
      ports.variantRenderer && isPreviewExecutableVariantRendererPort(ports.variantRenderer)
        ? ports.variantRenderer
        : undefined;
    const supportedKinds = configuredSupportedKinds.filter(kind =>
      kind === 'report-component-recipe'
        ? Boolean(ports.variantRenderer)
        : (kind !== 'apply-component-recipe' && kind !== 'reset-component-recipe') ||
          Boolean(executableRenderer),
    );
    const placementSupported = Boolean(ports.hitTest && supportedKinds.includes('hit-test'));
    const componentRecipeReportSupported = Boolean(
      ports.variantRenderer && supportedKinds.includes('report-component-recipe'),
    );
    const componentRecipeApplySupported = Boolean(
      executableRenderer && supportedKinds.includes('apply-component-recipe'),
    );
    const componentRecipeResetSupported = Boolean(
      executableRenderer && supportedKinds.includes('reset-component-recipe'),
    );
    const runtimeBaselineSupported = Boolean(ports.runtimeBaseline);

    if (request.kind === 'handshake') {
      return createPreviewOkResponse(request, {
        protocolVersion: DESIGN_PREVIEW_PROTOCOL,
        appId: options.appId,
        supportedKinds,
        editableNodeIds: ports.targetRegistry.editableNodeIds(),
        documentSize: ports.measurement.documentSize(),
        ...(placementSupported && ports.hitTest
          ? {
              dropZones: ports.hitTest.dropZones(),
              layoutContextRevision: ports.hitTest.layoutContextRevision(),
            }
          : {}),
        ...(componentRecipeReportSupported && ports.variantRenderer
          ? {
              componentRecipes: validatedComponentRecipeDescriptors(
                ports.variantRenderer.listComponentRecipes(),
              ),
            }
          : {}),
        ...(executableRenderer && (componentRecipeApplySupported || componentRecipeResetSupported)
          ? { rendererStateRevision: executableRenderer.rendererStateRevision() }
          : {}),
      });
    }

    if (request.kind === 'capture-runtime-baseline') {
      if (!runtimeBaselineSupported || !ports.runtimeBaseline) {
        throw new Error('Preview host does not support runtime baseline capture.');
      }
      return createPreviewOkResponse(request, {
        runtimeBaselineReceipt: ports.runtimeBaseline.capture(),
      });
    }

    if (request.kind === 'restore-runtime-baseline') {
      if (!runtimeBaselineSupported || !ports.runtimeBaseline) {
        throw new Error('Preview host does not support runtime baseline restore.');
      }
      return createPreviewOkResponse(request, {
        runtimeBaselineRestoreResult: ports.runtimeBaseline.restore(request.receipt),
      });
    }

    if (request.kind === 'release-runtime-baseline') {
      if (!runtimeBaselineSupported || !ports.runtimeBaseline) {
        throw new Error('Preview host does not support runtime baseline release.');
      }
      return createPreviewOkResponse(request, {
        runtimeBaselineReleased: ports.runtimeBaseline.release(request.receipt),
      });
    }

    if (request.kind === 'measure') {
      return createPreviewOkResponse(request, {
        measurement: ports.measurement.measureTarget({
          nodeId: request.nodeId,
          selector: request.selector,
        }),
      });
    }

    if (request.kind === 'apply') {
      const applied = ports.operation.apply(request.operation);
      return createPreviewOkResponse(request, {
        operationId: request.operation.id,
        measurement: ports.measurement.measureTarget({
          nodeId: request.operation.nodeId,
          selector: request.operation.selector,
        }),
        resetCount: applied.matchCount,
      });
    }

    if (request.kind === 'reset') {
      const reset = ports.operation.reset(request.operationIds);
      return createPreviewOkResponse(request, { resetCount: reset.resetCount });
    }

    if (request.kind === 'hit-test') {
      if (!placementSupported || !ports.hitTest) {
        throw new Error('Preview host does not support drop-zone hit testing.');
      }
      const hitTest = ports.hitTest.hitTest({
        point: request.point,
        candidate: request.candidate,
        mode: request.mode,
        layoutContextRevision: request.layoutContextRevision,
      });
      return createPreviewOkResponse(request, {
        hitTest,
        ...(hitTest.target ? { dropTarget: hitTest.target } : {}),
        layoutContextRevision: hitTest.layoutContextRevision,
      });
    }

    if (request.kind === 'report-component-recipe') {
      if (!componentRecipeReportSupported || !ports.variantRenderer) {
        throw new Error('Preview host does not support component recipe reports.');
      }
      return createPreviewOkResponse(request, {
        componentRecipeReport: reportComponentRecipePlacement(request, ports),
      });
    }

    if (request.kind === 'apply-component-recipe') {
      if (!componentRecipeApplySupported || !executableRenderer) {
        throw new Error('Preview host does not support component recipe apply.');
      }
      return createPreviewOkResponse(request, {
        componentRecipeApplyResult: applyComponentRecipePlacement(
          request,
          ports,
          executableRenderer,
        ),
        rendererStateRevision: executableRenderer.rendererStateRevision(),
      });
    }

    if (request.kind === 'reset-component-recipe') {
      if (!componentRecipeResetSupported || !executableRenderer) {
        throw new Error('Preview host does not support component recipe reset.');
      }
      return createPreviewOkResponse(request, {
        componentRecipeResetResult: resetComponentRecipePlacement(request, executableRenderer),
        rendererStateRevision: executableRenderer.rendererStateRevision(),
      });
    }

    options.state.interactionMode = request.mode;
    return createPreviewOkResponse(request, { interactionMode: options.state.interactionMode });
  } catch (error) {
    return createPreviewErrorResponse(request, error);
  }
}

function reportComponentRecipePlacement(
  request: Extract<DesignPreviewRequest, { kind: 'report-component-recipe' }>,
  ports: HandlePreviewRequestPorts,
) {
  const candidateValidation = validatePreviewComponentRecipeCandidate(request.candidate);
  if (!candidateValidation.valid) {
    return blocked(request.candidate.candidateId, 'candidate-hash-mismatch');
  }
  if (
    !ports.variantRenderer?.verifyCandidateHash({
      candidateHash: request.candidate.candidateHash,
      canonicalKey: candidateValidation.canonicalKey,
    })
  ) {
    return blocked(request.candidate.candidateId, 'candidate-hash-mismatch');
  }

  const descriptors = validatedComponentRecipeDescriptors(
    ports.variantRenderer?.listComponentRecipes() ?? [],
  );
  const descriptor = descriptors.find(item => item.recipeId === request.candidate.recipeId);
  if (!descriptor) {
    return blocked(request.candidate.candidateId, 'recipe-not-registered');
  }
  if (descriptor.recipeRevision !== request.candidate.recipeRevision) {
    return blocked(request.candidate.candidateId, 'recipe-revision-mismatch');
  }
  if (descriptor.recipeHash !== request.candidate.recipeHash) {
    return blocked(request.candidate.candidateId, 'recipe-hash-mismatch');
  }
  if (!descriptor.dataBindingRefs.includes(request.candidate.dataBindingRef)) {
    return blocked(request.candidate.candidateId, 'data-binding-not-registered');
  }

  const zone = ports.hitTest?.dropZones().find(item => item.id === request.zoneId);
  if (!zone) {
    return blocked(request.candidate.candidateId, 'drop-zone-not-registered');
  }
  if (ports.hitTest?.layoutContextRevision() !== request.placementIntent.layoutContextRevision) {
    return blocked(request.candidate.candidateId, 'stale-layout-context');
  }

  const compatible =
    request.candidate.requiredCapability === descriptor.requiredCapability &&
    zone.accepts.includes(descriptor.requiredCapability) &&
    zone.modes.includes(request.mode) &&
    descriptor.allowedTargetKinds.includes(zone.targetKind) &&
    descriptor.allowedModes.includes(request.mode) &&
    request.placementIntent.containerTargetId === zone.id &&
    request.placementIntent.mode === request.mode &&
    request.placementIntent.requiredCapability === descriptor.requiredCapability;
  if (!compatible) {
    return blocked(request.candidate.candidateId, 'drop-zone-not-compatible');
  }

  const report = ports.variantRenderer!.reportPlacement({
    candidate: request.candidate,
    target: {
      zoneId: zone.id,
      selector: zone.selector,
      mode: request.mode,
      compatible: true,
    },
    placementIntent: request.placementIntent,
  });
  if (!isPreviewPlacementReportForCandidate(report, request.candidate)) {
    throw new Error('Preview renderer returned an invalid component recipe report.');
  }
  return report;
}

function applyComponentRecipePlacement(
  request: Extract<DesignPreviewRequest, { kind: 'apply-component-recipe' }>,
  ports: HandlePreviewRequestPorts,
  renderer: PreviewExecutableVariantRendererPort,
) {
  const validation = validatePreviewExecutableComponentRecipeCandidate(request.candidate);
  if (
    !validation.valid ||
    !renderer.verifyCandidateHash({
      candidateHash: request.candidate.candidateHash,
      canonicalKey: validation.valid ? validation.canonicalKey : '',
    })
  ) {
    return blockedApply(request.operationId, 'candidate-hash-mismatch');
  }

  const descriptor = validatedComponentRecipeDescriptors(renderer.listComponentRecipes()).find(
    item => item.recipeId === request.candidate.recipeId,
  );
  if (!descriptor) {
    return blockedApply(request.operationId, 'recipe-not-registered');
  }
  if (descriptor.recipeRevision !== request.candidate.recipeRevision) {
    return blockedApply(request.operationId, 'recipe-revision-mismatch');
  }
  if (descriptor.recipeHash !== request.candidate.recipeHash) {
    return blockedApply(request.operationId, 'recipe-hash-mismatch');
  }
  if (descriptor.proposalOnly || !('executionPolicy' in descriptor)) {
    return blockedApply(request.operationId, 'proposal-only-recipe');
  }
  if (!descriptor.dataBindingRefs.includes(request.candidate.dataBindingRef)) {
    return blockedApply(request.operationId, 'data-binding-not-registered');
  }

  const zone = ports.hitTest?.dropZones().find(item => item.id === request.zoneId);
  if (!zone) {
    return blockedApply(request.operationId, 'drop-zone-not-registered');
  }
  if (ports.hitTest?.layoutContextRevision() !== request.placementIntent.layoutContextRevision) {
    return blockedApply(request.operationId, 'stale-layout-context');
  }
  if (renderer.rendererStateRevision() !== request.expectedRendererStateRevision) {
    return blockedApply(request.operationId, 'renderer-state-conflict');
  }

  const compatible =
    request.candidate.requiredCapability === descriptor.requiredCapability &&
    zone.accepts.includes(descriptor.requiredCapability) &&
    zone.modes.includes(request.mode) &&
    descriptor.allowedTargetKinds.includes(zone.targetKind) &&
    descriptor.allowedModes.includes(request.mode) &&
    request.placementIntent.containerTargetId === zone.id &&
    request.placementIntent.mode === request.mode &&
    request.placementIntent.requiredCapability === descriptor.requiredCapability;
  if (!compatible) {
    return blockedApply(request.operationId, 'drop-zone-not-compatible');
  }

  const placement: PreviewExecutableVariantPlacement = {
    operationId: request.operationId,
    expectedRendererStateRevision: request.expectedRendererStateRevision,
    candidate: request.candidate,
    target: {
      zoneId: zone.id,
      selector: zone.selector,
      mode: request.mode,
      compatible: true,
    },
    placementIntent: request.placementIntent,
  };
  const result = renderer.applyPlacement(placement);
  if (!isPreviewPlacementApplyResultForInput(result, placement)) {
    throw new Error('Preview renderer returned an invalid component recipe apply result.');
  }
  const expectedStateRevision = result.applied
    ? request.expectedRendererStateRevision + 1
    : request.expectedRendererStateRevision;
  if (renderer.rendererStateRevision() !== expectedStateRevision) {
    throw new Error('Preview renderer violated atomic component recipe apply semantics.');
  }
  return result;
}

function resetComponentRecipePlacement(
  request: Extract<DesignPreviewRequest, { kind: 'reset-component-recipe' }>,
  renderer: PreviewExecutableVariantRendererPort,
) {
  const input = {
    receipt: request.receipt,
    expectedRendererStateRevision: request.expectedRendererStateRevision,
  };
  if (renderer.rendererStateRevision() !== request.expectedRendererStateRevision) {
    return {
      reset: false as const,
      operationId: request.receipt.operationId,
      reason: 'renderer-state-conflict' as const,
      stateChanged: false as const,
      rollbackPerformed: false,
      atomic: true as const,
      domMutationApplied: false as const,
      sourceApplyAllowed: false as const,
    };
  }

  const result = renderer.resetPlacement(input);
  if (!isPreviewPlacementResetResultForInput(result, input)) {
    throw new Error('Preview renderer returned an invalid component recipe reset result.');
  }
  const expectedStateRevision = result.reset
    ? request.expectedRendererStateRevision + 1
    : request.expectedRendererStateRevision;
  if (renderer.rendererStateRevision() !== expectedStateRevision) {
    throw new Error('Preview renderer violated atomic component recipe reset semantics.');
  }
  return result;
}

function validatedComponentRecipeDescriptors(values: PreviewComponentRecipeCatalogEntry[]) {
  const recipeIds = new Set<string>();
  for (const value of values) {
    if (!isPreviewComponentRecipeCatalogEntry(value)) {
      throw new Error('Preview renderer returned an invalid component recipe descriptor.');
    }
    if (recipeIds.has(value.recipeId)) {
      throw new Error(`Preview renderer returned duplicate recipe "${value.recipeId}".`);
    }
    recipeIds.add(value.recipeId);
  }
  return values;
}

function blocked(candidateId: string, reason: PreviewPlacementBlockReason) {
  return createBlockedPreviewPlacementReport(candidateId, reason);
}

function blockedApply(
  operationId: string,
  reason: import('../../../domain/preview-recipe/index.js').PreviewPlacementApplyBlockReason,
) {
  return {
    applied: false as const,
    disposition: 'blocked' as const,
    operationId,
    reason,
    stateChanged: false as const,
    rollbackPerformed: false,
    atomic: true as const,
    domMutationApplied: false as const,
    sourceApplyAllowed: false as const,
  };
}
