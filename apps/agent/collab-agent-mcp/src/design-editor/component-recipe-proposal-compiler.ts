import { createHash } from 'node:crypto';
import {
  COMPONENT_RECIPE_PROPOSAL_VERSION,
  COMPONENT_RECIPE_REGISTRY_MANIFEST_VERSION,
  COMPONENT_RECIPE_SAFETY_PROFILE_VERSION,
  COMPONENT_RECIPE_VARIANT_VERSION,
  type ComponentRecipePropProposal,
  type ComponentRecipePropSchema,
  type ComponentRecipePropValue,
  type ComponentRecipeProviderPayload,
  type ComponentRecipeProviderProposal,
  type ComponentRecipeRegistryEntry,
  type ComponentRecipeRegistryManifest,
  type ComponentRecipeRegistryPin,
  type ComponentRecipeRegistryPinEntry,
  type ComponentRecipeSha256,
  type ComponentRecipeVariant,
  type ComponentRecipeVariantProvenance,
} from './component-recipe-contracts.js';

export function fingerprintComponentRecipeRegistryManifest(
  manifest: Omit<ComponentRecipeRegistryManifest, 'manifestHash'>,
): ComponentRecipeSha256 {
  const digest = createHash('sha256')
    .update(JSON.stringify(sortJson(manifest)))
    .digest('hex');
  return `sha256:${digest}`;
}

export type ComponentRecipeCompileBlockedCode =
  | 'malformed-provider-json'
  | 'proposal-schema-version-mismatch'
  | 'malformed-provider-payload'
  | 'no-proposals'
  | 'too-many-proposals'
  | 'malformed-provider-proposal'
  | 'unknown-direction'
  | 'unknown-recipe'
  | 'duplicate-proposal'
  | 'malformed-registry-manifest'
  | 'registry-id-mismatch'
  | 'stale-registry-version'
  | 'stale-registry-hash'
  | 'stale-recipe-revision'
  | 'stale-recipe-hash'
  | 'stale-renderer'
  | 'stale-target'
  | 'stale-placement-capability'
  | 'stale-data-binding'
  | 'invalid-recipe-props'
  | 'invalid-provenance';

export type ComponentRecipeCompileBlockedReason = {
  code: ComponentRecipeCompileBlockedCode;
  message: string;
  proposalIndex?: number;
  recipeId?: string;
  propId?: string;
};

export type ComponentRecipeRegistryValidation =
  | {
      valid: true;
      recipes: ReadonlyMap<string, ComponentRecipeRegistryEntry>;
    }
  | {
      valid: false;
      reason: ComponentRecipeCompileBlockedReason;
    };

export type CompileComponentRecipeProposalsInput = {
  payload: unknown;
  requestId: string;
  targetNodeId: string;
  targetSelector: string;
  allowedDirectionIds: readonly string[];
  allowedRecipeIds: readonly string[];
  registry: ComponentRecipeRegistryManifest;
  registryPin: ComponentRecipeRegistryPin;
  provenance: ComponentRecipeVariantProvenance;
  maxVariants: number;
  createdAt: string;
  variantIdPrefix: string;
};

export type CompileComponentRecipeProposalsResult =
  | {
      status: 'compiled';
      variants: readonly ComponentRecipeVariant[];
    }
  | {
      status: 'blocked';
      variants: readonly [];
      reason: ComponentRecipeCompileBlockedReason;
    };

export function compileComponentRecipeProposals(
  input: CompileComponentRecipeProposalsInput,
): CompileComponentRecipeProposalsResult {
  const registryValidation = validateComponentRecipeRegistryPin(input.registry, input.registryPin);
  if (!registryValidation.valid) {
    return blocked(registryValidation.reason);
  }
  if (!validProvenance(input.provenance)) {
    return blocked({
      code: 'invalid-provenance',
      message: 'Component recipe provenance is malformed.',
    });
  }
  if (!Number.isSafeInteger(input.maxVariants) || input.maxVariants < 1 || input.maxVariants > 12) {
    return blocked({
      code: 'too-many-proposals',
      message: 'Component recipe maxVariants must be an integer from 1 through 12.',
    });
  }

  const parsed = parsePayload(input.payload);
  if (!parsed.ok) return blocked(parsed.reason);
  if (parsed.payload.proposals.length > input.maxVariants) {
    return blocked({
      code: 'too-many-proposals',
      message: `Provider returned ${parsed.payload.proposals.length} proposals; maximum is ${input.maxVariants}.`,
    });
  }
  if (parsed.payload.proposals.length === 0) {
    return blocked({
      code: 'no-proposals',
      message: 'Provider returned no component recipe proposals.',
    });
  }

  const allowedDirections = new Set(input.allowedDirectionIds);
  const allowedRecipes = new Set(input.allowedRecipeIds);
  const proposalSignatures = new Set<string>();
  const variants: ComponentRecipeVariant[] = [];

  for (const [proposalIndex, proposal] of parsed.payload.proposals.entries()) {
    if (!allowedDirections.has(proposal.directionId)) {
      return blocked({
        code: 'unknown-direction',
        message: `Proposal ${proposalIndex + 1} did not use a supplied direction id.`,
        proposalIndex,
        recipeId: proposal.recipeId,
      });
    }
    if (!allowedRecipes.has(proposal.recipeId)) {
      return blocked({
        code: 'unknown-recipe',
        message: `Proposal ${proposalIndex + 1} did not use a supplied recipe id.`,
        proposalIndex,
        recipeId: proposal.recipeId,
      });
    }

    const recipe = registryValidation.recipes.get(proposal.recipeId);
    if (!recipe) {
      return blocked({
        code: 'unknown-recipe',
        message: `Recipe "${proposal.recipeId}" is not present in the pinned registry.`,
        proposalIndex,
        recipeId: proposal.recipeId,
      });
    }
    if (
      recipe.targetNodeId !== input.targetNodeId ||
      recipe.targetSelector !== input.targetSelector
    ) {
      return blocked({
        code: 'stale-target',
        message: `Recipe "${proposal.recipeId}" does not match the selected target snapshot.`,
        proposalIndex,
        recipeId: proposal.recipeId,
      });
    }

    const compiledProps = compileProps(recipe, proposal.propProposals);
    if (!compiledProps.ok) {
      return blocked({
        ...compiledProps.reason,
        proposalIndex,
        recipeId: proposal.recipeId,
      });
    }
    const signature = JSON.stringify([
      proposal.directionId,
      proposal.recipeId,
      Object.entries(compiledProps.props).sort(([left], [right]) => left.localeCompare(right)),
    ]);
    if (proposalSignatures.has(signature)) {
      return blocked({
        code: 'duplicate-proposal',
        message: `Proposal ${proposalIndex + 1} duplicates an earlier recipe selection.`,
        proposalIndex,
        recipeId: proposal.recipeId,
      });
    }
    proposalSignatures.add(signature);
    variants.push(
      componentRecipeVariant({
        input,
        proposal,
        proposalIndex,
        recipe,
        compiledProps: compiledProps.props,
      }),
    );
  }

  return { status: 'compiled', variants };
}

export function validateComponentRecipeRegistryPin(
  registry: ComponentRecipeRegistryManifest,
  pin: ComponentRecipeRegistryPin,
): ComponentRecipeRegistryValidation {
  if (!validRegistryManifest(registry) || !validRegistryPin(pin)) {
    return {
      valid: false,
      reason: {
        code: 'malformed-registry-manifest',
        message: 'Component recipe registry manifest or pin is malformed.',
      },
    };
  }
  if (registry.registryId !== pin.registryId) {
    return mismatch('registry-id-mismatch', 'Registry id does not match the frozen pin.');
  }
  if (registry.registryVersion !== pin.registryVersion) {
    return mismatch('stale-registry-version', 'Registry version changed after planning.');
  }
  if (registry.manifestHash !== pin.manifestHash) {
    return mismatch('stale-registry-hash', 'Registry manifest hash changed after planning.');
  }

  const recipes = new Map(registry.recipes.map(recipe => [recipe.recipeId, recipe]));
  if (recipes.size !== registry.recipes.length) {
    return mismatch(
      'malformed-registry-manifest',
      'Registry manifest contains duplicate recipe ids.',
    );
  }
  const pins = new Map(pin.recipes.map(recipe => [recipe.recipeId, recipe]));
  if (pins.size !== pin.recipes.length) {
    return mismatch('malformed-registry-manifest', 'Registry pin contains duplicate recipe ids.');
  }

  for (const pinEntry of pin.recipes) {
    const recipe = recipes.get(pinEntry.recipeId);
    if (!recipe) {
      return mismatch('unknown-recipe', `Pinned recipe "${pinEntry.recipeId}" is unavailable.`);
    }
    const stale = recipePinMismatch(recipe, pinEntry);
    if (stale) return { valid: false, reason: stale };
  }

  return {
    valid: true,
    recipes: new Map(pin.recipes.map(entry => [entry.recipeId, recipes.get(entry.recipeId)!])),
  };
}

function componentRecipeVariant(input: {
  input: CompileComponentRecipeProposalsInput;
  proposal: ComponentRecipeProviderProposal;
  proposalIndex: number;
  recipe: ComponentRecipeRegistryEntry;
  compiledProps: Readonly<Record<string, ComponentRecipePropValue>>;
}): ComponentRecipeVariant {
  const { proposal, proposalIndex, recipe } = input;
  return {
    schemaVersion: COMPONENT_RECIPE_VARIANT_VERSION,
    kind: 'component-recipe',
    id: `${input.input.variantIdPrefix}-${proposalIndex + 1}`,
    requestId: input.input.requestId,
    directionId: proposal.directionId,
    title: recipe.title,
    summary: recipe.description,
    targetNodeId: recipe.targetNodeId,
    targetSelector: recipe.targetSelector,
    recipeRef: {
      registryId: input.input.registry.registryId,
      registryVersion: input.input.registry.registryVersion,
      manifestHash: input.input.registry.manifestHash,
      recipeId: recipe.recipeId,
      recipeRevision: recipe.recipeRevision,
      recipeHash: recipe.recipeHash,
      rendererId: recipe.rendererId,
      placementCapability: recipe.placementCapability,
      dataBinding: { ...recipe.dataBinding },
      compiledProps: input.compiledProps,
      executableLeafIds: [...recipe.executableLeafIds],
      proposalOnlyLeafIds: [...recipe.proposalOnlyLeafIds],
    },
    previewDisposition: recipe.previewDisposition,
    status: 'generated',
    provenance: input.input.provenance,
    sourceApplyAllowed: false,
    approvalRequired: true,
    preservesRuntimeData: true,
    createdAt: input.input.createdAt,
    validation: {
      profileVersion: COMPONENT_RECIPE_SAFETY_PROFILE_VERSION,
      registryVersion: input.input.registry.registryVersion,
      manifestHash: input.input.registry.manifestHash,
      recipeId: recipe.recipeId,
      recipeRevision: recipe.recipeRevision,
      recipeHash: recipe.recipeHash,
      targetNodeId: recipe.targetNodeId,
      targetSelector: recipe.targetSelector,
      rendererId: recipe.rendererId,
      placementCapability: recipe.placementCapability,
      dataBindingId: recipe.dataBinding.id,
      dataBindingSchemaVersion: recipe.dataBinding.schemaVersion,
      dataBindingSchemaHash: recipe.dataBinding.schemaHash,
      propIds: recipe.props.map(prop => prop.id),
    },
  };
}

function compileProps(
  recipe: ComponentRecipeRegistryEntry,
  proposals: readonly ComponentRecipePropProposal[],
):
  | {
      ok: true;
      props: Readonly<Record<string, ComponentRecipePropValue>>;
    }
  | {
      ok: false;
      reason: ComponentRecipeCompileBlockedReason;
    } {
  const schemas = new Map(recipe.props.map(prop => [prop.id, prop.schema]));
  const values = new Map<string, ComponentRecipePropValue>();
  for (const proposal of proposals) {
    if (values.has(proposal.propId)) {
      return invalidProp('Recipe proposal contains a duplicate prop.', proposal.propId);
    }
    const schema = schemas.get(proposal.propId);
    if (!schema) {
      return invalidProp('Recipe proposal contains an unknown prop.', proposal.propId);
    }
    if (!propValueMatches(proposal.value, schema)) {
      return invalidProp(
        'Recipe proposal prop value does not match its pinned schema.',
        proposal.propId,
      );
    }
    values.set(proposal.propId, proposal.value);
  }
  const missing = recipe.props.find(prop => !values.has(prop.id));
  if (missing) {
    return invalidProp('Recipe proposal is missing a required prop.', missing.id);
  }
  return { ok: true, props: Object.fromEntries(values) };
}

function propValueMatches(value: ComponentRecipePropValue, schema: ComponentRecipePropSchema) {
  if (schema.kind === 'enum') {
    return schema.values.some(candidate => candidate === value);
  }
  if (schema.kind === 'boolean') return typeof value === 'boolean';
  if (typeof value !== 'number' || !Number.isFinite(value)) return false;
  if (value < schema.minimum || value > schema.maximum) return false;
  return schema.kind !== 'integer' || Number.isInteger(value);
}

function parsePayload(
  payload: unknown,
):
  | { ok: true; payload: ComponentRecipeProviderPayload }
  | { ok: false; reason: ComponentRecipeCompileBlockedReason } {
  let value = payload;
  if (typeof payload === 'string') {
    try {
      value = JSON.parse(payload);
    } catch {
      return {
        ok: false,
        reason: {
          code: 'malformed-provider-json',
          message: 'Provider response is not strict JSON.',
        },
      };
    }
  }
  if (!exactObject(value, ['schemaVersion', 'proposals'])) {
    return malformedPayload('Provider payload contains missing or unknown fields.');
  }
  if (value.schemaVersion !== COMPONENT_RECIPE_PROPOSAL_VERSION) {
    return {
      ok: false,
      reason: {
        code: 'proposal-schema-version-mismatch',
        message: 'Provider payload schema version is not supported.',
      },
    };
  }
  if (!Array.isArray(value.proposals)) {
    return malformedPayload('Provider proposals must be an array.');
  }
  for (const proposal of value.proposals) {
    if (!exactObject(proposal, ['directionId', 'recipeId', 'propProposals'])) {
      return malformedProposal('Provider proposal contains missing or unknown fields.');
    }
    if (
      !nonEmptyString(proposal.directionId) ||
      !nonEmptyString(proposal.recipeId) ||
      !Array.isArray(proposal.propProposals)
    ) {
      return malformedProposal('Provider proposal has invalid field types.');
    }
    for (const prop of proposal.propProposals) {
      if (
        !exactObject(prop, ['propId', 'value']) ||
        !nonEmptyString(prop.propId) ||
        !isPropValue(prop.value)
      ) {
        return malformedProposal('Provider prop proposal has invalid or unknown fields.');
      }
    }
  }
  return { ok: true, payload: value as ComponentRecipeProviderPayload };
}

function validRegistryManifest(value: ComponentRecipeRegistryManifest): boolean {
  return (
    exactObject(value, [
      'schemaVersion',
      'registryId',
      'registryVersion',
      'manifestHash',
      'recipes',
    ]) &&
    value.schemaVersion === COMPONENT_RECIPE_REGISTRY_MANIFEST_VERSION &&
    nonEmptyString(value.registryId) &&
    nonEmptyString(value.registryVersion) &&
    hash(value.manifestHash) &&
    Array.isArray(value.recipes) &&
    value.recipes.every(validRegistryRecipe)
  );
}

function validRegistryRecipe(value: unknown): value is ComponentRecipeRegistryEntry {
  if (
    !exactObject(value, [
      'recipeId',
      'title',
      'description',
      'recipeRevision',
      'recipeHash',
      'rendererId',
      'targetNodeId',
      'targetSelector',
      'placementCapability',
      'previewDisposition',
      'dataBinding',
      'props',
      'executableLeafIds',
      'proposalOnlyLeafIds',
    ])
  ) {
    return false;
  }
  if (
    !nonEmptyString(value.recipeId) ||
    !nonEmptyString(value.title) ||
    typeof value.description !== 'string' ||
    !positiveRevision(value.recipeRevision) ||
    !hash(value.recipeHash) ||
    !nonEmptyString(value.rendererId) ||
    !nonEmptyString(value.targetNodeId) ||
    !nonEmptyString(value.targetSelector) ||
    !nonEmptyString(value.placementCapability) ||
    (value.previewDisposition !== 'reversible-preview' &&
      value.previewDisposition !== 'proposal-only') ||
    !validDataBinding(value.dataBinding) ||
    !Array.isArray(value.props) ||
    !value.props.every(validRegistryProp) ||
    new Set(value.props.map(prop => prop.id)).size !== value.props.length ||
    !stringArray(value.executableLeafIds) ||
    !stringArray(value.proposalOnlyLeafIds)
  ) {
    return false;
  }
  const executable = new Set(value.executableLeafIds);
  if (!value.proposalOnlyLeafIds.every(leafId => !executable.has(leafId))) return false;
  if (value.previewDisposition === 'reversible-preview') {
    return value.executableLeafIds.length > 0 && value.proposalOnlyLeafIds.length === 0;
  }
  return value.proposalOnlyLeafIds.length > 0;
}

function validRegistryProp(value: unknown): value is ComponentRecipeRegistryEntry['props'][number] {
  if (!exactObject(value, ['id', 'label', 'schema'])) return false;
  if (!nonEmptyString(value.id) || !nonEmptyString(value.label) || !exactRecord(value.schema)) {
    return false;
  }
  if (value.schema.kind === 'enum') {
    return (
      exactObject(value.schema, ['kind', 'values']) &&
      Array.isArray(value.schema.values) &&
      value.schema.values.length > 0 &&
      value.schema.values.every(isPropValue)
    );
  }
  if (value.schema.kind === 'boolean') return exactObject(value.schema, ['kind']);
  if (value.schema.kind !== 'number' && value.schema.kind !== 'integer') return false;
  return (
    exactObject(value.schema, ['kind', 'minimum', 'maximum']) &&
    typeof value.schema.minimum === 'number' &&
    Number.isFinite(value.schema.minimum) &&
    typeof value.schema.maximum === 'number' &&
    Number.isFinite(value.schema.maximum) &&
    value.schema.minimum <= value.schema.maximum
  );
}

function validRegistryPin(value: ComponentRecipeRegistryPin): boolean {
  return (
    exactObject(value, ['registryId', 'registryVersion', 'manifestHash', 'recipes']) &&
    nonEmptyString(value.registryId) &&
    nonEmptyString(value.registryVersion) &&
    hash(value.manifestHash) &&
    Array.isArray(value.recipes) &&
    value.recipes.every(validPinEntry)
  );
}

function validPinEntry(value: unknown): value is ComponentRecipeRegistryPinEntry {
  return (
    exactObject(value, [
      'recipeId',
      'recipeRevision',
      'recipeHash',
      'rendererId',
      'targetNodeId',
      'targetSelector',
      'placementCapability',
      'dataBinding',
    ]) &&
    nonEmptyString(value.recipeId) &&
    positiveRevision(value.recipeRevision) &&
    hash(value.recipeHash) &&
    nonEmptyString(value.rendererId) &&
    nonEmptyString(value.targetNodeId) &&
    nonEmptyString(value.targetSelector) &&
    nonEmptyString(value.placementCapability) &&
    validDataBinding(value.dataBinding)
  );
}

function validDataBinding(value: unknown): boolean {
  return (
    exactObject(value, ['id', 'schemaVersion', 'schemaHash']) &&
    nonEmptyString(value.id) &&
    nonEmptyString(value.schemaVersion) &&
    hash(value.schemaHash)
  );
}

function recipePinMismatch(
  recipe: ComponentRecipeRegistryEntry,
  pin: ComponentRecipeRegistryPinEntry,
): ComponentRecipeCompileBlockedReason | undefined {
  const base = { recipeId: recipe.recipeId };
  if (recipe.recipeRevision !== pin.recipeRevision) {
    return { ...base, code: 'stale-recipe-revision', message: 'Recipe revision changed.' };
  }
  if (recipe.recipeHash !== pin.recipeHash) {
    return { ...base, code: 'stale-recipe-hash', message: 'Recipe hash changed.' };
  }
  if (recipe.rendererId !== pin.rendererId) {
    return { ...base, code: 'stale-renderer', message: 'Recipe renderer changed.' };
  }
  if (recipe.targetNodeId !== pin.targetNodeId || recipe.targetSelector !== pin.targetSelector) {
    return { ...base, code: 'stale-target', message: 'Recipe target changed.' };
  }
  if (recipe.placementCapability !== pin.placementCapability) {
    return {
      ...base,
      code: 'stale-placement-capability',
      message: 'Recipe placement capability changed.',
    };
  }
  if (
    recipe.dataBinding.id !== pin.dataBinding.id ||
    recipe.dataBinding.schemaVersion !== pin.dataBinding.schemaVersion ||
    recipe.dataBinding.schemaHash !== pin.dataBinding.schemaHash
  ) {
    return { ...base, code: 'stale-data-binding', message: 'Recipe data binding changed.' };
  }
  return undefined;
}

function validProvenance(value: ComponentRecipeVariantProvenance): boolean {
  if (exactObject(value, ['kind']) && value.kind === 'direct') return true;
  return (
    exactObject(value, [
      'kind',
      'conceptSetId',
      'conceptSetRevision',
      'imageConceptId',
      'imageContentHash',
    ]) &&
    value.kind === 'image-reference-conversion' &&
    nonEmptyString(value.conceptSetId) &&
    Number.isSafeInteger(value.conceptSetRevision) &&
    value.conceptSetRevision >= 0 &&
    nonEmptyString(value.imageConceptId) &&
    hash(value.imageContentHash)
  );
}

function exactObject(value: unknown, keys: readonly string[]): value is Record<string, unknown> {
  if (!exactRecord(value)) return false;
  const actual = Object.keys(value).sort();
  const expected = [...keys].sort();
  return actual.length === expected.length && actual.every((key, index) => key === expected[index]);
}

function exactRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function stringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) && value.every(nonEmptyString) && new Set(value).size === value.length
  );
}

function nonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function positiveRevision(value: unknown): value is number {
  return Number.isSafeInteger(value) && Number(value) > 0;
}

function hash(value: unknown): value is string {
  return typeof value === 'string' && /^sha256:[a-f0-9]{64}$/u.test(value);
}

function isPropValue(value: unknown): value is ComponentRecipePropValue {
  return (
    typeof value === 'string' ||
    typeof value === 'boolean' ||
    (typeof value === 'number' && Number.isFinite(value))
  );
}

function mismatch(
  code: ComponentRecipeCompileBlockedCode,
  message: string,
): ComponentRecipeRegistryValidation {
  return { valid: false, reason: { code, message } };
}

function invalidProp(
  message: string,
  propId: string,
): {
  ok: false;
  reason: ComponentRecipeCompileBlockedReason;
} {
  return {
    ok: false,
    reason: { code: 'invalid-recipe-props', message, propId },
  };
}

function malformedPayload(message: string) {
  return {
    ok: false as const,
    reason: { code: 'malformed-provider-payload' as const, message },
  };
}

function malformedProposal(message: string) {
  return {
    ok: false as const,
    reason: { code: 'malformed-provider-proposal' as const, message },
  };
}

function blocked(
  reason: ComponentRecipeCompileBlockedReason,
): CompileComponentRecipeProposalsResult {
  return { status: 'blocked', variants: [], reason };
}

function sortJson(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortJson);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, child]) => [key, sortJson(child)]),
  );
}
