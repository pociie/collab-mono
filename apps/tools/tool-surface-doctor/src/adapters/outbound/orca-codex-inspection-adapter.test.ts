import { describe, expect, it } from 'vitest';

import type {
  ReadOnlyCommand,
  ReadOnlyCommandPort,
  ReadOnlyCommandResult,
} from '../../application/read-only-command-port.js';
import { OrcaCodexInspectionAdapter } from './orca-codex-inspection-adapter.js';

class FakeRunner implements ReadOnlyCommandPort {
  readonly seen: ReadOnlyCommand[] = [];

  async run(command: ReadOnlyCommand): Promise<ReadOnlyCommandResult> {
    this.seen.push(command);
    const outputs: Record<ReadOnlyCommand['key'], string> = {
      'orca-status': JSON.stringify({
        result: {
          runtime: {
            state: 'ready',
            appVersion: '1.4.185',
            runtimeId: 'runtime-private',
            capabilities: ['orchestration.contract.v1', 'runtime.status.compat.v1'],
          },
        },
      }),
      'codex-version': 'codex-cli 0.148.0\n',
      'codex-doctor': JSON.stringify({ overall: 'ok', privatePath: '/Users/example' }),
      'codex-mcp-list': 'Name  Command\nopenaiDeveloperDocs  https://developers.openai.com/mcp\n',
    };
    return { exitCode: 0, stdout: outputs[command.key], stderr: '', truncated: false };
  }
}

describe('OrcaCodexInspectionAdapter', () => {
  it('emits only bounded sanitized observations', async () => {
    const runner = new FakeRunner();
    const adapter = new OrcaCodexInspectionAdapter(runner, () => '2026-08-20T10:00:00.000Z');
    const report = await adapter.inspect('orca-codex');

    expect(runner.seen.map(command => command.key)).toEqual([
      'orca-status',
      'codex-version',
      'codex-doctor',
      'codex-mcp-list',
    ]);
    expect(report).toMatchObject({
      kind: 'tool-surface-inspection/v1',
      profile: 'orca-codex',
      authorityEffect: 'none',
      surfaces: {
        orca: {
          available: true,
          appVersion: '1.4.185',
          runtimeState: 'ready',
          advertisedCapabilities: ['orchestration.contract.v1', 'runtime.status.compat.v1'],
        },
        codex: {
          available: true,
          version: '0.148.0',
          doctorCommandSucceeded: true,
          mcpInventoryCommandSucceeded: true,
          configuredMcpServerCount: 1,
        },
      },
    });
    expect(JSON.stringify(report)).not.toContain('runtime-private');
    expect(JSON.stringify(report)).not.toContain('/Users/example');
  });

  it('does not convert command failure into readiness', async () => {
    const runner: ReadOnlyCommandPort = {
      run: async () => ({ exitCode: 127, stdout: '', stderr: 'missing', truncated: false }),
    };
    const report = await new OrcaCodexInspectionAdapter(runner).inspect('orca-codex');
    expect(report.surfaces).toMatchObject({
      orca: { available: false, runtimeState: 'unknown' },
      codex: {
        available: false,
        doctorCommandSucceeded: false,
        mcpInventoryCommandSucceeded: false,
      },
    });
  });
});
