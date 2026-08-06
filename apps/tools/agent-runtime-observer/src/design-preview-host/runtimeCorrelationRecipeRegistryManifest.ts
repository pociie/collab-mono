import {
  canonicalFingerprint,
  type CanonicalSha256,
} from '../components/analysis/runtime-correlation/canonicalFingerprint';
import {
  RUNTIME_CORRELATION_RECIPE_REGISTRY_REVISION,
  RUNTIME_CORRELATION_RECIPE_TARGET,
  runtimeCorrelationRecipeDefinitions,
  type RuntimeCorrelationRecipeDefinition,
  type RuntimeCorrelationRecipePropValue,
} from '../components/analysis/runtime-correlation/runtimeCorrelationRecipeRegistry';
import {
  RUNTIME_CORRELATION_DATA_BINDING_REF,
  RUNTIME_CORRELATION_READ_MODEL_REVISION,
  RUNTIME_CORRELATION_READ_MODEL_SCHEMA,
} from '../components/analysis/runtime-correlation/runtimeCorrelationReadModel';

export const DESIGN_EDITOR_COMPONENT_RECIPE_REGISTRY_MANIFEST_SCHEMA =
  'design-editor/component-recipe-registry-manifest/v1' as const;
export const RUNTIME_CORRELATION_RECIPE_REGISTRY_ID =
  'agent-runtime-observer/runtime-correlation-recipes' as const;
export const RUNTIME_CORRELATION_RECIPE_RENDERER_ID =
  'agent-runtime-observer/runtime-correlation-recipe-renderer/v1' as const;
export const RUNTIME_CORRELATION_RECIPE_TARGET_SELECTOR =
  "[data-component='runtime-static-correlation']" as const;

export type RuntimeCorrelationRecipeRegistryManifest = {
  schemaVersion: typeof DESIGN_EDITOR_COMPONENT_RECIPE_REGISTRY_MANIFEST_SCHEMA;
  registryId: typeof RUNTIME_CORRELATION_RECIPE_REGISTRY_ID;
  registryVersion: `${typeof RUNTIME_CORRELATION_RECIPE_REGISTRY_REVISION}`;
  manifestHash: CanonicalSha256;
  recipes: readonly RuntimeCorrelationRecipeRegistryEntry[];
};

export type RuntimeCorrelationRecipeRegistryEntry = {
  recipeId: string;
  title: string;
  description: string;
  recipeRevision: number;
  recipeHash: CanonicalSha256;
  rendererId: typeof RUNTIME_CORRELATION_RECIPE_RENDERER_ID;
  targetNodeId: typeof RUNTIME_CORRELATION_RECIPE_TARGET;
  targetSelector: typeof RUNTIME_CORRELATION_RECIPE_TARGET_SELECTOR;
  placementCapability: string;
  previewDisposition: 'reversible-preview';
  dataBinding: {
    id: typeof RUNTIME_CORRELATION_DATA_BINDING_REF;
    schemaVersion: typeof RUNTIME_CORRELATION_READ_MODEL_SCHEMA;
    schemaHash: CanonicalSha256;
  };
  props: readonly {
    id: string;
    label: string;
    schema: {
      kind: 'enum';
      values: readonly RuntimeCorrelationRecipePropValue[];
    };
  }[];
  executableLeafIds: readonly string[];
  proposalOnlyLeafIds: readonly [];
};

export const RUNTIME_CORRELATION_DATA_BINDING_SCHEMA_PROJECTION = deepFreeze({
  schemaVersion: RUNTIME_CORRELATION_READ_MODEL_SCHEMA,
  schemaRevision: RUNTIME_CORRELATION_READ_MODEL_REVISION,
  dataBindingRef: RUNTIME_CORRELATION_DATA_BINDING_REF,
  kind: 'closed-canonical-read-model',
  additionalProperties: false,
  requiredFields: [
    'schemaVersion',
    'schemaRevision',
    'dataBindingRef',
    'contentHash',
    'filteredCount',
    'visibleCount',
    'visibleModuleIds',
    'accessibleLabelsHash',
    'points',
    'insights',
  ],
  optionalFields: ['selectedModuleId', 'tooltip', 'emptyState'],
  pointSchema: {
    additionalProperties: false,
    requiredFields: [
      'id',
      'name',
      'tone',
      'priorityScore',
      'instability',
      'hotspot',
      'fanOut',
      'architectureDebtSignal',
      'hasCycle',
      'testRatio',
      'x',
      'y',
      'radius',
      'selected',
      'ariaLabel',
      'correlationStrength',
      'moduleRiskLabel',
    ],
    optionalFields: ['selectedLabel'],
  },
  integrityFields: ['contentHash', 'accessibleLabelsHash', 'visibleCount', 'visibleModuleIds'],
});

export const RUNTIME_CORRELATION_DATA_BINDING_SCHEMA_HASH = canonicalFingerprint(
  RUNTIME_CORRELATION_DATA_BINDING_SCHEMA_PROJECTION,
);

export const RUNTIME_CORRELATION_RECIPE_REGISTRY_MANIFEST =
  createRuntimeCorrelationRecipeRegistryManifest();

export function createRuntimeCorrelationRecipeRegistryManifest(): RuntimeCorrelationRecipeRegistryManifest {
  const unsigned = {
    schemaVersion: DESIGN_EDITOR_COMPONENT_RECIPE_REGISTRY_MANIFEST_SCHEMA,
    registryId: RUNTIME_CORRELATION_RECIPE_REGISTRY_ID,
    registryVersion: `${RUNTIME_CORRELATION_RECIPE_REGISTRY_REVISION}` as const,
    recipes: runtimeCorrelationRecipeDefinitions().map(projectRecipe),
  };
  return deepFreeze({
    ...unsigned,
    manifestHash: canonicalFingerprint(unsigned),
  });
}

function projectRecipe(
  definition: RuntimeCorrelationRecipeDefinition,
): RuntimeCorrelationRecipeRegistryEntry {
  const executableLeafIds = definition.graph.nodes
    .filter(node => node.kind === 'approved-react-renderer' && !node.proposalOnly)
    .map(node => node.id);
  return {
    recipeId: definition.recipeId,
    title: definition.label,
    description: recipeDescription(definition),
    recipeRevision: definition.recipeRevision,
    recipeHash: definition.definitionHash,
    rendererId: RUNTIME_CORRELATION_RECIPE_RENDERER_ID,
    targetNodeId: definition.targetNodeId,
    targetSelector: RUNTIME_CORRELATION_RECIPE_TARGET_SELECTOR,
    placementCapability: definition.requiredCapability,
    previewDisposition: 'reversible-preview',
    dataBinding: {
      id: RUNTIME_CORRELATION_DATA_BINDING_REF,
      schemaVersion: RUNTIME_CORRELATION_READ_MODEL_SCHEMA,
      schemaHash: RUNTIME_CORRELATION_DATA_BINDING_SCHEMA_HASH,
    },
    props: Object.entries(definition.propSchema.properties)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([id, prop]) => ({
        id,
        label: propLabel(id),
        schema: {
          kind: 'enum' as const,
          values: [...prop.values],
        },
      })),
    executableLeafIds,
    proposalOnlyLeafIds: [],
  };
}

function recipeDescription(definition: RuntimeCorrelationRecipeDefinition) {
  const descriptions: Record<RuntimeCorrelationRecipeDefinition['recipeId'], string> = {
    'agent-runtime-observer/runtime-correlation/scatter/v1':
      'Compare runtime priority and static instability as selectable points.',
    'agent-runtime-observer/runtime-correlation/bubble/v1':
      'Encode a registered magnitude signal in selectable bubble size.',
    'agent-runtime-observer/runtime-correlation/heatmap/v1':
      'Summarize registered correlation density in selectable heatmap cells.',
    'agent-runtime-observer/runtime-correlation/small-multiples/v1':
      'Facet the same registered modules into comparable small-multiple views.',
    'agent-runtime-observer/runtime-correlation/table-hybrid/v1':
      'Combine registered correlation values with an accessible comparison table.',
  };
  return descriptions[definition.recipeId];
}

function propLabel(id: string) {
  return id.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/^./, value => value.toUpperCase());
}

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const nested of Object.values(value as Record<string, unknown>)) {
      deepFreeze(nested);
    }
  }
  return value;
}
