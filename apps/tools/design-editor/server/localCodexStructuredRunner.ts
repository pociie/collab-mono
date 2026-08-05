import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export interface StructuredRunnerInput {
  prompt: string;
  outputSchema: Record<string, unknown>;
  workspaceRoot: string;
  model?: string;
  timeoutMs?: number;
  signal?: AbortSignal;
}

export interface StructuredRunnerResult {
  payload: unknown;
  modelId: string;
}

export type CodexProcessRunner = (input: {
  command: string;
  args: string[];
  cwd: string;
  prompt: string;
  timeoutMs: number;
  signal?: AbortSignal;
}) => Promise<void>;

export async function runLocalCodexStructured(
  input: StructuredRunnerInput,
  processRunner: CodexProcessRunner = runCodexProcess,
): Promise<StructuredRunnerResult> {
  const temporaryRoot = await mkdtemp(join(tmpdir(), 'collab-design-editor-prompt-'));
  const schemaPath = join(temporaryRoot, 'output-schema.json');
  const outputPath = join(temporaryRoot, 'last-message.json');
  const modelId = input.model?.trim() || 'runtime-default';
  try {
    await writeFile(schemaPath, JSON.stringify(input.outputSchema, null, 2), 'utf8');
    const args = [
      'exec',
      '--ephemeral',
      '--sandbox',
      'read-only',
      '--color',
      'never',
      '--cd',
      input.workspaceRoot,
      '--output-schema',
      schemaPath,
      '--output-last-message',
      outputPath,
    ];
    if (input.model?.trim()) args.push('--model', input.model.trim());
    args.push('-');
    await processRunner({
      command: process.env.COLLAB_DESIGN_EDITOR_CODEX_BIN?.trim() || 'codex',
      args,
      cwd: input.workspaceRoot,
      prompt: input.prompt,
      timeoutMs: input.timeoutMs ?? 150_000,
      signal: input.signal,
    });
    const raw = await readFile(outputPath, 'utf8');
    return { payload: JSON.parse(raw), modelId };
  } finally {
    await rm(temporaryRoot, { recursive: true, force: true });
  }
}

async function runCodexProcess(input: {
  command: string;
  args: string[];
  cwd: string;
  prompt: string;
  timeoutMs: number;
  signal?: AbortSignal;
}): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const child = spawn(input.command, input.args, {
      cwd: input.cwd,
      env: allowedLocalCodexEnvironment(process.env),
      stdio: ['pipe', 'ignore', 'pipe'],
    });
    let stderr = '';
    let settled = false;
    const finish = (error?: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      input.signal?.removeEventListener('abort', abort);
      if (error) reject(error);
      else resolve();
    };
    const abort = () => {
      child.kill('SIGTERM');
      finish(new Error('Local Codex structured generation was cancelled with the tool session.'));
    };
    const timer = setTimeout(() => {
      child.kill('SIGTERM');
      finish(new Error(`Local Codex structured generation timed out after ${input.timeoutMs}ms.`));
    }, input.timeoutMs);
    child.stderr.on('data', chunk => {
      stderr = `${stderr}${String(chunk)}`.slice(-8_000);
    });
    child.once('error', error => finish(error));
    child.once('exit', (code, signal) => {
      if (code === 0) {
        finish();
        return;
      }
      const detail = summarizeCodexFailure(stderr, signal);
      finish(new Error(`Local Codex structured generation failed (exit ${code}): ${detail}`));
    });
    child.stdin.once('error', error => finish(error));
    child.stdin.end(input.prompt);
    input.signal?.addEventListener('abort', abort, { once: true });
    if (input.signal?.aborted) abort();
  });
}

const LOCAL_CODEX_ENV_KEYS = [
  'PATH',
  'HOME',
  'CODEX_HOME',
  'LANG',
  'LC_ALL',
  'TMPDIR',
  'SSL_CERT_FILE',
  'SSL_CERT_DIR',
  'HTTP_PROXY',
  'HTTPS_PROXY',
  'NO_PROXY',
] as const;

export function allowedLocalCodexEnvironment(source: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const environment: NodeJS.ProcessEnv = {};
  for (const key of LOCAL_CODEX_ENV_KEYS) {
    const value = source[key];
    if (value !== undefined) environment[key] = value;
  }
  return environment;
}

function summarizeCodexFailure(stderr: string, signal: NodeJS.Signals | null): string {
  const messages = [...stderr.matchAll(/"message"\s*:\s*("(?:[^"\\]|\\.)*")/gu)].map(match => {
    try {
      return JSON.parse(match[1] ?? '""') as string;
    } catch {
      return '';
    }
  });
  const providerMessage = messages.filter(Boolean).at(-1);
  if (providerMessage) return providerMessage.slice(0, 800);
  const conciseError = stderr
    .split(/\r?\n/u)
    .map(line => line.trim())
    .filter(line => /^(?:ERROR|error:)/u.test(line))
    .at(-1);
  return (conciseError || `signal=${signal ?? 'none'}`).slice(0, 800);
}
