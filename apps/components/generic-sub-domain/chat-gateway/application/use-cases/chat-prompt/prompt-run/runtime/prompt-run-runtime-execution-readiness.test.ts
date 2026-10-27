import { describe, expect, it, vi } from 'vitest';
import type {
  RuntimeFilesystemSandboxPolicy,
} from '@collab/feature-agent-runtime/read-model';
import type {
  ExecutionSurface,
} from '../../../../ports/outbound/runtime/agent-runtime-driver.js';
import type {
  RuntimeExecutionEnvironment,
} from '../../../../ports/outbound/runtime/runtime-execution-environment.js';
import {
  PromptRunRuntimeExecutionReadiness,
} from './prompt-run-runtime-execution-readiness.js';

describe('PromptRunRuntimeExecutionReadiness', () => {
  it('prepares access policy, execution surface, and sandbox as one prompt-run collaboration', () => {
    const sandboxPolicy: RuntimeFilesystemSandboxPolicy = {
      kind: 'runtime-filesystem-sandbox' as const,
      mode: 'proposal_only' as const,
      workspaceRoot: '/workspace/project',
      readRoots: ['/workspace/project'],
      writeRoots: [],
      mounts: [],
      blockedPatterns: [],
      allowSymlink: false,
      maxReadBytes: 200_000,
      maxWriteBytes: 1_000_000,
      execution: {
        surface: 'local_cli' as const,
        allowedExecutables: [],
        inheritEnvironment: false,
        providerNativeTools: 'disabled' as const,
      },
    };
    const filesystemSandboxFor = vi.fn(() => sandboxPolicy);
    const environment: RuntimeExecutionEnvironment = {
      configuredSurface: vi.fn((): ExecutionSurface => 'local_cli'),
      usesUnifiedRuntimeDriver: vi.fn(() => true),
      filesystemSandboxFor,
    };

    const readiness = PromptRunRuntimeExecutionReadiness.from({
      runtimeExecutionEnvironment: environment,
    }).prepare({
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
    expect(filesystemSandboxFor).toHaveBeenCalledWith({
      workspacePath: '/workspace/project',
      toolPolicy: readiness.toolPolicy,
      executionSurface: 'local_cli',
    });
    expect(readiness).toMatchObject({
      executionSurface: 'local_cli',
      useUnifiedRuntimeDriver: true,
      effectiveAttachments: [{ path: '/workspace/project/a.md', name: 'a.md' }],
    });
  });

  it('returns attachment readiness from runtime access policy', () => {
    const sandboxPolicy: RuntimeFilesystemSandboxPolicy = {
      kind: 'runtime-filesystem-sandbox' as const,
      mode: 'read_only' as const,
      readRoots: [],
      writeRoots: [],
      mounts: [],
      blockedPatterns: [],
      allowSymlink: false,
      maxReadBytes: 200_000,
      maxWriteBytes: 1_000_000,
      execution: {
        surface: 'workflow_ai_client' as const,
        allowedExecutables: [],
        inheritEnvironment: false,
        providerNativeTools: 'disabled' as const,
      },
    };
    const environment: RuntimeExecutionEnvironment = {
      configuredSurface: vi.fn(() => undefined),
      usesUnifiedRuntimeDriver: vi.fn(() => false),
      filesystemSandboxFor: vi.fn(() => sandboxPolicy),
    };

    const readiness = PromptRunRuntimeExecutionReadiness.from({
      runtimeExecutionEnvironment: environment,
    }).prepare({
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
