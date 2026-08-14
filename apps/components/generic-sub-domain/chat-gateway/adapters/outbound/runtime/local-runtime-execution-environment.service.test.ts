import { describe, expect, it } from 'vitest';
import { LocalRuntimeExecutionEnvironmentService } from './local-runtime-execution-environment.service.js';

describe('LocalRuntimeExecutionEnvironmentService', () => {
  it('accepts only supported execution surfaces from configuration', () => {
    expect(
      new LocalRuntimeExecutionEnvironmentService({
        executionSurface: () => 'local_cli',
      }).configuredSurface(),
    ).toBe('local_cli');
    expect(
      new LocalRuntimeExecutionEnvironmentService({
        executionSurface: () => 'openai_agents_sdk',
      }).configuredSurface(),
    ).toBe('openai_agents_sdk');
    expect(
      new LocalRuntimeExecutionEnvironmentService({
        executionSurface: () => 'strands_agents_sdk',
      }).configuredSurface(),
    ).toBe('strands_agents_sdk');
    expect(
      new LocalRuntimeExecutionEnvironmentService({
        executionSurface: () => 'unknown',
      }).configuredSurface(),
    ).toBeUndefined();
  });

  it('enables unified runtime driver only when configured explicitly', () => {
    expect(
      new LocalRuntimeExecutionEnvironmentService({
        executionDriver: () => 'unified',
      }).usesUnifiedRuntimeDriver(),
    ).toBe(true);
    expect(
      new LocalRuntimeExecutionEnvironmentService({
        executionDriver: () => 'legacy',
      }).usesUnifiedRuntimeDriver(),
    ).toBe(false);
  });

  it('builds runtime filesystem sandbox roots from workspace and collab root', () => {
    const sandbox = new LocalRuntimeExecutionEnvironmentService({
      collabRoot: () => '/collab/root',
    }).filesystemSandboxFor({
      workspacePath: '/workspace/project',
      executionSurface: 'openai_agents_sdk',
      toolPolicy: {
        workspaceEdit: 'allowed',
        approvedRoots: ['/workspace/project'],
        providerNativeTools: 'allowed',
      },
    });

    expect(sandbox.execution.surface).toBe('openai_agents_sdk');
    expect(sandbox.mounts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: 'workspace', root: '/workspace/project' }),
        expect.objectContaining({ kind: 'artifact', root: '/collab/root/.collab/artifacts' }),
        expect.objectContaining({ kind: 'session', root: '/workspace/project/.collab/memory' }),
        expect.objectContaining({ kind: 'temp', root: '/workspace/project/.collab/runtime/tmp' }),
      ]),
    );
  });
});
