import { createHash } from 'node:crypto';

export const RUNTIME_CORRELATION_SOURCE_TARGET =
  'apps/tools/agent-runtime-observer/src/components/analysis/runtime-correlation/runtimeCorrelationSourceDefault.ts';
export const RUNTIME_CORRELATION_SOURCE_ADAPTER =
  'agent-runtime-observer/runtime-correlation-default-recipe/v1';

const BEGIN = '// DESIGN_EDITOR_RUNTIME_CORRELATION_SOURCE_DEFAULT_BEGIN';
const END = '// DESIGN_EDITOR_RUNTIME_CORRELATION_SOURCE_DEFAULT_END';
const RECIPE_MEMBERS = {
  'agent-runtime-observer/runtime-correlation/scatter/v1': 'scatter',
  'agent-runtime-observer/runtime-correlation/bubble/v1': 'bubble',
  'agent-runtime-observer/runtime-correlation/heatmap/v1': 'heatmap',
  'agent-runtime-observer/runtime-correlation/small-multiples/v1': 'smallMultiples',
  'agent-runtime-observer/runtime-correlation/table-hybrid/v1': 'tableHybrid',
};
const PROP_SCHEMAS = {
  'agent-runtime-observer/runtime-correlation/scatter/v1': {
    annotationMode: ['selected', 'risk-overlap', 'none'],
  },
  'agent-runtime-observer/runtime-correlation/bubble/v1': {
    magnitude: ['hotspot', 'fanOut', 'architectureDebtSignal'],
  },
  'agent-runtime-observer/runtime-correlation/heatmap/v1': {
    binCount: [3, 4, 5],
    cellSummary: ['count', 'max-risk'],
  },
  'agent-runtime-observer/runtime-correlation/small-multiples/v1': {
    facet: ['tone', 'cycle', 'test-coverage'],
  },
  'agent-runtime-observer/runtime-correlation/table-hybrid/v1': {
    emphasis: ['correlation', 'priority', 'architectureDebtSignal'],
  },
};

export function applyRegisteredSourceOperation({
  content,
  operation,
  direction,
  previousCurrentValue,
}) {
  assertRuntimeCorrelationOperation(operation);
  const currentValue = readRuntimeCorrelationSourceDefault(content);
  const plannedValue =
    direction === 'revert'
      ? validateSourceValue(previousCurrentValue)
      : validateSourceValue({
          recipeId: operation.recipeId,
          compiledProps: operation.compiledProps,
        });
  const nextBlock = renderBlock(plannedValue);
  const blockPattern = new RegExp(
    `${escapeRegExp(BEGIN)}[\\s\\S]*?${escapeRegExp(END)}`,
  );
  const changed = stableJson(currentValue) !== stableJson(plannedValue);
  return {
    content: changed ? content.replace(blockPattern, nextBlock) : content,
    report: {
      operationKind: operation.kind,
      adapterId: operation.adapterId,
      operationHash: operation.operationHash,
      targetFile: operation.targetFile,
      currentValue,
      plannedValue,
      direction,
      changed,
    },
  };
}

export function assertRuntimeCorrelationOperation(operation) {
  assert(
    operation &&
      operation.kind === 'set-registered-component-recipe-default' &&
      operation.adapterId === RUNTIME_CORRELATION_SOURCE_ADAPTER &&
      operation.targetFile === RUNTIME_CORRELATION_SOURCE_TARGET,
    'Registered source operation does not match the runtime-correlation adapter.',
  );
  const { operationHash, ...mappingOperation } = operation;
  assert(
    operationHash === canonicalHash(mappingOperation),
    'Registered source operation hash does not match its canonical payload.',
  );
  validateSourceValue({
    recipeId: operation.recipeId,
    compiledProps: operation.compiledProps,
  });
}

export function readRuntimeCorrelationSourceDefault(content) {
  const blockPattern = new RegExp(
    `${escapeRegExp(BEGIN)}[\\s\\S]*?recipeId:\\s*RUNTIME_CORRELATION_RECIPE_IDS\\.([A-Za-z]+),[\\s\\S]*?props:\\s*Object\\.freeze\\((\\{[^\\n]*\\})\\),[\\s\\S]*?${escapeRegExp(END)}`,
  );
  const match = content.match(blockPattern);
  assert(match, 'Runtime-correlation source-default marker block is missing or malformed.');
  const recipeId = Object.entries(RECIPE_MEMBERS).find(([, member]) => member === match[1])?.[0];
  assert(recipeId, `Runtime-correlation source-default recipe member is unsupported: ${match[1]}`);
  let compiledProps;
  try {
    compiledProps = JSON.parse(match[2]);
  } catch {
    throw new Error('Runtime-correlation source-default props are not strict JSON.');
  }
  return validateSourceValue({ recipeId, compiledProps });
}

export function canonicalHash(value) {
  return `sha256:${createHash('sha256').update(stableJson(value)).digest('hex')}`;
}

function validateSourceValue(value) {
  assert(value && typeof value === 'object', 'Registered source value must be an object.');
  const member = RECIPE_MEMBERS[value.recipeId];
  const schema = PROP_SCHEMAS[value.recipeId];
  assert(member && schema, `Registered source recipe is unsupported: ${value.recipeId}`);
  assert(
    value.compiledProps &&
      typeof value.compiledProps === 'object' &&
      !Array.isArray(value.compiledProps),
    'Registered source props must be a plain object.',
  );
  const expectedKeys = Object.keys(schema).sort();
  const actualKeys = Object.keys(value.compiledProps).sort();
  assert(
    expectedKeys.length === actualKeys.length &&
      expectedKeys.every((key, index) => key === actualKeys[index]),
    'Registered source props do not match the closed recipe schema.',
  );
  for (const key of expectedKeys) {
    assert(
      schema[key].some(candidate => Object.is(candidate, value.compiledProps[key])),
      `Registered source prop is invalid: ${key}`,
    );
  }
  return {
    recipeId: value.recipeId,
    compiledProps: Object.fromEntries(
      Object.entries(value.compiledProps).sort(([left], [right]) =>
        left.localeCompare(right),
      ),
    ),
  };
}

function renderBlock(value) {
  return [
    BEGIN,
    'export const RUNTIME_CORRELATION_SOURCE_DEFAULT: Readonly<{',
    '  recipeId: RuntimeCorrelationRecipeId;',
    '  props: Readonly<Record<string, RuntimeCorrelationRecipePropValue>>;',
    '}> = Object.freeze({',
    `  recipeId: RUNTIME_CORRELATION_RECIPE_IDS.${RECIPE_MEMBERS[value.recipeId]},`,
    `  props: Object.freeze(${JSON.stringify(value.compiledProps)}),`,
    '});',
    END,
  ].join('\n');
}

function stableJson(value) {
  return JSON.stringify(sortJson(value));
}

function sortJson(value) {
  if (Array.isArray(value)) return value.map(sortJson);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, child]) => [key, sortJson(child)]),
  );
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}
