import { spawn } from 'node:child_process';
import { constants } from 'node:fs';
import { access, realpath } from 'node:fs/promises';
import { lookup } from 'node:dns/promises';
import { delimiter, isAbsolute, join } from 'node:path';
import type { RuntimeFilesystemSandboxPolicy } from '../../../application/runtime-filesystem-sandbox.js';
import {
  RuntimeHostInvocationAdmission,
  runtimeHostEnvironmentKeyNames,
} from '../../../application/runtime-host-invocation-admission.js';
import type { RuntimeResolvedExecutable } from '../../../application/runtime-host-invocation-admission.js';
import type { RuntimeHostInvocationProfile } from '../../../domain/tooling/runtime-host-invocation-policy.js';
import { isActiveRuntimeNetworkEgressProxyAuthority } from './runtime-network-egress-proxy.js';
import type { RuntimeNetworkEgressProxyAuthority } from './runtime-network-egress-proxy.js';
import {
  RuntimeDriverCancellationError,
  throwIfRuntimeDriverCancelled,
} from '../../../application/runtime-driver-event-admission.js';

export interface CliCommand {
  readonly profile?: RuntimeHostInvocationProfile;
  readonly policyVersion?: 'g2-a1-v1';
  readonly executable: string;
  readonly args: readonly string[];
  readonly env?: NodeJS.ProcessEnv;
  readonly stdin?: string;
  readonly cwd?: string;
  readonly sandbox?: RuntimeFilesystemSandboxPolicy;
  readonly proxyAuthority?: RuntimeNetworkEgressProxyAuthority;
}

export interface CliCommandResult {
  readonly stdout: string;
  readonly stderr: string;
}

export type CliCommandStreamEvent =
  | { readonly kind: 'stdout'; readonly chunk: string }
  | { readonly kind: 'stderr'; readonly chunk: string };

export interface CliCommandRunner {
  run(command: CliCommand, cancellationSignal?: AbortSignal): Promise<CliCommandResult>;
  stream?(
    command: CliCommand,
    cancellationSignal?: AbortSignal,
  ): AsyncIterable<CliCommandStreamEvent>;
}

export interface NodeCliCommandRunnerOptions {
  readonly timeoutMs?: number;
  readonly maxBuffer?: number;
  readonly admission?: RuntimeHostInvocationAdmission;
  readonly spawnProcess?: typeof spawn;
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

function executableSearchPaths(): readonly string[] {
  return [
    ...new Set(
      [
        ...(process.env['PATH'] ?? '').split(delimiter),
        '/opt/homebrew/bin',
        '/usr/local/bin',
        '/usr/bin',
        '/bin',
        process.env['HOME'] ? `${process.env['HOME']}/.local/bin` : undefined,
        process.env['HOME'] ? `${process.env['HOME']}/.npm-global/bin` : undefined,
      ].filter((entry): entry is string => Boolean(entry)),
    ),
  ];
}

async function resolveNodeExecutable(executable: string): Promise<RuntimeResolvedExecutable> {
  const candidates =
    isAbsolute(executable) || executable.includes('/') || executable.includes('\\')
      ? [executable]
      : executableSearchPaths().map(path => join(path, executable));
  for (const candidate of candidates) {
    try {
      await access(candidate, constants.X_OK);
      const canonicalTarget = await realpath(candidate);
      await access(canonicalTarget, constants.X_OK);
      return Object.freeze({
        entrypoint: candidate,
        canonicalTarget,
      });
    } catch {
      continue;
    }
  }
  throw new Error('runtime executable is unavailable');
}

function defaultAdmission(): RuntimeHostInvocationAdmission {
  return new RuntimeHostInvocationAdmission(
    {
      canonicalize: path => realpath(path),
      resolveExecutable: resolveNodeExecutable,
    },
    {
      snapshot: () =>
        Object.fromEntries(
          runtimeHostEnvironmentKeyNames()
            .map(key => [key, process.env[key]] as const)
            .filter((entry): entry is readonly [string, string] => entry[1] !== undefined),
        ),
      pathDelimiter: delimiter,
    },
    {
      resolveAll: async hostname => {
        const answers = await lookup(hostname, { all: true, verbatim: true });
        return answers.map(answer => ({
          address: answer.address,
          family: answer.family as 4 | 6,
        }));
      },
    },
  );
}

function ownDataProxyAuthority(command: CliCommand): unknown {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(command, 'proxyAuthority');
    return descriptor && 'value' in descriptor ? descriptor.value : undefined;
  } catch {
    return undefined;
  }
}

function ownDataProxyUrl(command: CliCommand): string | undefined {
  try {
    const argsDescriptor = Object.getOwnPropertyDescriptor(command, 'args');
    if (!argsDescriptor || !('value' in argsDescriptor) || !Array.isArray(argsDescriptor.value)) {
      return undefined;
    }
    const descriptors = Object.getOwnPropertyDescriptors(
      argsDescriptor.value,
    ) as unknown as PropertyDescriptorMap;
    const length = descriptors['length']?.value;
    if (typeof length !== 'number' || !Number.isInteger(length)) return undefined;
    for (let index = 0; index < length - 1; index += 1) {
      const current = descriptors[String(index)];
      const next = descriptors[String(index + 1)];
      if (
        current &&
        next &&
        'value' in current &&
        current.value === '--proxy' &&
        'value' in next &&
        typeof next.value === 'string'
      ) {
        return next.value;
      }
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export class NodeCliCommandRunner implements CliCommandRunner {
  private readonly admission: RuntimeHostInvocationAdmission;
  private readonly spawnProcess: typeof spawn;

  constructor(private readonly options: NodeCliCommandRunnerOptions = {}) {
    this.admission = options.admission ?? defaultAdmission();
    this.spawnProcess = options.spawnProcess ?? spawn;
  }

  async *stream(
    command: CliCommand,
    cancellationSignal?: AbortSignal,
  ): AsyncIterable<CliCommandStreamEvent> {
    const admitted = await this.admission.admitCommand(
      command,
      isActiveRuntimeNetworkEgressProxyAuthority(
        ownDataProxyAuthority(command),
        ownDataProxyUrl(command),
      ),
    );
    throwIfRuntimeDriverCancelled(cancellationSignal);
    const timeoutMs = this.options.timeoutMs ?? 120_000;
    const maxBuffer = this.options.maxBuffer ?? 1024 * 1024 * 8;
    const child = this.spawnProcess(admitted.executable, [...admitted.args], {
      env: admitted.env,
      cwd: admitted.cwd,
      shell: false,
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
      if (settled) return;
      events.push(event);
      wake();
    };

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      pendingError = new Error(`${admitted.profile} timed out after ${timeoutMs}ms`);
      child.kill('SIGTERM');
      wake();
    }, timeoutMs);

    const abortExecution = () => {
      if (settled) return;
      settled = true;
      events.length = 0;
      pendingError = new RuntimeDriverCancellationError();
      clearTimeout(timer);
      child.kill('SIGTERM');
      wake();
    };
    cancellationSignal?.addEventListener('abort', abortExecution, { once: true });
    if (cancellationSignal?.aborted) abortExecution();

    child.stdout.on('data', chunk => {
      const text = (chunk as Buffer).toString('utf-8');
      stdoutLength += text.length;
      if (stdoutLength > maxBuffer) {
        if (!settled) {
          settled = true;
          pendingError = new Error(`${admitted.profile} output exceeded ${maxBuffer} bytes`);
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

    if (!settled) {
      if (admitted.stdin) child.stdin.write(admitted.stdin);
      child.stdin.end();
    }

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
        throw new CliCommandError(admitted.profile, exitCode, exitSignal, stderr);
      }
    } finally {
      clearTimeout(timer);
      cancellationSignal?.removeEventListener('abort', abortExecution);
      if (!settled) child.kill('SIGTERM');
    }
  }

  async run(command: CliCommand, cancellationSignal?: AbortSignal): Promise<CliCommandResult> {
    const admitted = await this.admission.admitCommand(
      command,
      isActiveRuntimeNetworkEgressProxyAuthority(
        ownDataProxyAuthority(command),
        ownDataProxyUrl(command),
      ),
    );
    throwIfRuntimeDriverCancelled(cancellationSignal);
    const timeoutMs = this.options.timeoutMs ?? 120_000;
    const maxBuffer = this.options.maxBuffer ?? 1024 * 1024 * 8;

    return new Promise<CliCommandResult>((resolve, reject) => {
      const child = this.spawnProcess(admitted.executable, [...admitted.args], {
        env: admitted.env,
        cwd: admitted.cwd,
        shell: false,
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      let stdout = '';
      let stderr = '';
      let settled = false;

      const cleanupCancellation = () => {
        cancellationSignal?.removeEventListener('abort', abortExecution);
      };

      const abortExecution = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        child.kill('SIGTERM');
        cleanupCancellation();
        reject(new RuntimeDriverCancellationError());
      };

      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        child.kill('SIGTERM');
        cleanupCancellation();
        reject(new Error(`${admitted.profile} timed out after ${timeoutMs}ms`));
      }, timeoutMs);

      cancellationSignal?.addEventListener('abort', abortExecution, { once: true });
      if (cancellationSignal?.aborted) abortExecution();

      const collect = (current: string, chunk: Buffer): string => {
        const next = current + chunk.toString('utf-8');
        if (next.length > maxBuffer) {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            child.kill('SIGTERM');
            cleanupCancellation();
            reject(new Error(`${admitted.profile} output exceeded ${maxBuffer} bytes`));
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
        cleanupCancellation();
        reject(err);
      });

      child.on('close', (code, signal) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        cleanupCancellation();
        if (code === 0) {
          resolve({ stdout, stderr });
          return;
        }
        reject(new CliCommandError(admitted.profile, code, signal, stderr));
      });

      if (!settled) {
        if (admitted.stdin) child.stdin.write(admitted.stdin);
        child.stdin.end();
      }
    });
  }
}
