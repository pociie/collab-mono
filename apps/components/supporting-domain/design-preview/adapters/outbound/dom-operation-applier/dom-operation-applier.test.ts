// @vitest-environment jsdom

import { beforeEach, describe, expect, it } from 'vitest';
import { createDomOperationApplier } from './dom-operation-applier.js';

describe('DOM operation baseline', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div data-component="target">source</div>';
  });

  it('restores the exact captured operation state and its later reset semantics', () => {
    const applier = createDomOperationApplier({
      editableNodeIds: () => ['target'],
      resolveSelector: () => '[data-component="target"]',
    });
    const target = document.querySelector<HTMLElement>('[data-component="target"]')!;
    applier.apply({
      id: 'baseline-style',
      kind: 'inline-style',
      nodeId: 'target',
      property: 'color',
      value: 'rgb(255, 0, 0)',
    });
    const baseline = applier.captureBaseline();

    applier.apply({
      id: 'comparison-style',
      kind: 'inline-style',
      nodeId: 'target',
      property: 'color',
      value: 'rgb(0, 0, 255)',
    });
    expect(target.style.color).toBe('rgb(0, 0, 255)');

    expect(applier.restoreBaseline(baseline)).toBe(true);
    expect(target.style.color).toBe('rgb(255, 0, 0)');
    expect(applier.reset(['baseline-style']).resetCount).toBe(1);
    expect(target.style.color).toBe('');
  });

  it('rejects a modified content-addressed receipt without changing the canvas', () => {
    const applier = createDomOperationApplier({
      editableNodeIds: () => ['target'],
      resolveSelector: () => '[data-component="target"]',
    });
    const target = document.querySelector<HTMLElement>('[data-component="target"]')!;
    const baseline = applier.captureBaseline();
    applier.apply({
      id: 'comparison-style',
      kind: 'inline-style',
      nodeId: 'target',
      property: 'color',
      value: 'rgb(0, 0, 255)',
    });

    expect(
      applier.restoreBaseline({
        ...baseline,
        stateHash: `sha256:${'0'.repeat(64)}`,
      }),
    ).toBe(false);
    expect(target.style.color).toBe('rgb(0, 0, 255)');
  });
});
