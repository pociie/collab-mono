import { describe, expect, it } from 'vitest';
import {
  PromptRunWorkspaceRoot,
} from '../index.js';

describe('PromptRunWorkspaceRoot', () => {
  it('normalizes an available workspace path', () => {
    const root = PromptRunWorkspaceRoot.from(' /workspace/project ');

    expect(root.step()).toEqual({
      kind: 'available',
      path: '/workspace/project',
    });
    expect(root.path()).toBe('/workspace/project');
    expect(root.isAvailable()).toBe(true);
  });

  it('marks blank workspace path as unavailable', () => {
    const root = PromptRunWorkspaceRoot.from('   ');

    expect(root.step()).toEqual({ kind: 'unavailable' });
    expect(root.path()).toBeUndefined();
    expect(root.isAvailable()).toBe(false);
  });
});
