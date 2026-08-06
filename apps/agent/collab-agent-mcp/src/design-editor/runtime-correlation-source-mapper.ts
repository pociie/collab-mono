import { createHash } from 'node:crypto';
import {
  COMPONENT_RECIPE_SOURCE_MAPPING_VERSION,
  type ComponentRecipePropSchema,
  type ComponentRecipePropValue,
  type ComponentRecipeRegistryManifest,
  type ComponentRecipeSourceMappingResult,
  type ComponentRecipeVariant,
} from './component-recipe-contracts.js';

export const RUNTIME_CORRELATION_SOURCE_MAPPER_ID =
  'agent-runtime-observer/runtime-correlation-source-mapper' as const;
export const RUNTIME_CORRELATION_SOURCE_MAPPING_REVISION =
  'agent-runtime-observer/runtime-correlation-source-mapping/v1' as const;
export const RUNTIME_CORRELATION_SOURCE_ADAPTER =
  'agent-runtime-observer/runtime-correlation-default-recipe/v1' as const;
export const RUNTIME_CORRELATION_SOURCE_TARGET =
  'apps/tools/agent-runtime-observer/src/components/analysis/runtime-correlation/runtimeCorrelationSourceDefault.ts' as const;

const EXPECTED_REGISTRY_ID = 'agent-runtime-observer/runtime-correlation-recipes';
const EXPECTED_TARGET_NODE_ID = 'runtime-static-correlation';
const EXPECTED_TARGET_SELECTOR = "[data-component='runtime-static-correlation']";
const EXPECTED_RENDERER_ID =
  'agent-runtime-observer/runtime-correlation-recipe-renderer/v1';
const EXPECTED_CAPABILITY = 'component-recipe:runtime-static-correlation';
const EXPECTED_DATA_BINDING =
  'agent-runtime-observer/runtime-correlation-read-model/v1';

export function mapRuntimeCorrelationRecipeSource(input: {
  variant: ComponentRecipeVariant;
  registry: ComponentRecipeRegistryManifest;
}): ComponentRecipeSourceMappingResult {
  const { variant, registry } = input;
  const recipe = registry.recipes.find(candidate => candidate.recipeId === variant.recipeRef.recipeId);
  if (
    variant.status === 'discarded' ||
    registry.registryId !== EXPECTED_REGISTRY_ID ||
    variant.recipeRef.registryId !== registry.registryId ||
    variant.recipeRef.registryVersion !== registry.registryVersion ||
    variant.recipeRef.manifestHash !== registry.manifestHash ||
    !recipe ||
    recipe.recipeRevision !== variant.recipeRef.recipeRevision ||
    recipe.recipeHash !== variant.recipeRef.recipeHash ||
    recipe.rendererId !== EXPECTED_RENDERER_ID ||
    variant.recipeRef.rendererId !== recipe.rendererId ||
    recipe.targetNodeId !== EXPECTED_TARGET_NODE_ID ||
    variant.targetNodeId !== recipe.targetNodeId ||
    recipe.targetSelector !== EXPECTED_TARGET_SELECTOR ||
    variant.targetSelector !== recipe.targetSelector ||
    recipe.placementCapability !== EXPECTED_CAPABILITY ||
    variant.recipeRef.placementCapability !== recipe.placementCapability ||
    recipe.dataBinding.id !== EXPECTED_DATA_BINDING ||
    variant.recipeRef.dataBinding.id !== recipe.dataBinding.id ||
    variant.recipeRef.dataBinding.schemaVersion !== recipe.dataBinding.schemaVersion ||
    variant.recipeRef.dataBinding.schemaHash !== recipe.dataBinding.schemaHash ||
    variant.previewDisposition !== 'reversible-preview' ||
    !variant.preservesRuntimeData ||
    variant.sourceApplyAllowed !== false
  ) {
    throw new Error('component recipe source mapping identity is stale or unsupported');
  }
  validateCompiledProps(recipe.props, variant.recipeRef.compiledProps);
  const operation = {
    kind: 'set-registered-component-recipe-default' as const,
    adapterId: RUNTIME_CORRELATION_SOURCE_ADAPTER,
    targetFile: RUNTIME_CORRELATION_SOURCE_TARGET,
    recipeId: recipe.recipeId,
    compiledProps: sortRecord(variant.recipeRef.compiledProps),
  };
  return {
    schemaVersion: COMPONENT_RECIPE_SOURCE_MAPPING_VERSION,
    mapperId: RUNTIME_CORRELATION_SOURCE_MAPPER_ID,
    sourceMappingRevision: RUNTIME_CORRELATION_SOURCE_MAPPING_REVISION,
    variantId: variant.id,
    registryId: registry.registryId,
    registryVersion: registry.registryVersion,
    manifestHash: registry.manifestHash,
    recipeId: recipe.recipeId,
    recipeRevision: recipe.recipeRevision,
    recipeHash: recipe.recipeHash,
    targetNodeId: recipe.targetNodeId,
    targetSelector: recipe.targetSelector,
    targetFile: RUNTIME_CORRELATION_SOURCE_TARGET,
    writeScopes: [RUNTIME_CORRELATION_SOURCE_TARGET],
    sourceAdapter: RUNTIME_CORRELATION_SOURCE_ADAPTER,
    operation,
    operationHash: fingerprintRuntimeCorrelationSourceOperation(operation),
    writesSource: false,
    sourceApplyAllowed: false,
  };
}

function validateCompiledProps(
  specs: readonly { id: string; schema: ComponentRecipePropSchema }[],
  compiledProps: Readonly<Record<string, ComponentRecipePropValue>>,
): void {
  const expected = specs.map(spec => spec.id).sort();
  const actual = Object.keys(compiledProps).sort();
  if (
    expected.length !== actual.length ||
    expected.some((key, index) => key !== actual[index])
  ) {
    throw new Error('component recipe source mapping props do not match the registry');
  }
  for (const spec of specs) {
    const value = compiledProps[spec.id];
    if (!propMatches(value, spec.schema)) {
      throw new Error(`component recipe source mapping prop is invalid: ${spec.id}`);
    }
  }
}

function propMatches(value: ComponentRecipePropValue | undefined, schema: ComponentRecipePropSchema) {
  if (schema.kind === 'enum') return schema.values.some(candidate => Object.is(candidate, value));
  if (schema.kind === 'boolean') return typeof value === 'boolean';
  if (typeof value !== 'number' || !Number.isFinite(value)) return false;
  if (value < schema.minimum || value > schema.maximum) return false;
  return schema.kind !== 'integer' || Number.isInteger(value);
}

function sortRecord(
  value: Readonly<Record<string, ComponentRecipePropValue>>,
): Readonly<Record<string, ComponentRecipePropValue>> {
  return Object.fromEntries(
    Object.entries(value).sort(([left], [right]) => left.localeCompare(right)),
  );
}

export function fingerprintRuntimeCorrelationSourceOperation(
  value: unknown,
): `sha256:${string}` {
  return `sha256:${createHash('sha256').update(JSON.stringify(sortJson(value))).digest('hex')}`;
}

function sortJson(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortJson);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, child]) => [key, sortJson(child)]),
    );
  }
  return value;
}
