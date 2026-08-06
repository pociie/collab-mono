import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { validateComponentRecipeSourceProjection } from './component-recipe-source-artifact-validation.mjs';

describe('component recipe source artifact validation', () => {
  it('accepts an exact candidate/plan projection', () => {
    const value = fixture();
    const errors = [];
    expect(
      validateComponentRecipeSourceProjection(value, '$.candidate', value.id, errors),
    ).toBe(true);
    expect(errors).toEqual([]);
  });

  it.each([
    [
      'detached operation hash',
      value => {
        value.componentRecipeSourceMapping.operation.compiledProps.magnitude = 'fanOut';
      },
      'operationHash',
    ],
    [
      'detached write-scope hash',
      value => {
        value.componentRecipeApprovalPin.writeScopeHash = hash(['other.ts']);
      },
      'writeScopeHash',
    ],
    [
      'detached candidate identity',
      value => {
        value.value = hash('other-candidate');
      },
      '.value',
    ],
    [
      'missing app-owned mapping',
      value => {
        delete value.componentRecipeSourceMapping;
      },
      'componentRecipeSourceMapping',
    ],
  ])('rejects %s', (_label, mutate, expectedPath) => {
    const value = fixture();
    mutate(value);
    const errors = [];
    validateComponentRecipeSourceProjection(value, '$.candidate', value.id, errors);
    expect(errors.some(error => error.path.includes(expectedPath))).toBe(true);
  });
});

function fixture() {
  const targetFile =
    'apps/tools/agent-runtime-observer/src/components/analysis/runtime-correlation/runtimeCorrelationSourceDefault.ts';
  const operation = {
    kind: 'set-registered-component-recipe-default',
    adapterId: 'agent-runtime-observer/runtime-correlation-default-recipe/v1',
    targetFile,
    recipeId: 'agent-runtime-observer/runtime-correlation/bubble/v1',
    compiledProps: { magnitude: 'architectureDebtSignal' },
  };
  const candidateIdentityHash = hash('candidate-a');
  return {
    id: 'candidate-a',
    operationKind: 'component-recipe',
    property: operation.recipeId,
    value: candidateIdentityHash,
    targetFile,
    sourceAdapter: operation.adapterId,
    componentRecipeApprovalPin: {
      schemaVersion: 'design-editor/component-recipe-approval-pin/v1',
      candidateId: 'candidate-a',
      candidateIdentityHash,
      writeScopeHash: hash([targetFile]),
      recipeHash: hash('recipe'),
      manifestHash: hash('manifest'),
      sourceMappingRevision: 'runtime-correlation-source-mapping/v1',
    },
    componentRecipeSourceMapping: {
      schemaVersion: 'design-editor/component-recipe-source-mapping/v1',
      mapperId: 'runtime-correlation-source-mapper',
      sourceMappingRevision: 'runtime-correlation-source-mapping/v1',
      operationHash: hash(operation),
      sourceAdapter: operation.adapterId,
      targetFile,
      writeScopes: [targetFile],
      operation,
    },
  };
}

function hash(value) {
  return `sha256:${createHash('sha256')
    .update(JSON.stringify(sortJson(value)))
    .digest('hex')}`;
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
