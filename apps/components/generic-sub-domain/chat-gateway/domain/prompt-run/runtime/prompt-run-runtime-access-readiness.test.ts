import { describe, expect, it } from 'vitest';
import {
  PromptRunRuntimeAccessReadiness,
} from './prompt-run-runtime-access-readiness.js';

describe('PromptRunRuntimeAccessReadiness', () => {
  it('prepares tool policy and effective attachments from runtime access policy', () => {
    const readiness = PromptRunRuntimeAccessReadiness.prepare({
      providerId: 'openai',
      workspacePath: '/workspace/project',
      modelAuth: [{
        providerId: 'openai',
        authenticated: true,
        toolPolicy: {
          fileRead: 'workspaceOnly',
          workspaceEdit: 'proposalOnly',
          webSearch: 'allowed',
          browserFetch: 'allowed',
          approvedRoots: ['/approved'],
        },
      }],
      attachments: [{ path: '/workspace/project/a.md', name: 'a.md' }],
    });

    expect(readiness.toolPolicy).toMatchObject({
      webSearch: 'allowed',
      browserFetch: 'allowed',
      fileRead: 'workspaceOnly',
      workspaceEdit: 'proposalOnly',
      providerNativeTools: 'allowed',
    });
    expect(readiness.toolPolicy.approvedRoots).toEqual(['/approved', '/workspace/project']);
    expect(readiness.effectiveAttachments).toEqual([{ path: '/workspace/project/a.md', name: 'a.md' }]);
  });

  it('removes attachments when file read is disabled', () => {
    const readiness = PromptRunRuntimeAccessReadiness.prepare({
      modelAuth: [{
        providerId: 'openai',
        authenticated: true,
        toolPolicy: { fileRead: 'disabled' },
      }],
      attachments: [{ path: '/workspace/project/a.md', name: 'a.md' }],
    });

    expect(readiness.effectiveAttachments).toEqual([]);
  });
});
