import { readFile, stat } from 'node:fs/promises';

import type { EvaluateQualification } from '../../application/evaluate-qualification.js';
import type {
  InspectToolSurface,
  InspectionProfile,
} from '../../application/tool-surface-inspection-port.js';

const maximumInputBytes = 1024 * 1024;

export interface CliFilePort {
  byteLength(path: string): Promise<number>;
  readUtf8(path: string): Promise<string>;
}

export class NodeCliFileAdapter implements CliFilePort {
  async byteLength(path: string): Promise<number> {
    return (await stat(path)).size;
  }

  async readUtf8(path: string): Promise<string> {
    return await readFile(path, 'utf8');
  }
}

export interface CliExecution {
  readonly stdout: string;
  readonly stderr: string;
  readonly exitCode: 0 | 1 | 2;
}

const help = `collab-tool-doctor

Commands:
  capabilities --json
  evaluate --input <qualification.json> --json
  inspect --profile orca-codex --json

All commands are report-only. inspect uses a closed read-only command allowlist.
`;

const json = (value: unknown): string => `${JSON.stringify(value, undefined, 2)}\n`;

const option = (args: readonly string[], name: string): string | undefined => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
};

export class ToolSurfaceDoctorCli {
  constructor(
    private readonly files: CliFilePort,
    private readonly evaluator: EvaluateQualification,
    private readonly inspector: InspectToolSurface,
  ) {}

  async execute(args: readonly string[]): Promise<CliExecution> {
    try {
      const command = args[0];
      if (!command || command === 'help' || command === '--help') {
        return { stdout: help, stderr: '', exitCode: 0 };
      }
      if (!args.includes('--json')) throw new Error('--json is required for agent-safe output');
      if (command === 'capabilities') {
        return {
          stdout: json({
            kind: 'tool-surface-doctor-capabilities/v1',
            commands: ['capabilities', 'evaluate', 'inspect'],
            inspectionProfiles: ['orca-codex'],
            effects: ['read_only'],
            exclusions: [
              'provider_mutation',
              'runtime_activation',
              'task_or_dispatch_mutation',
              'terminal_input_or_release',
              'mcp_configuration_mutation',
              'git_mutation',
              'authority_or_acceptance_effect',
            ],
            authorityEffect: 'none',
          }),
          stderr: '',
          exitCode: 0,
        };
      }
      if (command === 'evaluate') {
        const path = option(args, '--input');
        if (!path) throw new Error('evaluate requires --input <qualification.json>');
        if ((await this.files.byteLength(path)) > maximumInputBytes) {
          throw new Error(`qualification input must not exceed ${maximumInputBytes} bytes`);
        }
        const content = await this.files.readUtf8(path);
        if (new TextEncoder().encode(content).byteLength > maximumInputBytes) {
          throw new Error(`qualification input must not exceed ${maximumInputBytes} bytes`);
        }
        const value: unknown = JSON.parse(content);
        const report = this.evaluator.execute(value);
        return { stdout: json(report), stderr: '', exitCode: report.ok ? 0 : 1 };
      }
      if (command === 'inspect') {
        const profile = option(args, '--profile');
        if (profile !== 'orca-codex') throw new Error('inspect requires --profile orca-codex');
        const report = await this.inspector.execute(profile as InspectionProfile);
        return { stdout: json(report), stderr: '', exitCode: 0 };
      }
      throw new Error(`unknown command: ${command}`);
    } catch (error) {
      return {
        stdout: '',
        stderr: `${error instanceof Error ? error.message : String(error)}\n`,
        exitCode: 2,
      };
    }
  }
}
