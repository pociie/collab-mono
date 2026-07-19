import { spawn } from 'node:child_process';
import {
  decideSandboxRead,
  SandboxPathAccess,
  sandboxAllowsExecutable,
} from '../../../application/runtime-filesystem-sandbox.js';
import type { RuntimeFilesystemSandboxPolicy } from '../../../application/runtime-filesystem-sandbox.js';

export interface CliCommand {
  readonly executable: string;
  readonly args: readonly string[];
  readonly env?: NodeJS.ProcessEnv;
  readonly stdin?: string;
  readonly cwd?: string;
  readonly sandbox?: RuntimeFilesystemSandboxPolicy;
}

export interface CliCommandResult {
  readonly stdout: string;
  readonly stderr: string;
}

export type CliCommandStreamEvent =
  | { readonly kind: 'stdout'; readonly chunk: string }
  | { readonly kind: 'stderr'; readonly chunk: string };

export interface CliCommandRunner {
  run(command: CliCommand): Promise<CliCommandResult>;
  stream?(command: CliCommand): AsyncIterable<CliCommandStreamEvent>;
}

export interface NodeCliCommandRunnerOptions {
  readonly timeoutMs?: number;
  readonly maxBuffer?: number;
}

class CliCommandError extends Error {
  constructor(
    readonly executable: string,
    readonly exitCode: number | null,
    readonly signal: NodeJS.Signals | null,
    stderr: string,
  ) {
    const reason = exitCode === null ? `signal ${signal ?? 'unknown'}` : `exit code ${exitCode}`;
    const detail = sanitizeCliStderr(stderr) ? `: ${sanitizeCliStderr(stderr).slice(0, 1600)}` : '';
    super(`${executable} failed with ${reason}${detail}`);
    this.name = 'CliCommandError';
  }
}

function stripTerminalControls(text: string): string {
  return text
    .replace(oscSequencePattern, '')
    .replace(csiSequencePattern, '')
    .replace(escapeSequencePattern, '')
    .replace(/\r/g, '\n')
    .replace(backspacePattern, '')
    .replace(/[⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏]\s*/g, '')
    .replace(/\n{3,}/g, '\n\n');
}

const escapeCharacter = String.fromCharCode(0x1b);
const bellCharacter = String.fromCharCode(0x07);
const backspaceCharacter = String.fromCharCode(0x08);
const escapedEscapeCharacter = escapeRegExp(escapeCharacter);
const escapedBellCharacter = escapeRegExp(bellCharacter);
const escapedBackspaceCharacter = escapeRegExp(backspaceCharacter);

const oscSequencePattern = new RegExp(
  `${escapedEscapeCharacter}\\][^${escapedBellCharacter}]*(?:${escapedBellCharacter}|${escapedEscapeCharacter}\\\\)`,
  'g',
);
const csiSequencePattern = new RegExp(`${escapedEscapeCharacter}\\[[0-?]*[ -/]*[@-~]`, 'g');
const escapeSequencePattern = new RegExp(`${escapedEscapeCharacter}[@-Z\\\\-_]`, 'g');
const backspacePattern = new RegExp(`${escapedBackspaceCharacter}+`, 'g');

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function sanitizeCliStderr(stderr: string): string {
  const clean = stripTerminalControls(stderr);
  const explicitErrors = clean
    .match(/Error:[^\n\r]*/gi)
    ?.map(line => line.trim())
    .filter(Boolean);
  if (explicitErrors && explicitErrors.length > 0) {
    return [...new Set(explicitErrors)].join('\n').trim();
  }

  const lines = clean
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
    .filter(line => !/^pulling manifest\b/i.test(line))
    .filter(line => !/^pulling\b/i.test(line))
    .filter(line => !/^[. ]+$/.test(line));

  const errorLines = lines.filter(line => /^error:/i.test(line));
  const selected = errorLines.length > 0 ? errorLines : lines;
  return [...new Set(selected)].join('\n').trim();
}

function cliEnv(extra: NodeJS.ProcessEnv | undefined): NodeJS.ProcessEnv {
  const commonPaths = [
    '/opt/homebrew/bin',
    '/usr/local/bin',
    `${process.env['HOME'] ?? ''}/.local/bin`,
    `${process.env['HOME'] ?? ''}/.npm-global/bin`,
  ].filter(Boolean);

  return {
    ...process.env,
    ...extra,
    PATH: [...commonPaths, process.env['PATH'] ?? ''].join(':'),
  };
}

function assertSandboxAllowsCommand(command: CliCommand): void {
  const sandbox = command.sandbox;
  if (!sandbox) return;
  if (!sandboxAllowsExecutable(sandbox, command.executable)) {
    throw new Error(`runtime sandbox blocked executable: ${command.executable}`);
  }
  const cwd = command.cwd ?? sandbox.execution.cwd;
  if (cwd) {
    const access = SandboxPathAccess.from(decideSandboxRead(sandbox, cwd));
    if (access.blocked()) {
      throw new Error(`runtime sandbox blocked cwd: ${cwd} (${access.reason()})`);
    }
  }
}

function commandCwd(command: CliCommand): string | undefined {
  return command.cwd ?? command.sandbox?.execution.cwd;
}

export class NodeCliCommandRunner implements CliCommandRunner {
  constructor(private readonly options: NodeCliCommandRunnerOptions = {}) {}

  async *stream(command: CliCommand): AsyncIterable<CliCommandStreamEvent> {
    assertSandboxAllowsCommand(command);
    const timeoutMs = this.options.timeoutMs ?? 120_000;
    const maxBuffer = this.options.maxBuffer ?? 1024 * 1024 * 8;
    const child = spawn(command.executable, [...command.args], {
      env: cliEnv(command.env),
      cwd: commandCwd(command),
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    const events: CliCommandStreamEvent[] = [];
    let stdoutLength = 0;
    let stderr = '';
    let settled = false;
    let exitCode: number | null = null;
    let exitSignal: NodeJS.Signals | null = null;
    let pendingError: Error | undefined;
    let notify: (() => void) | undefined;

    const wake = () => {
      notify?.();
      notify = undefined;
    };

    const push = (event: CliCommandStreamEvent) => {
      events.push(event);
      wake();
    };

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      pendingError = new Error(`${command.executable} timed out after ${timeoutMs}ms`);
      child.kill('SIGTERM');
      wake();
    }, timeoutMs);

    child.stdout.on('data', chunk => {
      const text = (chunk as Buffer).toString('utf-8');
      stdoutLength += text.length;
      if (stdoutLength > maxBuffer) {
        if (!settled) {
          settled = true;
          pendingError = new Error(`${command.executable} output exceeded ${maxBuffer} bytes`);
          clearTimeout(timer);
          child.kill('SIGTERM');
          wake();
        }
        return;
      }
      push({ kind: 'stdout', chunk: text });
    });

    child.stderr.on('data', chunk => {
      const text = (chunk as Buffer).toString('utf-8');
      stderr += text;
      push({ kind: 'stderr', chunk: text });
    });

    child.on('error', err => {
      if (settled) return;
      settled = true;
      pendingError = err;
      clearTimeout(timer);
      wake();
    });

    child.on('close', (code, signal) => {
      if (settled && pendingError) return;
      settled = true;
      exitCode = code;
      exitSignal = signal;
      clearTimeout(timer);
      wake();
    });

    if (command.stdin) child.stdin.write(command.stdin);
    child.stdin.end();

    try {
      while (!settled || events.length > 0) {
        if (events.length === 0) {
          await new Promise<void>(resolve => {
            notify = resolve;
          });
          continue;
        }
        const event = events.shift();
        if (event) yield event;
      }

      if (pendingError) throw pendingError;
      if (exitCode !== 0) {
        throw new CliCommandError(command.executable, exitCode, exitSignal, stderr);
      }
    } finally {
      clearTimeout(timer);
      if (!settled) child.kill('SIGTERM');
    }
  }

  async run(command: CliCommand): Promise<CliCommandResult> {
    assertSandboxAllowsCommand(command);
    const timeoutMs = this.options.timeoutMs ?? 120_000;
    const maxBuffer = this.options.maxBuffer ?? 1024 * 1024 * 8;

    return new Promise<CliCommandResult>((resolve, reject) => {
      const child = spawn(command.executable, [...command.args], {
        env: cliEnv(command.env),
        cwd: commandCwd(command),
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      let stdout = '';
      let stderr = '';
      let settled = false;

      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        child.kill('SIGTERM');
        reject(new Error(`${command.executable} timed out after ${timeoutMs}ms`));
      }, timeoutMs);

      const collect = (current: string, chunk: Buffer): string => {
        const next = current + chunk.toString('utf-8');
        if (next.length > maxBuffer) {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            child.kill('SIGTERM');
            reject(new Error(`${command.executable} output exceeded ${maxBuffer} bytes`));
          }
          return current;
        }
        return next;
      };

      child.stdout.on('data', chunk => {
        stdout = collect(stdout, chunk as Buffer);
      });
      child.stderr.on('data', chunk => {
        stderr = collect(stderr, chunk as Buffer);
      });

      child.on('error', err => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(err);
      });

      child.on('close', (code, signal) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (code === 0) {
          resolve({ stdout, stderr });
          return;
        }
        reject(new CliCommandError(command.executable, code, signal, stderr));
      });

      if (command.stdin) child.stdin.write(command.stdin);
      child.stdin.end();
    });
  }
}
