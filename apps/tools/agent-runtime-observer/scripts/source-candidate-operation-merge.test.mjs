import { describe, expect, it } from 'vitest';
import {
  sameSourceOperation,
  upsertSourceOperation,
} from './source-candidate-operation-merge.mjs';

describe('source candidate operation merge', () => {
  it('replaces the same registered adapter target without mixing CSS identity', () => {
    const current = registered('bubble', 'a');
    const replacement = registered('heatmap', 'b');
    const merged = upsertSourceOperation([current], replacement);

    expect(sameSourceOperation(current, replacement)).toBe(true);
    expect(merged).toEqual([replacement]);
    expect(current.recipeId).toBe('bubble');
  });

  it('keeps registered and CSS-variable operations as distinct identities', () => {
    const css = {
      variable: '--surface',
      value: '#111',
      targetFile: 'styles.css',
    };
    const registeredOperation = registered('bubble', 'a');
    const merged = upsertSourceOperation([css], registeredOperation);

    expect(sameSourceOperation(css, registeredOperation)).toBe(false);
    expect(merged).toEqual([css, registeredOperation]);
  });
});

function registered(recipeId, hashSeed) {
  return {
    kind: 'set-registered-component-recipe-default',
    adapterId: 'agent-runtime-observer/runtime-correlation-default-recipe/v1',
    targetFile: 'runtimeCorrelationSourceDefault.ts',
    recipeId,
    compiledProps: {},
    operationHash: `sha256:${hashSeed.repeat(64)}`,
  };
}
