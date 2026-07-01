import { describe, expect, it } from 'vitest';
import { LocalWorkspaceRootResolverService } from './local-workspace-root-resolver.service.js';

describe('LocalWorkspaceRootResolverService', () => {
  it('uses an explicit absolute workspace path', () => {
    const resolver = new LocalWorkspaceRootResolverService();

    expect(resolver.resolve({
      explicitWorkspacePath: '/workspace/project',
      contextRefs: [{
        kind: 'workspace_directory',
        role: 'target',
        path: '/other/project/src',
        name: 'src',
      }],
    })).toBe('/workspace/project');
  });

  it('infers workspace root from target workspace directory refs', () => {
    const resolver = new LocalWorkspaceRootResolverService();

    expect(resolver.resolve({
      explicitWorkspacePath: 'relative/project',
      contextRefs: [{
        kind: 'workspace_directory',
        role: 'target',
        path: '/workspace/project/src',
        name: 'src',
      }],
    })).toBe('/workspace/project');
  });
});
