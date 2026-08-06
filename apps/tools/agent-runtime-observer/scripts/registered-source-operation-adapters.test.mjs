import { describe, expect, it } from 'vitest';
import {
  applyRegisteredSourceOperation,
  canonicalHash,
  readRuntimeCorrelationSourceDefault,
  RUNTIME_CORRELATION_SOURCE_ADAPTER,
  RUNTIME_CORRELATION_SOURCE_TARGET,
} from './registered-source-operation-adapters.mjs';

describe('registered source operation adapters', () => {
  it('applies and reverts a closed runtime-correlation default without arbitrary code', () => {
    const operation = mappedOperation({
      recipeId: 'agent-runtime-observer/runtime-correlation/bubble/v1',
      compiledProps: { magnitude: 'hotspot' },
    });
    const applied = applyRegisteredSourceOperation({
      content: source(),
      operation,
      direction: 'apply',
    });
    expect(applied.report).toMatchObject({
      changed: true,
      currentValue: {
        recipeId: 'agent-runtime-observer/runtime-correlation/scatter/v1',
        compiledProps: { annotationMode: 'selected' },
      },
      plannedValue: {
        recipeId: 'agent-runtime-observer/runtime-correlation/bubble/v1',
        compiledProps: { magnitude: 'hotspot' },
      },
    });
    expect(readRuntimeCorrelationSourceDefault(applied.content)).toEqual(
      applied.report.plannedValue,
    );

    const reverted = applyRegisteredSourceOperation({
      content: applied.content,
      operation,
      direction: 'revert',
      previousCurrentValue: applied.report.currentValue,
    });
    expect(reverted.report.changed).toBe(true);
    expect(readRuntimeCorrelationSourceDefault(reverted.content)).toEqual(
      applied.report.currentValue,
    );
  });

  it('rejects hash drift, unknown props, and a missing marker block', () => {
    expect(() =>
      applyRegisteredSourceOperation({
        content: source(),
        operation: { ...mappedOperation(), operationHash: `sha256:${'0'.repeat(64)}` },
        direction: 'apply',
      }),
    ).toThrow('hash');
    expect(() =>
      applyRegisteredSourceOperation({
        content: source(),
        operation: mappedOperation({
          compiledProps: { magnitude: 'hotspot', injected: '</script>' },
        }),
        direction: 'apply',
      }),
    ).toThrow('closed recipe schema');
    expect(() =>
      applyRegisteredSourceOperation({
        content: 'export const unrelated = true;',
        operation: mappedOperation(),
        direction: 'apply',
      }),
    ).toThrow('marker block');
  });
});

function mappedOperation(
  overrides = {
    recipeId: 'agent-runtime-observer/runtime-correlation/bubble/v1',
    compiledProps: { magnitude: 'hotspot' },
  },
) {
  const operation = {
    kind: 'set-registered-component-recipe-default',
    adapterId: RUNTIME_CORRELATION_SOURCE_ADAPTER,
    targetFile: RUNTIME_CORRELATION_SOURCE_TARGET,
    recipeId:
      overrides.recipeId ?? 'agent-runtime-observer/runtime-correlation/bubble/v1',
    compiledProps: overrides.compiledProps ?? { magnitude: 'hotspot' },
  };
  return { ...operation, operationHash: canonicalHash(operation) };
}

function source() {
  return `import { RUNTIME_CORRELATION_RECIPE_IDS } from './registry';

// DESIGN_EDITOR_RUNTIME_CORRELATION_SOURCE_DEFAULT_BEGIN
export const RUNTIME_CORRELATION_SOURCE_DEFAULT: Readonly<{
  recipeId: RuntimeCorrelationRecipeId;
  props: Readonly<Record<string, RuntimeCorrelationRecipePropValue>>;
}> = Object.freeze({
  recipeId: RUNTIME_CORRELATION_RECIPE_IDS.scatter,
  props: Object.freeze({"annotationMode":"selected"}),
});
// DESIGN_EDITOR_RUNTIME_CORRELATION_SOURCE_DEFAULT_END
`;
}
