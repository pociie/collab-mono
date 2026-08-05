import { describe, expect, it } from 'vitest';
import { isSafeDesignEditorTool, SAFE_DESIGN_EDITOR_TOOLS } from './mcpToolRouter';

describe('Design Editor browser MCP tool router', () => {
  it('keeps preview and discard available without exposing variant acceptance as source intent', () => {
    expect(isSafeDesignEditorTool('designEditor.previewDesignVariant')).toBe(true);
    expect(isSafeDesignEditorTool('designEditor.discardDesignVariant')).toBe(true);
    expect(isSafeDesignEditorTool('designEditor.acceptDesignVariant')).toBe(false);
    expect(SAFE_DESIGN_EDITOR_TOOLS).not.toContain('designEditor.acceptDesignVariant');
  });

  it('does not expose a direct source-apply command', () => {
    expect(SAFE_DESIGN_EDITOR_TOOLS.some(tool => /sourceApply/iu.test(tool))).toBe(false);
    expect(isSafeDesignEditorTool('designEditor.cancelDesignImageGeneration')).toBe(true);
    expect(isSafeDesignEditorTool('designEditor.recoverDesignConversationTurn')).toBe(true);
  });

  it('allows registry-backed recipe lifecycle tools without exposing source approval', () => {
    expect(SAFE_DESIGN_EDITOR_TOOLS).toEqual(
      expect.arrayContaining([
        'designEditor.getComponentRecipeVariants',
        'designEditor.getDesignDirectionReferences',
        'designEditor.publishComponentRecipeRegistryManifest',
        'designEditor.generateComponentRecipeVariants',
        'designEditor.convertImageReferenceToRecipe',
        'designEditor.selectDesignDirectionReference',
        'designEditor.selectComponentRecipeVariant',
        'designEditor.mapComponentRecipeSource',
        'designEditor.discardComponentRecipeVariant',
      ]),
    );
    expect(
      SAFE_DESIGN_EDITOR_TOOLS.some(tool => /acceptComponentRecipe|applySource/iu.test(tool)),
    ).toBe(false);
  });
});
