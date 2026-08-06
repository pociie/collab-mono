export const COMPONENT_RECIPE_REGISTRY_MANIFEST_VERSION =
  'design-editor/component-recipe-registry-manifest/v1' as const;
export const COMPONENT_RECIPE_PROPOSAL_VERSION =
  'design-editor/component-recipe-proposal/v1' as const;
export const COMPONENT_RECIPE_VARIANT_VERSION =
  'design-editor/component-recipe-variant/v1' as const;
export const COMPONENT_RECIPE_SAFETY_PROFILE_VERSION =
  'design-editor/component-recipe-safety/v1' as const;
export const COMPONENT_RECIPE_VARIANT_ARTIFACT_VERSION =
  'design-editor/component-recipe-variants/v1' as const;
export const COMPONENT_RECIPE_REGISTRY_PUBLICATION_VERSION =
  'design-editor/component-recipe-registry-publication/v1' as const;
export const COMPONENT_RECIPE_SOURCE_MAPPING_VERSION =
  'design-editor/component-recipe-source-mapping/v1' as const;

export type ComponentRecipeSha256 = `sha256:${string}`;

export type ComponentRecipePropValue = string | number | boolean;

export type ComponentRecipePropSchema =
  | {
      kind: 'enum';
      values: readonly ComponentRecipePropValue[];
    }
  | {
      kind: 'number';
      minimum: number;
      maximum: number;
    }
  | {
      kind: 'integer';
      minimum: number;
      maximum: number;
    }
  | {
      kind: 'boolean';
    };

export type ComponentRecipeRegistryProp = {
  id: string;
  label: string;
  schema: ComponentRecipePropSchema;
};

export type ComponentRecipeDataBindingRef = {
  id: string;
  schemaVersion: string;
  schemaHash: ComponentRecipeSha256;
};

export type ComponentRecipeRegistryEntry = {
  recipeId: string;
  title: string;
  description: string;
  recipeRevision: number;
  recipeHash: ComponentRecipeSha256;
  rendererId: string;
  targetNodeId: string;
  targetSelector: string;
  placementCapability: string;
  previewDisposition: 'reversible-preview' | 'proposal-only';
  dataBinding: ComponentRecipeDataBindingRef;
  props: readonly ComponentRecipeRegistryProp[];
  executableLeafIds: readonly string[];
  proposalOnlyLeafIds: readonly string[];
};

/**
 * Read-only projection supplied by the concrete host registry.
 *
 * This contract deliberately contains no graph nodes or renderer code. The MCP
 * compiler selects from the projection; it does not duplicate graph recipes.
 */
export type ComponentRecipeRegistryManifest = {
  schemaVersion: typeof COMPONENT_RECIPE_REGISTRY_MANIFEST_VERSION;
  registryId: string;
  registryVersion: string;
  manifestHash: ComponentRecipeSha256;
  recipes: readonly ComponentRecipeRegistryEntry[];
};

export type ComponentRecipeRegistryPinEntry = {
  recipeId: string;
  recipeRevision: number;
  recipeHash: ComponentRecipeSha256;
  rendererId: string;
  targetNodeId: string;
  targetSelector: string;
  placementCapability: string;
  dataBinding: ComponentRecipeDataBindingRef;
};

export type ComponentRecipeRegistryPin = {
  registryId: string;
  registryVersion: string;
  manifestHash: ComponentRecipeSha256;
  recipes: readonly ComponentRecipeRegistryPinEntry[];
};

export type ComponentRecipeRegistryPublicationArtifact = {
  schemaVersion: typeof COMPONENT_RECIPE_REGISTRY_PUBLICATION_VERSION;
  appId: string;
  runId: string;
  revision: number;
  generatedAt: string;
  manifest: ComponentRecipeRegistryManifest | null;
  idempotencyRecords: Array<{
    key: string;
    fingerprint: string;
    createdAt: string;
  }>;
  sourceApplyAllowed: false;
  notes: string[];
};

export type PublishComponentRecipeRegistryManifestInput = {
  manifest: ComponentRecipeRegistryManifest;
  expectedRevision?: number;
  idempotencyKey: string;
  notes?: string;
};

export type ComponentRecipeRegistryPublicationResult = {
  status: 'committed' | 'replayed';
  revision: number;
  manifest: ComponentRecipeRegistryManifest;
  sourceApplyAllowed: false;
};

export type ComponentRecipePropProposal = {
  propId: string;
  value: ComponentRecipePropValue;
};

export type ComponentRecipeProviderProposal = {
  directionId: string;
  recipeId: string;
  propProposals: ComponentRecipePropProposal[];
};

export type ComponentRecipeProviderPayload = {
  schemaVersion: typeof COMPONENT_RECIPE_PROPOSAL_VERSION;
  proposals: ComponentRecipeProviderProposal[];
};

export type ComponentRecipeVariantProvenance =
  | {
      kind: 'direct';
    }
  | {
      kind: 'image-reference-conversion';
      conceptSetId: string;
      conceptSetRevision: number;
      imageConceptId: string;
      imageContentHash: ComponentRecipeSha256;
    };

export type ComponentRecipeVariant = {
  schemaVersion: typeof COMPONENT_RECIPE_VARIANT_VERSION;
  kind: 'component-recipe';
  id: string;
  requestId: string;
  directionId: string;
  title: string;
  summary: string;
  targetNodeId: string;
  targetSelector: string;
  recipeRef: {
    registryId: string;
    registryVersion: string;
    manifestHash: ComponentRecipeSha256;
    recipeId: string;
    recipeRevision: number;
    recipeHash: ComponentRecipeSha256;
    rendererId: string;
    placementCapability: string;
    dataBinding: ComponentRecipeDataBindingRef;
    compiledProps: Readonly<Record<string, ComponentRecipePropValue>>;
    executableLeafIds: readonly string[];
    proposalOnlyLeafIds: readonly string[];
  };
  previewDisposition: 'reversible-preview' | 'proposal-only';
  status: 'generated' | 'previewed' | 'selected' | 'discarded';
  provenance: ComponentRecipeVariantProvenance;
  sourceApplyAllowed: false;
  approvalRequired: true;
  preservesRuntimeData: true;
  createdAt: string;
  validation: {
    profileVersion: typeof COMPONENT_RECIPE_SAFETY_PROFILE_VERSION;
    registryVersion: string;
    manifestHash: ComponentRecipeSha256;
    recipeId: string;
    recipeRevision: number;
    recipeHash: ComponentRecipeSha256;
    targetNodeId: string;
    targetSelector: string;
    rendererId: string;
    placementCapability: string;
    dataBindingId: string;
    dataBindingSchemaVersion: string;
    dataBindingSchemaHash: string;
    propIds: readonly string[];
  };
};

export type ComponentRecipeSourceMappingOperation = {
  kind: 'set-registered-component-recipe-default';
  adapterId: string;
  targetFile: string;
  recipeId: string;
  compiledProps: Readonly<Record<string, ComponentRecipePropValue>>;
};

export type ComponentRecipeSourceMappingResult = {
  schemaVersion: typeof COMPONENT_RECIPE_SOURCE_MAPPING_VERSION;
  mapperId: string;
  sourceMappingRevision: string;
  variantId: string;
  registryId: string;
  registryVersion: string;
  manifestHash: ComponentRecipeSha256;
  recipeId: string;
  recipeRevision: number;
  recipeHash: ComponentRecipeSha256;
  targetNodeId: string;
  targetSelector: string;
  targetFile: string;
  writeScopes: string[];
  sourceAdapter: string;
  operation: ComponentRecipeSourceMappingOperation;
  operationHash: ComponentRecipeSha256;
  writesSource: false;
  sourceApplyAllowed: false;
};

export type MapComponentRecipeSourceInput = {
  variantId: string;
};

export type ComponentRecipeVariantIdempotencyRecord = {
  key: string;
  fingerprint: string;
  operation: 'generate-direct' | 'convert-image-reference' | 'select' | 'discard';
  variantIds: readonly string[];
  createdAt: string;
};

export type ComponentRecipeVariantArtifact = {
  schemaVersion: typeof COMPONENT_RECIPE_VARIANT_ARTIFACT_VERSION;
  appId: string;
  runId: string;
  revision: number;
  generatedAt: string;
  variants: ComponentRecipeVariant[];
  idempotencyRecords: ComponentRecipeVariantIdempotencyRecord[];
  sourceApplyAllowed: false;
  notes: string[];
};

export type ComponentRecipeRegistryAvailability = {
  status: 'available' | 'unavailable';
  registryId?: string;
  registryVersion?: string;
  manifestHash?: string;
  reason?: string;
};

export type ComponentRecipeVariantSummary = {
  revision: number;
  variantCount: number;
  variants: ComponentRecipeVariant[];
  sourceApplyAllowed: false;
  registryAvailability: ComponentRecipeRegistryAvailability;
  notes: string[];
};

export type ComponentRecipeVariantCommandResult = {
  status: 'committed' | 'replayed';
  operation: 'generate-direct' | 'convert-image-reference' | 'select' | 'discard';
  revision: number;
  variants: ComponentRecipeVariant[];
  sourceApplyAllowed: false;
};

export type GenerateComponentRecipeVariantsInput = {
  requestId: string;
  allowedRecipeIds?: readonly string[];
  expectedRevision?: number;
  idempotencyKey: string;
  notes?: string;
};

export type ConvertImageReferenceToRecipeInput = {
  conceptSetId: string;
  conceptSetRevision: number;
  imageConceptId: string;
  imageContentHash: string;
  allowedRecipeIds?: readonly string[];
  expectedRevision?: number;
  idempotencyKey: string;
  notes?: string;
};

export type DiscardComponentRecipeVariantInput = {
  variantId: string;
  expectedRevision?: number;
  idempotencyKey: string;
  notes?: string;
};

export type SelectComponentRecipeVariantInput = {
  variantId: string;
  expectedRevision?: number;
  idempotencyKey: string;
  notes?: string;
};
