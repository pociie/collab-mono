import { describe, expect, it } from 'vitest';
import {
  PromptRunContextHydrationPlan,
  PromptRunContextRefHydration,
  PromptRunWorkspaceContextHydration,
} from '../index.js';

describe('PromptRunContextRefHydration', () => {
  it('plans run recall only when the run is not already hot and recall is available', () => {
    const hydration = PromptRunContextRefHydration.from({
      kind: 'sub_agent_run',
      runId: 'sub-1',
      label: 'Reviewer',
    });

    expect(hydration.runRecallStep({
      recallStoreAvailable: true,
      orchestratorRunLoaded: () => false,
      subAgentRunLoaded: () => false,
    })).toEqual({
      kind: 'request',
      request: {
        kind: 'sub_agent_run',
        runId: 'sub-1',
      },
    });
    expect(hydration.runRecallRequest({
      recallStoreAvailable: true,
      orchestratorRunLoaded: () => false,
      subAgentRunLoaded: () => false,
    })).toEqual({
      kind: 'sub_agent_run',
      runId: 'sub-1',
    });
    expect(hydration.runRecallStep({
      recallStoreAvailable: true,
      orchestratorRunLoaded: () => false,
      subAgentRunLoaded: () => true,
    })).toEqual({ kind: 'skip' });
    expect(hydration.runRecallRequest({
      recallStoreAvailable: true,
      orchestratorRunLoaded: () => false,
      subAgentRunLoaded: () => true,
    })).toBeUndefined();
    expect(hydration.withSubAgentRecall({
      instruction: 'Review the plan',
      outputSummary: 'Looks stable',
    })).toEqual({
      kind: 'sub_agent_run',
      runId: 'sub-1',
      label: 'Reviewer',
      instruction: 'Review the plan',
      outputContent: 'Looks stable',
      recalled: true,
    });
  });

  it('projects mission document and git diff enrichment snapshots', () => {
    const mission = PromptRunContextRefHydration.from({
      kind: 'mission_doc',
      id: 'mission-1',
      label: 'Mission',
    });
    const diff = PromptRunContextRefHydration.from({
      kind: 'git_diff',
      id: 'diff-1',
      label: 'Current diff',
    });

    expect(mission.missionDocumentStep({
      teamAvailable: true,
      documentReaderAvailable: true,
    })).toEqual({
      kind: 'read',
      documentId: 'mission-1',
    });
    expect(mission.missionDocumentId({
      teamAvailable: true,
      documentReaderAvailable: true,
    })).toBe('mission-1');
    expect(mission.missionDocumentId({
      teamAvailable: false,
      documentReaderAvailable: true,
    })).toBeUndefined();
    expect(mission.withMissionDocumentBody('Detailed body')).toEqual({
      kind: 'mission_doc',
      id: 'mission-1',
      label: 'Mission',
      body: 'Detailed body',
    });
    expect(diff.state().gitDiffStep({ workspaceAvailable: true })).toEqual({
      kind: 'read',
      ref: {
        kind: 'git_diff',
        id: 'diff-1',
        label: 'Current diff',
      },
    });
    expect(diff.state().requiresGitDiffHydration({ workspaceAvailable: true })).toBe(true);
    expect(diff.state().requiresGitDiffHydration({ workspaceAvailable: false })).toBe(false);
    expect(diff.withGitDiffSummary({
      summary: 'Changed files',
      files: [{ path: 'src/app.ts', status: 'modified' }],
    })).toEqual({
      kind: 'git_diff',
      id: 'diff-1',
      label: 'Current diff',
      summary: 'Changed files',
      excerpt: 'Changed files',
      files: [{ path: 'src/app.ts', status: 'modified' }],
    });
  });
});

describe('PromptRunWorkspaceContextHydration', () => {
  it('hydrates workspace file content according to the prompt run context contract', () => {
    const hydration = PromptRunWorkspaceContextHydration.from({
      kind: 'workspace_file',
      path: 'README.md',
      name: 'README.md',
    });

    expect(hydration.state().hydrationStep()).toEqual({
      kind: 'load_file_content',
      ref: {
        kind: 'workspace_file',
        path: 'README.md',
        name: 'README.md',
      },
    });
    expect(hydration.knownFileContent()).toBeUndefined();
    expect(hydration.withFileContent('abcdef', 3)).toEqual({
      kind: 'workspace_file',
      path: 'README.md',
      name: 'README.md',
      content: 'abc',
      truncated: true,
    });
  });

  it('uses known workspace file content without requesting another file load', () => {
    const hydration = PromptRunWorkspaceContextHydration.from({
      kind: 'workspace_file',
      path: 'inline.md',
      name: 'inline.md',
      content: 'already loaded',
    });

    expect(hydration.state().hydrationStep()).toEqual({ kind: 'skip' });
    expect(hydration.knownFileContent()).toEqual({
      kind: 'workspace_file',
      path: 'inline.md',
      name: 'inline.md',
      content: 'already loaded',
      truncated: false,
    });
  });

  it('hydrates workspace directory context snapshots with discovered context files', () => {
    const hydration = PromptRunWorkspaceContextHydration.from({
      kind: 'workspace_directory',
      path: 'src',
      name: 'src',
      role: 'context',
    });

    expect(hydration.state().hydrationStep()).toEqual({
      kind: 'load_directory_context',
      ref: {
        kind: 'workspace_directory',
        path: 'src',
        name: 'src',
        role: 'context',
      },
    });
    expect(hydration.withDirectoryContext({
      tree: 'index.ts',
      fileCount: 1,
      contextFiles: [{
        name: 'AGENTS.md',
        path: 'src/AGENTS.md',
        content: 'Use local conventions.',
        truncated: false,
      }],
    })).toEqual({
      kind: 'workspace_directory',
      path: 'src',
      name: 'src',
      role: 'context',
      tree: 'index.ts',
      fileCount: 1,
      contextFiles: [{
        name: 'AGENTS.md',
        path: 'src/AGENTS.md',
        content: 'Use local conventions.',
        truncated: false,
      }],
    });
  });
});

describe('PromptRunContextHydrationPlan', () => {
  it('exposes whether the plan has refs to hydrate', () => {
    expect(PromptRunContextHydrationPlan.fromRefs([]).hasRefs()).toBe(false);
    expect(PromptRunContextHydrationPlan.fromRefs([{
      kind: 'chat_message',
      id: 'msg-1',
      label: 'Message',
      excerpt: 'excerpt',
      content: 'content',
    }]).hasRefs()).toBe(true);
  });

  it('selects only workspace refs that need filesystem hydration and merges hydrated snapshots by path', () => {
    const plan = PromptRunContextHydrationPlan.fromRefs([{
      kind: 'workspace_file',
      path: 'README.md',
      name: 'README.md',
    }, {
      kind: 'workspace_file',
      path: 'inline.md',
      name: 'inline.md',
      content: 'already loaded',
    }, {
      kind: 'workspace_directory',
      path: 'src',
      name: 'src',
      role: 'context',
    }, {
      kind: 'chat_message',
      id: 'msg-1',
      label: 'Message',
      excerpt: 'excerpt',
      content: 'content',
    }]);

    expect(plan.workspaceRefsNeedingHydration()).toEqual([
      {
        kind: 'workspace_file',
        path: 'README.md',
        name: 'README.md',
      },
      {
        kind: 'workspace_directory',
        path: 'src',
        name: 'src',
        role: 'context',
      },
    ]);
    expect(plan.workspaceRefsForHydration({
      workspaceContextLoaderAvailable: false,
    })).toEqual([]);
    expect(plan.workspaceRefsForHydration({
      workspaceContextLoaderAvailable: true,
    })).toEqual(plan.workspaceRefsNeedingHydration());
    expect(plan.workspaceHydrationStep({
      workspaceContextLoaderAvailable: true,
    })).toEqual({
      kind: 'hydrate',
      refs: [
        {
          kind: 'workspace_file',
          path: 'README.md',
          name: 'README.md',
        },
        {
          kind: 'workspace_directory',
          path: 'src',
          name: 'src',
          role: 'context',
        },
      ],
    });
    expect(plan.workspaceHydrationStep({
      workspaceContextLoaderAvailable: false,
    })).toEqual({ kind: 'skip' });
    expect(plan.mergeWorkspaceHydration([{
      kind: 'workspace_file',
      path: 'README.md',
      name: 'README.md',
      content: '# Hello',
      truncated: false,
    }, {
      kind: 'workspace_directory',
      path: 'src',
      name: 'src',
      role: 'context',
      tree: 'index.ts',
      fileCount: 1,
    }])).toEqual([
      {
        kind: 'workspace_file',
        path: 'README.md',
        name: 'README.md',
        content: '# Hello',
        truncated: false,
      },
      {
        kind: 'workspace_file',
        path: 'inline.md',
        name: 'inline.md',
        content: 'already loaded',
      },
      {
        kind: 'workspace_directory',
        path: 'src',
        name: 'src',
        role: 'context',
        tree: 'index.ts',
        fileCount: 1,
      },
      {
        kind: 'chat_message',
        id: 'msg-1',
        label: 'Message',
        excerpt: 'excerpt',
        content: 'content',
      },
    ]);
  });
});
