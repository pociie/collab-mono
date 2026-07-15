import { describe, expect, it } from 'vitest';
import type { ToolCatalogEntry } from '../../../read-model.js';
import { toPresetToolEntry } from './preset-tool-view-model.js';

describe('React preset tool view model', () => {
  it('does not mark a compatible surface as selected until the application selects one', () => {
    const entry: ToolCatalogEntry = {
      tool: {
        id: 'design-editor',
        label: '디자인 편집기',
        description: '디자인 도구',
        version: '1.0.0',
        author: 'Collab Design',
        service: 'tools/design-editor',
        kind: 'design',
        accentToken: 'var(--agent-design)',
        keywords: [],
        requiredInterfaces: [],
      },
      compatibleSurfaces: [{
        id: 'agent-runtime-observer',
        appId: 'agent-runtime-observer',
        label: 'Agent Runtime Observer',
        description: '관찰 도구',
        service: 'tools/agent-runtime-observer',
        providedInterfaces: [],
      }],
      readiness: [],
      serviceReadiness: [],
    };

    expect(toPresetToolEntry(entry).compatibleSurfaces[0]?.selected).toBe(false);
  });
});
