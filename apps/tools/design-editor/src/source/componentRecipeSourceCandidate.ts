import type {
  PreviewComponentRecipeExecutionReceipt,
  PreviewExecutableComponentRecipeCandidate,
} from '@collab/app-design-preview';
import type { ComponentRecipeSourceMapping, ComponentRecipeVariant } from '../mcp/toolTypes';
import type { PlacementDropTarget, PlacementIntent } from '../placement/variantPlacementModel';
import { sha256CanonicalKey } from '../placement/componentRecipePreviewCandidate';
import type { PlacementProvenance } from '../placement/placementProvenance';

export const COMPONENT_RECIPE_SOURCE_CANDIDATE_VERSION =
  'design-editor/component-recipe-source-candidate/v1' as const;
export const COMPONENT_RECIPE_APPROVAL_PIN_VERSION =
  'design-editor/component-recipe-approval-pin/v1' as const;

export interface ComponentRecipeSourceCandidate {
  schemaVersion: typeof COMPONENT_RECIPE_SOURCE_CANDIDATE_VERSION;
  id: string;
  requestId: string;
  variantId: string;
  directionId: string;
  originalTargetId: string;
  dropTarget: {
    targetId: string;
    zoneId: string;
    selector: string;
  };
  placementIntent: PlacementIntent;
  placementProvenance: PlacementProvenance;
  previewReceipt: PreviewComponentRecipeExecutionReceipt;
  recipeIdentity: {
    registryId: string;
    registryVersion: string;
    manifestHash: `sha256:${string}`;
    recipeId: string;
    recipeRevision: number;
    recipeHash: `sha256:${string}`;
    rendererId: string;
    dataBindingSchemaHash: `sha256:${string}`;
    candidateHash: `sha256:${string}`;
    compiledPropsHash: `sha256:${string}`;
  };
  sourceMappingRevision: string;
  sourceMapperId: string;
  sourceMappingOperationHash: `sha256:${string}`;
  sourceMappingOperation: ComponentRecipeSourceMapping['operation'];
  sourceAdapter: string;
  targetFile: string;
  writeScopes: string[];
  writeScopeHash: `sha256:${string}`;
  candidateIdentityHash: `sha256:${string}`;
  status: 'approval-required' | 'stale';
  staleReason?: 'preview-reset' | 'target-changed' | 'recipe-replaced';
  writesSource: false;
  sourceApplyAllowed: false;
  approvalRequired: true;
  createdAt: string;
}

export interface ComponentRecipeApprovalPin {
  schemaVersion: typeof COMPONENT_RECIPE_APPROVAL_PIN_VERSION;
  candidateId: string;
  candidateIdentityHash: `sha256:${string}`;
  writeScopeHash: `sha256:${string}`;
  recipeHash: `sha256:${string}`;
  manifestHash: `sha256:${string}`;
  sourceMappingRevision: string;
}

export async function createComponentRecipeSourceCandidate(input: {
  variant: ComponentRecipeVariant;
  previewCandidate: PreviewExecutableComponentRecipeCandidate;
  previewReceipt: PreviewComponentRecipeExecutionReceipt;
  placementIntent: PlacementIntent;
  placementProvenance: PlacementProvenance;
  dropTarget: PlacementDropTarget;
  sourceMapping: ComponentRecipeSourceMapping;
  now?: string;
  hash?: (canonical: string) => Promise<`sha256:${string}`>;
}): Promise<ComponentRecipeSourceCandidate> {
  validateReceipt(input);
  validateSourceMapping(input.variant, input.sourceMapping);
  const hash = input.hash ?? sha256CanonicalKey;
  const writeScopes = [...new Set(input.sourceMapping.writeScopes)].sort();
  const mappedOperationHash = await hash(canonicalJson(input.sourceMapping.operation));
  if (mappedOperationHash !== input.sourceMapping.operationHash) {
    throw new Error('component recipe source mapping operation hash is stale');
  }
  const compiledPropsHash = await hash(canonicalJson(input.variant.recipeRef.compiledProps));
  const writeScopeHash = await hash(canonicalJson(writeScopes));
  const identityMaterial = {
    requestId: input.variant.requestId,
    variantId: input.variant.id,
    directionId: input.variant.directionId,
    originalTargetId: input.variant.targetNodeId,
    dropTarget: {
      targetId: input.dropTarget.targetId,
      zoneId: input.dropTarget.zoneId,
      selector: input.dropTarget.selector,
    },
    placementIntent: input.placementIntent,
    placementProvenance: input.placementProvenance,
    previewReceipt: input.previewReceipt,
    registryId: input.variant.recipeRef.registryId,
    registryVersion: input.variant.recipeRef.registryVersion,
    manifestHash: input.variant.recipeRef.manifestHash,
    rendererId: input.variant.recipeRef.rendererId,
    dataBindingSchemaHash: input.variant.recipeRef.dataBinding.schemaHash,
    compiledPropsHash,
    sourceMappingRevision: input.sourceMapping.sourceMappingRevision,
    sourceMapperId: input.sourceMapping.mapperId,
    sourceMappingOperationHash: input.sourceMapping.operationHash,
    sourceMappingOperation: input.sourceMapping.operation,
    sourceAdapter: input.sourceMapping.sourceAdapter,
    targetFile: input.sourceMapping.targetFile,
    writeScopeHash,
  };
  const candidateIdentityHash = await hash(canonicalJson(identityMaterial));
  return {
    schemaVersion: COMPONENT_RECIPE_SOURCE_CANDIDATE_VERSION,
    id: `recipe-source-${candidateIdentityHash.slice('sha256:'.length, 31)}`,
    requestId: input.variant.requestId,
    variantId: input.variant.id,
    directionId: input.variant.directionId,
    originalTargetId: input.variant.targetNodeId,
    dropTarget: identityMaterial.dropTarget,
    placementIntent: input.placementIntent,
    placementProvenance: input.placementProvenance,
    previewReceipt: input.previewReceipt,
    recipeIdentity: {
      registryId: input.variant.recipeRef.registryId,
      registryVersion: input.variant.recipeRef.registryVersion,
      manifestHash: input.variant.recipeRef.manifestHash,
      recipeId: input.variant.recipeRef.recipeId,
      recipeRevision: input.variant.recipeRef.recipeRevision,
      recipeHash: input.variant.recipeRef.recipeHash,
      rendererId: input.variant.recipeRef.rendererId,
      dataBindingSchemaHash: input.variant.recipeRef.dataBinding.schemaHash,
      candidateHash: input.previewCandidate.candidateHash,
      compiledPropsHash,
    },
    sourceMappingRevision: input.sourceMapping.sourceMappingRevision,
    sourceMapperId: input.sourceMapping.mapperId,
    sourceMappingOperationHash: input.sourceMapping.operationHash,
    sourceMappingOperation: input.sourceMapping.operation,
    sourceAdapter: input.sourceMapping.sourceAdapter,
    targetFile: input.sourceMapping.targetFile,
    writeScopes,
    writeScopeHash,
    candidateIdentityHash,
    status: 'approval-required',
    writesSource: false,
    sourceApplyAllowed: false,
    approvalRequired: true,
    createdAt: input.now ?? new Date().toISOString(),
  };
}

function validateSourceMapping(
  variant: ComponentRecipeVariant,
  mapping: ComponentRecipeSourceMapping,
): void {
  if (
    mapping.schemaVersion !== 'design-editor/component-recipe-source-mapping/v1' ||
    !mapping.mapperId.trim() ||
    !mapping.sourceMappingRevision.trim() ||
    mapping.variantId !== variant.id ||
    mapping.registryId !== variant.recipeRef.registryId ||
    mapping.registryVersion !== variant.recipeRef.registryVersion ||
    mapping.manifestHash !== variant.recipeRef.manifestHash ||
    mapping.recipeId !== variant.recipeRef.recipeId ||
    mapping.recipeRevision !== variant.recipeRef.recipeRevision ||
    mapping.recipeHash !== variant.recipeRef.recipeHash ||
    mapping.targetNodeId !== variant.targetNodeId ||
    mapping.targetSelector !== variant.targetSelector ||
    mapping.operation.recipeId !== variant.recipeRef.recipeId ||
    canonicalJson(mapping.operation.compiledProps) !==
      canonicalJson(variant.recipeRef.compiledProps) ||
    mapping.operation.adapterId !== mapping.sourceAdapter ||
    mapping.operation.targetFile !== mapping.targetFile ||
    mapping.writeScopes.length === 0 ||
    !mapping.writeScopes.includes(mapping.targetFile) ||
    mapping.writesSource !== false ||
    mapping.sourceApplyAllowed !== false
  ) {
    throw new Error('component recipe source mapping does not match the pinned variant');
  }
}

export function approvalPinForComponentRecipeCandidate(
  candidate: ComponentRecipeSourceCandidate,
): ComponentRecipeApprovalPin {
  return {
    schemaVersion: COMPONENT_RECIPE_APPROVAL_PIN_VERSION,
    candidateId: candidate.id,
    candidateIdentityHash: candidate.candidateIdentityHash,
    writeScopeHash: candidate.writeScopeHash,
    recipeHash: candidate.recipeIdentity.recipeHash,
    manifestHash: candidate.recipeIdentity.manifestHash,
    sourceMappingRevision: candidate.sourceMappingRevision,
  };
}

export function isComponentRecipeApprovalPinCurrent(
  pin: ComponentRecipeApprovalPin,
  candidate: ComponentRecipeSourceCandidate,
): boolean {
  return (
    candidate.status === 'approval-required' &&
    pin.schemaVersion === COMPONENT_RECIPE_APPROVAL_PIN_VERSION &&
    pin.candidateId === candidate.id &&
    pin.candidateIdentityHash === candidate.candidateIdentityHash &&
    pin.writeScopeHash === candidate.writeScopeHash &&
    pin.recipeHash === candidate.recipeIdentity.recipeHash &&
    pin.manifestHash === candidate.recipeIdentity.manifestHash &&
    pin.sourceMappingRevision === candidate.sourceMappingRevision
  );
}

export function staleComponentRecipeSourceCandidate(
  candidate: ComponentRecipeSourceCandidate,
  staleReason: NonNullable<ComponentRecipeSourceCandidate['staleReason']>,
): ComponentRecipeSourceCandidate {
  return {
    ...candidate,
    status: 'stale',
    staleReason,
    sourceApplyAllowed: false,
    writesSource: false,
  };
}

function validateReceipt(input: {
  variant: ComponentRecipeVariant;
  previewCandidate: PreviewExecutableComponentRecipeCandidate;
  previewReceipt: PreviewComponentRecipeExecutionReceipt;
  placementIntent: PlacementIntent;
  placementProvenance: PlacementProvenance;
  dropTarget: PlacementDropTarget;
}) {
  const {
    variant,
    previewCandidate,
    previewReceipt,
    placementIntent,
    placementProvenance,
    dropTarget,
  } = input;
  if (
    previewReceipt.candidateId !== previewCandidate.candidateId ||
    previewReceipt.candidateHash !== previewCandidate.candidateHash ||
    previewReceipt.recipeId !== variant.recipeRef.recipeId ||
    previewReceipt.recipeRevision !== variant.recipeRef.recipeRevision ||
    previewReceipt.recipeHash !== variant.recipeRef.recipeHash ||
    previewReceipt.dataBindingRef !== variant.recipeRef.dataBinding.id ||
    previewReceipt.requiredCapability !== variant.recipeRef.placementCapability ||
    previewReceipt.zoneId !== dropTarget.zoneId ||
    previewReceipt.layoutContextRevision !== placementIntent.layoutContextRevision ||
    placementProvenance.candidate.id !== variant.id ||
    placementProvenance.dropTarget.zoneId !== dropTarget.zoneId ||
    placementProvenance.dropTarget.selector !== dropTarget.selector ||
    placementProvenance.placementIntent.layoutContextRevision !==
      placementIntent.layoutContextRevision ||
    placementProvenance.previewSemantics !== 'state-driven-recipe-preview' ||
    placementProvenance.disposition !== 'reversible-preview' ||
    previewReceipt.sourceApplyAllowed !== false ||
    previewReceipt.domMutationApplied !== false ||
    previewReceipt.atomic !== true ||
    !previewReceipt.rollbackSupported
  ) {
    throw new Error('component recipe preview receipt does not match the source candidate input');
  }
}

function canonicalJson(value: unknown): string {
  return JSON.stringify(sortJson(value));
}

function sortJson(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortJson);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, item]) => [key, sortJson(item)]),
    );
  }
  return value;
}
