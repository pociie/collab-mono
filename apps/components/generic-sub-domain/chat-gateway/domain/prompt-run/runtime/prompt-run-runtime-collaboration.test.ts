import { describe, expect, it } from 'vitest';
import {
  PromptRunRuntimeAccessPolicy,
  PromptRunRuntimeCollaborationContext,
} from './prompt-run-runtime-collaboration.js';

describe('PromptRunRuntimeAccessPolicy', () => {
  it('selects provider aliases and keeps runtime tool access bounded to the workspace', () => {
    const access = PromptRunRuntimeAccessPolicy.from({
      providerId: 'codex',
      workspacePath: '/workspace/project',
      attachments: [{ path: '/tmp/a.md', name: 'a.md' }],
      modelAuth: [
        {
          providerId: 'openai',
          authenticated: true,
          toolPolicy: {
            fileRead: 'workspaceOnly',
            workspaceEdit: 'allowed',
            webSearch: 'allowed',
            browserFetch: 'allowed',
            approvedRoots: ['/approved'],
            providerNativeTools: 'allowed',
          },
        },
      ],
    });

    expect(access.selectedAuth()?.providerId).toBe('openai');
    expect(access.selectedAuthStep()).toMatchObject({
      kind: 'selected',
      reason: 'provider_alias_matched',
      auth: {
        providerId: 'openai',
      },
    });
    expect(access.toolPolicy()).toMatchObject({
      fileRead: 'workspaceOnly',
      workspaceEdit: 'allowed',
      webSearch: 'allowed',
      browserFetch: 'allowed',
      providerNativeTools: 'allowed',
    });
    expect(access.toolPolicy().approvedRoots).toEqual(['/approved', '/workspace/project']);
    expect(access.effectiveAttachments()).toEqual([{ path: '/tmp/a.md', name: 'a.md' }]);
    expect(access.effectiveAttachmentStep()).toEqual({
      kind: 'available',
      attachments: [{ path: '/tmp/a.md', name: 'a.md' }],
    });
  });

  it('removes attachments when file reads are disabled', () => {
    const access = PromptRunRuntimeAccessPolicy.from({
      providerId: 'claude',
      attachments: [{ path: '/tmp/a.md', name: 'a.md' }],
      modelAuth: [
        {
          providerId: 'anthropic',
          toolPolicy: {
            webSearch: 'disabled',
            browserFetch: 'disabled',
            fileRead: 'disabled',
            shellCommand: 'disabled',
            workspaceEdit: 'disabled',
            providerNativeTools: 'disabled',
          },
        },
      ],
    });

    expect(access.effectiveAttachments()).toEqual([]);
    expect(access.toolPolicy()).toMatchObject({
      webSearch: 'disabled',
      browserFetch: 'disabled',
      fileRead: 'disabled',
      shellCommand: 'disabled',
      workspaceEdit: 'disabled',
      providerNativeTools: 'disabled',
    });
    expect(access.effectiveAttachmentStep()).toEqual({
      kind: 'removed',
      reason: 'file_read_disabled',
      attachments: [],
    });
  });

  it('reports unavailable auth and missing attachments as explicit steps', () => {
    const access = PromptRunRuntimeAccessPolicy.from({
      providerId: 'openai',
      modelAuth: [],
    });

    expect(access.selectedAuth()).toBeUndefined();
    expect(access.selectedAuthStep()).toEqual({ kind: 'unavailable' });
    expect(access.toolPolicy()).toMatchObject({
      executionProfile: 'loosePersonal',
      webSearch: 'allowed',
      browserFetch: 'allowed',
      fileRead: 'workspaceOnly',
      shellCommand: 'allowed',
      workspaceEdit: 'allowed',
      providerNativeTools: 'allowed',
    });
    expect(access.effectiveAttachments()).toBeUndefined();
    expect(access.effectiveAttachmentStep()).toEqual({ kind: 'not_provided' });
  });
});

describe('PromptRunRuntimeCollaborationContext', () => {
  it('selects an agent claim from the runtime profile', () => {
    const collaboration = PromptRunRuntimeCollaborationContext.from({
      route: 'workspace_edit_plan',
      entries: [
        {
          agent: {
            id: 'front-agent',
            name: 'Front Agent',
            scope: ['front'],
          },
        },
      ],
      declarations: [
        {
          id: 'flow-front',
          fromAgentId: 'front-agent',
          toAgentId: 'review-agent',
          spec: { autoRoute: true },
        },
      ],
      profile: {
        activeTeamId: 'team-1',
        activeProjectId: 'project-1',
        assignedWorkAreaIds: ['front'],
        overrides: [{}],
        modelConnections: [{ authenticated: true }],
      },
    });

    expect(collaboration.runtimeClaim()).toMatchObject({
      primaryFlowId: 'flow-front',
      workAreaIds: ['front'],
      agent: { agent: { id: 'front-agent' } },
    });
  });
});
