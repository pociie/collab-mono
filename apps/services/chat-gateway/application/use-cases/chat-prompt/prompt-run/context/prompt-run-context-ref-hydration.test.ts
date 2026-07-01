import { describe, expect, it, vi } from 'vitest';
import {
  hydratePromptRunContextRefs,
} from './prompt-run-context-ref-hydration.js';

const runPresence = {
  hasOrchestratorRun: () => false,
  hasSubAgentRun: () => false,
};

describe('hydratePromptRunContextRefs', () => {
  it('hydrates workspace refs through the workspace context loader port', async () => {
    const hydrateWorkspaceRefs = vi.fn().mockResolvedValue([{
      kind: 'workspace_file',
      path: 'README.md',
      name: 'README.md',
      content: '# Hello',
      truncated: false,
    }]);

    const refs = await hydratePromptRunContextRefs({
      refs: [{
        kind: 'workspace_file',
        path: 'README.md',
        name: 'README.md',
      }],
      workspacePath: '/workspace',
      hotCache: runPresence,
      workspaceContextLoader: {
        hydrateWorkspaceRefs,
      },
    });

    expect(hydrateWorkspaceRefs).toHaveBeenCalledWith({
      refs: [{
        kind: 'workspace_file',
        path: 'README.md',
        name: 'README.md',
      }],
      workspacePath: '/workspace',
    });
    expect(refs).toEqual([{
      kind: 'workspace_file',
      path: 'README.md',
      name: 'README.md',
      content: '# Hello',
      truncated: false,
    }]);
  });

  it('enriches git diff refs through the workspace edit applier port', async () => {
    const summarizeDiff = vi.fn().mockResolvedValue({
      summary: '1 file changed',
      files: [{ path: 'README.md', status: 'M' }],
    });

    const refs = await hydratePromptRunContextRefs({
      refs: [{
        kind: 'git_diff',
        id: 'diff-1',
        label: 'Current diff',
      }],
      workspacePath: '/workspace',
      hotCache: runPresence,
      workspaceEditApplier: {
        applyPlan: vi.fn(),
        summarizeDiff,
      },
    });

    expect(summarizeDiff).toHaveBeenCalledWith('/workspace', []);
    expect(refs).toEqual([{
      kind: 'git_diff',
      id: 'diff-1',
      label: 'Current diff',
      excerpt: '1 file changed',
      summary: '1 file changed',
      files: [{ path: 'README.md', status: 'M' }],
    }]);
  });
});
