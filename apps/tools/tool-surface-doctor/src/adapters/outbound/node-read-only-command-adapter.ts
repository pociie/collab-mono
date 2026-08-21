import { execFile } from 'node:child_process';

import type {
  ReadOnlyCommand,
  ReadOnlyCommandPort,
  ReadOnlyCommandResult,
} from '../../application/read-only-command-port.js';

const allowed = new Map<string, string>([
  ['orca-status', 'orca\u0000status\u0000--json'],
  ['codex-version', 'codex\u0000--version'],
  ['codex-doctor', 'codex\u0000doctor\u0000--json'],
  ['codex-mcp-list', 'codex\u0000mcp\u0000list'],
]);

const signature = (command: ReadOnlyCommand): string =>
  [command.executable, ...command.args].join('\u0000');

export class NodeReadOnlyCommandAdapter implements ReadOnlyCommandPort {
  async run(command: ReadOnlyCommand): Promise<ReadOnlyCommandResult> {
    if (allowed.get(command.key) !== signature(command)) {
      throw new Error(`command is outside the read-only allowlist: ${command.key}`);
    }
    return await new Promise(resolve => {
      execFile(
        command.executable,
        [...command.args],
        { encoding: 'utf8', timeout: 10_000, maxBuffer: 256 * 1024, shell: false },
        (error, stdout, stderr) => {
          const code =
            error && typeof (error as NodeJS.ErrnoException & { code?: unknown }).code === 'number'
              ? (error as NodeJS.ErrnoException & { code: number }).code
              : error
                ? 127
                : 0;
          resolve({
            exitCode: code,
            stdout: stdout ?? '',
            stderr: stderr ?? '',
            truncated: Boolean(error && /maxBuffer/i.test(error.message)),
          });
        },
      );
    });
  }
}
