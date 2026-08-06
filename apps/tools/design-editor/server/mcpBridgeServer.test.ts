import { describe, expect, it } from 'vitest';
import { designEditorToolTimeoutMs } from './mcpBridgeServer';

describe('designEditorToolTimeoutMs', () => {
  it('keeps the MCP request alive beyond the default image provider timeout', () => {
    expect(designEditorToolTimeoutMs('designEditor.generateDesignVariants', {})).toBe(195_000);
  });

  it('adds bridge grace to a launch-specific image timeout', () => {
    expect(
      designEditorToolTimeoutMs('designEditor.generateDesignVariants', {
        COLLAB_DESIGN_EDITOR_IMAGE_TIMEOUT_MS: '240000',
      }),
    ).toBe(255_000);
  });

  it('bounds unreasonable image timeout values and preserves the fast tool timeout', () => {
    expect(
      designEditorToolTimeoutMs('designEditor.generateDesignVariants', {
        COLLAB_DESIGN_EDITOR_IMAGE_TIMEOUT_MS: '9999999',
      }),
    ).toBe(615_000);
    expect(designEditorToolTimeoutMs('designEditor.inspectSelection', {})).toBe(20_000);
  });
});
