import { canonicalFingerprint, type CanonicalSha256 } from './canonicalFingerprint';
import { RUNTIME_CORRELATION_DATA_BINDING_REF } from './runtimeCorrelationReadModel';

export const RUNTIME_CORRELATION_RECIPE_REGISTRY_SCHEMA =
  'agent-runtime-observer/runtime-correlation-recipe-registry/v1' as const;
export const RUNTIME_CORRELATION_RECIPE_REGISTRY_REVISION = 2 as const;
export const RUNTIME_CORRELATION_RECIPE_TARGET = 'runtime-static-correlation' as const;
export const RUNTIME_CORRELATION_RECIPE_CAPABILITY =
  'component-recipe:runtime-static-correlation' as const;

export const RUNTIME_CORRELATION_RECIPE_IDS = {
  scatter: 'agent-runtime-observer/runtime-correlation/scatter/v1',
  bubble: 'agent-runtime-observer/runtime-correlation/bubble/v1',
  heatmap: 'agent-runtime-observer/runtime-correlation/heatmap/v1',
  smallMultiples: 'agent-runtime-observer/runtime-correlation/small-multiples/v1',
  tableHybrid: 'agent-runtime-observer/runtime-correlation/table-hybrid/v1',
} as const;

export type RuntimeCorrelationRecipeId =
  (typeof RUNTIME_CORRELATION_RECIPE_IDS)[keyof typeof RUNTIME_CORRELATION_RECIPE_IDS];

export type RuntimeCorrelationRecipeNodeKind = 'runtime-data-binding' | 'approved-react-renderer';

export type RuntimeCorrelationRecipePropValue = string | number | boolean;

export type RuntimeCorrelationRecipePropSpec = {
  kind: 'enum';
  values: readonly RuntimeCorrelationRecipePropValue[];
  defaultValue: RuntimeCorrelationRecipePropValue;
};

export type RuntimeCorrelationRecipePropSchema = {
  additionalProperties: false;
  properties: Readonly<Record<string, RuntimeCorrelationRecipePropSpec>>;
};

export type RuntimeCorrelationRecipeGraphNode = {
  id: string;
  kind: RuntimeCorrelationRecipeNodeKind;
  dependsOn: readonly string[];
  proposalOnly: boolean;
};

export type RuntimeCorrelationRecipeDefinition = {
  schemaVersion: typeof RUNTIME_CORRELATION_RECIPE_REGISTRY_SCHEMA;
  registryRevision: typeof RUNTIME_CORRELATION_RECIPE_REGISTRY_REVISION;
  recipeId: RuntimeCorrelationRecipeId;
  recipeRevision: 2;
  definitionHash: CanonicalSha256;
  label: string;
  targetNodeId: typeof RUNTIME_CORRELATION_RECIPE_TARGET;
  requiredCapability: typeof RUNTIME_CORRELATION_RECIPE_CAPABILITY;
  dataBindingRef: typeof RUNTIME_CORRELATION_DATA_BINDING_REF;
  allowedTargetKinds: readonly ['component'];
  allowedModes: readonly ['replace'];
  executionPolicy: 'state-driven-preview';
  sourceApplyAllowed: false;
  runtimeDataPolicy: 'preserve-visible-items-labels-counts-and-accessible-names';
  propSchema: RuntimeCorrelationRecipePropSchema;
  graph: {
    allowedNodeKinds: readonly RuntimeCorrelationRecipeNodeKind[];
    nodes: readonly RuntimeCorrelationRecipeGraphNode[];
    dependencyOrder: readonly string[];
    rollbackOrder: readonly string[];
  };
};

export type RuntimeCorrelationRecipeRegistryValidation = {
  valid: boolean;
  errors: string[];
};

export type RuntimeCorrelationRecipeRegistryManifest = {
  schemaVersion: typeof RUNTIME_CORRELATION_RECIPE_REGISTRY_SCHEMA;
  registryRevision: typeof RUNTIME_CORRELATION_RECIPE_REGISTRY_REVISION;
  targetNodeId: typeof RUNTIME_CORRELATION_RECIPE_TARGET;
  requiredCapability: typeof RUNTIME_CORRELATION_RECIPE_CAPABILITY;
  dataBindingRef: typeof RUNTIME_CORRELATION_DATA_BINDING_REF;
  recipes: readonly {
    recipeId: RuntimeCorrelationRecipeId;
    recipeRevision: 2;
    definitionHash: CanonicalSha256;
  }[];
  manifestHash: CanonicalSha256;
};

export type NormalizeRuntimeCorrelationRecipePropsResult =
  | {
      status: 'normalized';
      props: Readonly<Record<string, RuntimeCorrelationRecipePropValue>>;
    }
  | {
      status: 'blocked';
      reason: string;
    };

const ALLOWED_NODE_KINDS = [
  'runtime-data-binding',
  'approved-react-renderer',
] as const satisfies readonly RuntimeCorrelationRecipeNodeKind[];

const definitions = [
  createDefinition({
    recipeId: RUNTIME_CORRELATION_RECIPE_IDS.scatter,
    label: 'Scatter correlation',
    propSchema: closedProps({
      annotationMode: enumProp(['selected', 'risk-overlap', 'none'], 'selected'),
    }),
  }),
  createDefinition({
    recipeId: RUNTIME_CORRELATION_RECIPE_IDS.bubble,
    label: 'Bubble magnitude correlation',
    propSchema: closedProps({
      magnitude: enumProp(
        ['hotspot', 'fanOut', 'architectureDebtSignal'],
        'architectureDebtSignal',
      ),
    }),
  }),
  createDefinition({
    recipeId: RUNTIME_CORRELATION_RECIPE_IDS.heatmap,
    label: 'Correlation density heatmap',
    propSchema: closedProps({
      binCount: enumProp([3, 4, 5], 4),
      cellSummary: enumProp(['count', 'max-risk'], 'count'),
    }),
  }),
  createDefinition({
    recipeId: RUNTIME_CORRELATION_RECIPE_IDS.smallMultiples,
    label: 'Correlation small multiples',
    propSchema: closedProps({
      facet: enumProp(['tone', 'cycle', 'test-coverage'], 'tone'),
    }),
  }),
  createDefinition({
    recipeId: RUNTIME_CORRELATION_RECIPE_IDS.tableHybrid,
    label: 'Correlation table hybrid',
    propSchema: closedProps({
      emphasis: enumProp(['correlation', 'priority', 'architectureDebtSignal'], 'correlation'),
    }),
  }),
] satisfies RuntimeCorrelationRecipeDefinition[];

const registryValidation = validateRuntimeCorrelationRecipeRegistry(definitions);
if (!registryValidation.valid) {
  throw new Error(
    `Invalid runtime correlation recipe registry: ${registryValidation.errors.join('; ')}`,
  );
}

const RUNTIME_CORRELATION_RECIPE_REGISTRY = deepFreeze(definitions);
const manifestUnsigned = {
  schemaVersion: RUNTIME_CORRELATION_RECIPE_REGISTRY_SCHEMA,
  registryRevision: RUNTIME_CORRELATION_RECIPE_REGISTRY_REVISION,
  targetNodeId: RUNTIME_CORRELATION_RECIPE_TARGET,
  requiredCapability: RUNTIME_CORRELATION_RECIPE_CAPABILITY,
  dataBindingRef: RUNTIME_CORRELATION_DATA_BINDING_REF,
  recipes: definitions.map(definition => ({
    recipeId: definition.recipeId,
    recipeRevision: definition.recipeRevision,
    definitionHash: definition.definitionHash,
  })),
};
export const RUNTIME_CORRELATION_RECIPE_REGISTRY_MANIFEST: RuntimeCorrelationRecipeRegistryManifest =
  deepFreeze({
    ...manifestUnsigned,
    manifestHash: canonicalFingerprint(manifestUnsigned),
  });

export function runtimeCorrelationRecipeDefinitions(): readonly RuntimeCorrelationRecipeDefinition[] {
  return RUNTIME_CORRELATION_RECIPE_REGISTRY;
}

export function runtimeCorrelationRecipeById(
  recipeId: string,
): RuntimeCorrelationRecipeDefinition | undefined {
  return RUNTIME_CORRELATION_RECIPE_REGISTRY.find(definition => definition.recipeId === recipeId);
}

export function normalizeRuntimeCorrelationRecipeProps(
  definition: RuntimeCorrelationRecipeDefinition,
  value: unknown,
): NormalizeRuntimeCorrelationRecipePropsResult {
  if (value !== undefined && !isPlainRecord(value)) {
    return { status: 'blocked', reason: 'recipe-props-must-be-a-plain-object' };
  }
  const input = (value ?? {}) as Record<string, unknown>;
  const schemaKeys = Object.keys(definition.propSchema.properties).sort();
  const unknownKey = Object.keys(input).find(key => !schemaKeys.includes(key));
  if (unknownKey) {
    return {
      status: 'blocked',
      reason: `unknown-recipe-prop:${unknownKey}`,
    };
  }

  const props: Record<string, RuntimeCorrelationRecipePropValue> = {};
  for (const key of schemaKeys) {
    const spec = definition.propSchema.properties[key];
    if (!spec) continue;
    const candidate = input[key] ?? spec.defaultValue;
    if (!spec.values.some(valueOption => Object.is(valueOption, candidate))) {
      return {
        status: 'blocked',
        reason: `invalid-recipe-prop:${key}`,
      };
    }
    props[key] = candidate as RuntimeCorrelationRecipePropValue;
  }
  return { status: 'normalized', props: deepFreeze(props) };
}

export function validateRuntimeCorrelationRecipeRegistry(
  registry: readonly RuntimeCorrelationRecipeDefinition[],
): RuntimeCorrelationRecipeRegistryValidation {
  const errors: string[] = [];
  const recipeIds = new Set<string>();
  const expectedRecipeIds = new Set<string>(Object.values(RUNTIME_CORRELATION_RECIPE_IDS));

  for (const definition of registry) {
    if (recipeIds.has(definition.recipeId)) {
      errors.push(`duplicate-recipe-id:${definition.recipeId}`);
    }
    recipeIds.add(definition.recipeId);
    if (!expectedRecipeIds.has(definition.recipeId)) {
      errors.push(`unexpected-recipe-id:${definition.recipeId}`);
    }
    if (definition.schemaVersion !== RUNTIME_CORRELATION_RECIPE_REGISTRY_SCHEMA) {
      errors.push(`invalid-schema-version:${definition.recipeId}`);
    }
    if (definition.registryRevision !== RUNTIME_CORRELATION_RECIPE_REGISTRY_REVISION) {
      errors.push(`invalid-registry-revision:${definition.recipeId}`);
    }
    if (definition.recipeRevision !== 2) {
      errors.push(`invalid-recipe-revision:${definition.recipeId}`);
    }
    if (definition.targetNodeId !== RUNTIME_CORRELATION_RECIPE_TARGET) {
      errors.push(`invalid-target:${definition.recipeId}`);
    }
    if (definition.requiredCapability !== RUNTIME_CORRELATION_RECIPE_CAPABILITY) {
      errors.push(`invalid-capability:${definition.recipeId}`);
    }
    if (definition.dataBindingRef !== RUNTIME_CORRELATION_DATA_BINDING_REF) {
      errors.push(`invalid-data-binding:${definition.recipeId}`);
    }
    if (
      definition.executionPolicy !== 'state-driven-preview'
      || definition.sourceApplyAllowed !== false
    ) {
      errors.push(`unsafe-execution-policy:${definition.recipeId}`);
    }
    if (definition.propSchema.additionalProperties !== false) {
      errors.push(`open-prop-schema:${definition.recipeId}`);
    }
    for (const [key, spec] of Object.entries(definition.propSchema.properties)) {
      if (spec.kind !== 'enum' || spec.values.length === 0) {
        errors.push(`invalid-prop-schema:${definition.recipeId}:${key}`);
      } else if (!spec.values.some(value => Object.is(value, spec.defaultValue))) {
        errors.push(`invalid-prop-default:${definition.recipeId}:${key}`);
      }
    }
    errors.push(...validateRecipeGraph(definition));
    if (definition.definitionHash !== definitionHash(definition)) {
      errors.push(`definition-hash-mismatch:${definition.recipeId}`);
    }
  }
  for (const expectedRecipeId of expectedRecipeIds) {
    if (!recipeIds.has(expectedRecipeId)) {
      errors.push(`missing-recipe-id:${expectedRecipeId}`);
    }
  }

  return { valid: errors.length === 0, errors };
}

function validateRecipeGraph(definition: RuntimeCorrelationRecipeDefinition): string[] {
  const errors: string[] = [];
  const nodeIds = new Set<string>();
  const nodesById = new Map<string, RuntimeCorrelationRecipeGraphNode>();
  const allowedKinds = new Set(definition.graph.allowedNodeKinds);

  for (const node of definition.graph.nodes) {
    if (nodeIds.has(node.id)) {
      errors.push(`duplicate-graph-node:${definition.recipeId}:${node.id}`);
    }
    nodeIds.add(node.id);
    nodesById.set(node.id, node);
    if (!ALLOWED_NODE_KINDS.includes(node.kind) || !allowedKinds.has(node.kind)) {
      errors.push(`unsupported-graph-node-kind:${definition.recipeId}:${node.id}`);
    }
    if (node.kind === 'approved-react-renderer' && node.proposalOnly !== false) {
      errors.push(`executable-renderer-must-be-approved:${definition.recipeId}:${node.id}`);
    }
  }

  for (const node of definition.graph.nodes) {
    for (const dependency of node.dependsOn) {
      if (!nodesById.has(dependency)) {
        errors.push(`missing-graph-dependency:${definition.recipeId}:${node.id}:${dependency}`);
      }
      if (dependency === node.id) {
        errors.push(`self-graph-dependency:${definition.recipeId}:${node.id}`);
      }
    }
  }

  if (hasGraphCycle(definition.graph.nodes, nodesById)) {
    errors.push(`cyclic-graph:${definition.recipeId}`);
  }

  const dependencyOrder = definition.graph.dependencyOrder;
  if (!sameIds(dependencyOrder, [...nodeIds])) {
    errors.push(`invalid-dependency-order-members:${definition.recipeId}`);
  } else {
    const orderIndex = new Map(dependencyOrder.map((id, index) => [id, index]));
    for (const node of definition.graph.nodes) {
      for (const dependency of node.dependsOn) {
        if ((orderIndex.get(dependency) ?? Infinity) >= (orderIndex.get(node.id) ?? -1)) {
          errors.push(`invalid-dependency-order:${definition.recipeId}:${node.id}`);
        }
      }
    }
  }

  const expectedRollback = [...dependencyOrder].reverse();
  if (
    definition.graph.rollbackOrder.length !== expectedRollback.length ||
    definition.graph.rollbackOrder.some((id, index) => id !== expectedRollback[index])
  ) {
    errors.push(`invalid-rollback-order:${definition.recipeId}`);
  }
  return errors;
}

function createDefinition(input: {
  recipeId: RuntimeCorrelationRecipeId;
  label: string;
  propSchema: RuntimeCorrelationRecipePropSchema;
}): RuntimeCorrelationRecipeDefinition {
  const bindingNodeId = `${input.recipeId}#runtime-data`;
  const rendererNodeId = `${input.recipeId}#approved-renderer`;
  const unsigned = {
    schemaVersion: RUNTIME_CORRELATION_RECIPE_REGISTRY_SCHEMA,
    registryRevision: RUNTIME_CORRELATION_RECIPE_REGISTRY_REVISION,
    recipeId: input.recipeId,
    recipeRevision: 2 as const,
    label: input.label,
    targetNodeId: RUNTIME_CORRELATION_RECIPE_TARGET,
    requiredCapability: RUNTIME_CORRELATION_RECIPE_CAPABILITY,
    dataBindingRef: RUNTIME_CORRELATION_DATA_BINDING_REF,
    allowedTargetKinds: ['component'] as const,
    allowedModes: ['replace'] as const,
    executionPolicy: 'state-driven-preview' as const,
    sourceApplyAllowed: false as const,
    runtimeDataPolicy: 'preserve-visible-items-labels-counts-and-accessible-names' as const,
    propSchema: input.propSchema,
    graph: {
      allowedNodeKinds: ALLOWED_NODE_KINDS,
      nodes: [
        {
          id: bindingNodeId,
          kind: 'runtime-data-binding' as const,
          dependsOn: [] as const,
          proposalOnly: false,
        },
        {
          id: rendererNodeId,
          kind: 'approved-react-renderer' as const,
          dependsOn: [bindingNodeId],
          proposalOnly: false,
        },
      ],
      dependencyOrder: [bindingNodeId, rendererNodeId],
      rollbackOrder: [rendererNodeId, bindingNodeId],
    },
  };
  return {
    ...unsigned,
    definitionHash: canonicalFingerprint(unsigned),
  };
}

function definitionHash(definition: RuntimeCorrelationRecipeDefinition) {
  const { definitionHash: _definitionHash, ...unsigned } = definition;
  return canonicalFingerprint(unsigned);
}

function enumProp(
  values: readonly RuntimeCorrelationRecipePropValue[],
  defaultValue: RuntimeCorrelationRecipePropValue,
): RuntimeCorrelationRecipePropSpec {
  return { kind: 'enum', values, defaultValue };
}

function closedProps(
  properties: Readonly<Record<string, RuntimeCorrelationRecipePropSpec>>,
): RuntimeCorrelationRecipePropSchema {
  return { additionalProperties: false, properties };
}

function hasGraphCycle(
  nodes: readonly RuntimeCorrelationRecipeGraphNode[],
  nodesById: ReadonlyMap<string, RuntimeCorrelationRecipeGraphNode>,
) {
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const visit = (nodeId: string): boolean => {
    if (visiting.has(nodeId)) return true;
    if (visited.has(nodeId)) return false;
    const node = nodesById.get(nodeId);
    if (!node) return false;
    visiting.add(nodeId);
    if (node.dependsOn.some(visit)) return true;
    visiting.delete(nodeId);
    visited.add(nodeId);
    return false;
  };
  return nodes.some(node => visit(node.id));
}

function sameIds(left: readonly string[], right: readonly string[]) {
  return (
    left.length === right.length &&
    new Set(left).size === left.length &&
    left.every(id => right.includes(id))
  );
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.getPrototypeOf(value) === Object.prototype
  );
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
