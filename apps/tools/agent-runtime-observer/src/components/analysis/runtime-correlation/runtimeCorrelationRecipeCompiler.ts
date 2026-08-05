import { canonicalFingerprint, type CanonicalSha256 } from './canonicalFingerprint';
import {
  normalizeRuntimeCorrelationRecipeProps,
  RUNTIME_CORRELATION_RECIPE_CAPABILITY,
  RUNTIME_CORRELATION_RECIPE_REGISTRY_REVISION,
  RUNTIME_CORRELATION_RECIPE_REGISTRY_SCHEMA,
  RUNTIME_CORRELATION_RECIPE_TARGET,
  runtimeCorrelationRecipeById,
  type RuntimeCorrelationRecipeId,
  type RuntimeCorrelationRecipePropValue,
} from './runtimeCorrelationRecipeRegistry';
import {
  RUNTIME_CORRELATION_DATA_BINDING_REF,
  runtimeCorrelationReadModelIsIntact,
  type RuntimeCorrelationReadModel,
} from './runtimeCorrelationReadModel';

export const RUNTIME_CORRELATION_RECIPE_REPORT_SCHEMA =
  'agent-runtime-observer/runtime-correlation-recipe-report/v2' as const;

export type RuntimeCorrelationRecipeReport = {
  schemaVersion: typeof RUNTIME_CORRELATION_RECIPE_REPORT_SCHEMA;
  reportId: string;
  reportHash: CanonicalSha256;
  registrySchemaVersion: typeof RUNTIME_CORRELATION_RECIPE_REGISTRY_SCHEMA;
  registryRevision: typeof RUNTIME_CORRELATION_RECIPE_REGISTRY_REVISION;
  recipeId: RuntimeCorrelationRecipeId;
  recipeRevision: 2;
  recipeDefinitionHash: CanonicalSha256;
  targetNodeId: typeof RUNTIME_CORRELATION_RECIPE_TARGET;
  requiredCapability: typeof RUNTIME_CORRELATION_RECIPE_CAPABILITY;
  dataBindingRef: typeof RUNTIME_CORRELATION_DATA_BINDING_REF;
  props: Readonly<Record<string, RuntimeCorrelationRecipePropValue>>;
  executionPolicy: 'state-driven-preview';
  evaluationMode: 'proposal-only-validation';
  sourceApplyAllowed: false;
  mutationPolicy: {
    render: false;
    store: false;
    dom: false;
    source: false;
  };
  runtimeDataEvidence: {
    contentHash: CanonicalSha256;
    accessibleLabelsHash: CanonicalSha256;
    filteredCount: number;
    visibleCount: number;
    visibleModuleIds: readonly string[];
  };
  graph: {
    dependencyOrder: readonly string[];
    rollbackOrder: readonly string[];
  };
};

export type CompileRuntimeCorrelationRecipeReportResult =
  | {
      status: 'compiled';
      report: RuntimeCorrelationRecipeReport;
    }
  | {
      status: 'blocked';
      reason: string;
    };

export function compileRuntimeCorrelationRecipeReport(input: {
  proposal: unknown;
  readModel: RuntimeCorrelationReadModel;
}): CompileRuntimeCorrelationRecipeReportResult {
  if (!isPlainRecord(input.proposal)) {
    return { status: 'blocked', reason: 'recipe-proposal-must-be-a-plain-object' };
  }
  const allowedFields = new Set(['recipeId', 'props', 'recipeRevision', 'definitionHash']);
  const unknownField = Object.keys(input.proposal).find(field => !allowedFields.has(field));
  if (unknownField) {
    return { status: 'blocked', reason: `unknown-recipe-proposal-field:${unknownField}` };
  }
  const recipeId = input.proposal.recipeId;
  if (typeof recipeId !== 'string') {
    return { status: 'blocked', reason: 'recipe-id-is-required' };
  }
  const definition = runtimeCorrelationRecipeById(recipeId);
  if (!definition) {
    return { status: 'blocked', reason: `unregistered-recipe-id:${recipeId}` };
  }
  if (
    input.proposal.recipeRevision !== undefined &&
    input.proposal.recipeRevision !== definition.recipeRevision
  ) {
    return { status: 'blocked', reason: 'recipe-revision-mismatch' };
  }
  if (
    input.proposal.definitionHash !== undefined &&
    input.proposal.definitionHash !== definition.definitionHash
  ) {
    return { status: 'blocked', reason: 'recipe-definition-hash-mismatch' };
  }
  if (!runtimeCorrelationReadModelIsIntact(input.readModel)) {
    return { status: 'blocked', reason: 'runtime-correlation-read-model-integrity-failed' };
  }
  const normalized = normalizeRuntimeCorrelationRecipeProps(definition, input.proposal.props);
  if (normalized.status === 'blocked') {
    return normalized;
  }

  const unsigned = {
    schemaVersion: RUNTIME_CORRELATION_RECIPE_REPORT_SCHEMA,
    registrySchemaVersion: RUNTIME_CORRELATION_RECIPE_REGISTRY_SCHEMA,
    registryRevision: RUNTIME_CORRELATION_RECIPE_REGISTRY_REVISION,
    recipeId: definition.recipeId,
    recipeRevision: definition.recipeRevision,
    recipeDefinitionHash: definition.definitionHash,
    targetNodeId: RUNTIME_CORRELATION_RECIPE_TARGET,
    requiredCapability: RUNTIME_CORRELATION_RECIPE_CAPABILITY,
    dataBindingRef: RUNTIME_CORRELATION_DATA_BINDING_REF,
    props: normalized.props,
    executionPolicy: 'state-driven-preview' as const,
    evaluationMode: 'proposal-only-validation' as const,
    sourceApplyAllowed: false as const,
    mutationPolicy: {
      render: false as const,
      store: false as const,
      dom: false as const,
      source: false as const,
    },
    runtimeDataEvidence: {
      contentHash: input.readModel.contentHash,
      accessibleLabelsHash: input.readModel.accessibleLabelsHash,
      filteredCount: input.readModel.filteredCount,
      visibleCount: input.readModel.visibleCount,
      visibleModuleIds: [...input.readModel.visibleModuleIds],
    },
    graph: {
      dependencyOrder: [...definition.graph.dependencyOrder],
      rollbackOrder: [...definition.graph.rollbackOrder],
    },
  };
  const reportHash = canonicalFingerprint(unsigned);
  return {
    status: 'compiled',
    report: deepFreeze({
      ...unsigned,
      reportHash,
      reportId: `runtime-correlation-recipe-report:${reportHash}`,
    }),
  };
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
