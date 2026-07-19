import { describe, expect, it, vi } from 'vitest';
import type {
  PromptRunContextRef,
} from '../../../../../domain/prompt-run/index.js';
import {
  PromptRunContextHydration,
} from './prompt-run-context-hydration.js';

describe('PromptRunContextHydration', () => {
  it('hydrates workspace context refs and reports compacted kinds', async () => {
    const readDocumentBody = vi.fn(async () => ({
      title: 'Mission',
      body: 'Mission body',
      truncated: false,
    }));
    const summarizeDiff = vi.fn(async () => ({
      summary: 'Changed docs',
      files: [{ path: 'docs/a.md', additions: 2 }],
    }));
    const refs: PromptRunContextRef[] = [
      { kind: 'mission_doc', id: 'mission-1', label: 'Mission' },
      { kind: 'git_diff', id: 'diff-1', label: 'Current diff' },
    ];

    const hydration = await PromptRunContextHydration.from({
      documentReader: { readDocumentBody },
      workspaceEditApplier: {
        applyPlan: vi.fn(),
        summarizeDiff,
      },
      hotCache: {
        hasOrchestratorRun: vi.fn(() => false),
        hasSubAgentRun: vi.fn(() => false),
      },
    }).hydrate({
      refs,
      workspacePath: ' /workspace/project ',
      teamId: 'team-1',
    });

    expect(readDocumentBody).toHaveBeenCalledWith('team-1', 'mission-1');
    expect(summarizeDiff).toHaveBeenCalledWith('/workspace/project', []);
    expect(hydration.contextRefs).toEqual([
      { kind: 'mission_doc', id: 'mission-1', label: 'Mission', body: 'Mission body' },
      {
        kind: 'git_diff',
        id: 'diff-1',
        label: 'Current diff',
        excerpt: 'Changed docs',
        summary: 'Changed docs',
        files: [{ path: 'docs/a.md', additions: 2 }],
      },
    ]);
    expect(hydration.compactedKinds).toEqual([]);
  });
});
