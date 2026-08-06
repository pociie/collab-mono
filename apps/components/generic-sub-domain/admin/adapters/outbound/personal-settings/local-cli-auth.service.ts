import { exec, spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { Injectable } from '@nestjs/common';

const execAsync = promisify(exec);

export type LocalCliTool = 'claude' | 'codex' | 'ollama';

export interface LocalCliAuthStatus {
  found: boolean;
  version?: string;
  authenticated: boolean;
  user?: string;
  modelCatalog?: CodexCliModelCatalog;
}

export interface CodexCliModelCatalog {
  availableModels: string[];
  selectedModel: string;
  revision: string;
}

interface OllamaModel {
  name: string;
  paramSize?: string;
  sizeGb?: string;
}

export function cliEnv(): NodeJS.ProcessEnv {
  const home = process.env['HOME'] ?? process.env['USERPROFILE'] ?? '';
  const extras = [
    '/usr/local/bin',
    '/usr/bin',
    '/bin',
    '/usr/sbin',
    '/sbin',
    '/opt/homebrew/bin',
    '/opt/homebrew/sbin',
    `${home}/.local/bin`,
    `${home}/.npm-global/bin`,
    `${home}/.cargo/bin`,
  ].join(':');
  return { ...process.env, PATH: `${extras}:${process.env['PATH'] ?? ''}` };
}

function isOllamaCloudModel(name: string): boolean {
  return /(?:-cloud|:cloud)$/i.test(name);
}

export function parseOllamaList(stdout: string, cloudOnly = false): OllamaModel[] {
  return stdout
    .split(/\r?\n/)
    .slice(1)
    .map(line => line.trim())
    .filter(Boolean)
    .map((line): OllamaModel | null => {
      const columns = line.split(/\s+/);
      const name = columns[0];
      if (!name || (cloudOnly && !isOllamaCloudModel(name))) return null;
      return {
        name,
        sizeGb:
          columns[2] && columns[2] !== '-' ? `${columns[2]} ${columns[3] ?? ''}`.trim() : undefined,
      };
    })
    .filter((model): model is OllamaModel => Boolean(model));
}

@Injectable()
export class LocalCliAuthService {
  private codexCatalogCache?: { catalog: CodexCliModelCatalog; expiresAt: number };
  private codexCatalogProbe?: Promise<CodexCliModelCatalog>;

  async status(tool: LocalCliTool): Promise<LocalCliAuthStatus> {
    switch (tool) {
      case 'claude':
        return this.getClaudeCliStatus();
      case 'codex':
        return this.getCodexCliStatus();
      case 'ollama':
        return this.getOllamaCliStatus();
    }
  }

  private async getClaudeCliStatus(): Promise<LocalCliAuthStatus> {
    const env = cliEnv();
    try {
      const { stdout } = await execAsync('claude --version 2>/dev/null', { timeout: 4000, env });
      const version = stdout.trim().split('\n')[0] ?? '';

      const home = process.env['HOME'] ?? process.env['USERPROFILE'] ?? '';
      try {
        const raw = await readFile(join(home, '.claude.json'), 'utf-8');
        const cfg = JSON.parse(raw) as {
          oauthAccount?: { emailAddress?: string; accountUuid?: string };
        };
        if (cfg.oauthAccount?.emailAddress) {
          return { found: true, version, authenticated: true, user: cfg.oauthAccount.emailAddress };
        }
      } catch {
        /* credentials not found */
      }

      try {
        const { stdout: statusOut } = await execAsync('claude auth status 2>/dev/null', {
          timeout: 4000,
          env,
        });
        const lower = statusOut.toLowerCase();
        if (
          lower.includes('logged in') ||
          lower.includes('authenticated') ||
          lower.includes('signed in')
        ) {
          return { found: true, version, authenticated: true };
        }
      } catch {
        /* command not available */
      }

      return { found: true, version, authenticated: false };
    } catch {
      return { found: false, authenticated: false };
    }
  }

  private async getCodexCliStatus(): Promise<LocalCliAuthStatus> {
    const env = cliEnv();
    try {
      const { stdout } = await execAsync('codex --version 2>/dev/null', { timeout: 4000, env });
      const version = stdout.trim().split('\n')[0] ?? '';

      try {
        const { stdout: authStdout, stderr: authStderr } = await execAsync('codex login status', {
          timeout: 4000,
          env,
        });
        const lower = `${authStdout}\n${authStderr}`.toLowerCase();
        if (
          !lower.includes('not logged in') &&
          (lower.includes('logged in') ||
            lower.includes('authenticated') ||
            lower.includes('signed in') ||
            lower.includes('using chatgpt') ||
            lower.includes('account'))
        ) {
          const modelCatalog = await this.codexModelCatalog(env).catch(() => undefined);
          return {
            found: true,
            version,
            authenticated: true,
            ...(modelCatalog ? { modelCatalog } : {}),
          };
        }
      } catch {
        /* command not available */
      }

      return { found: true, version, authenticated: false };
    } catch {
      return { found: false, authenticated: false };
    }
  }

  private async getOllamaCliStatus(): Promise<LocalCliAuthStatus> {
    const env = cliEnv();
    try {
      const { stdout } = await execAsync('ollama --version 2>/dev/null', { timeout: 4000, env });
      const version = stdout.trim().split('\n')[0] ?? '';
      try {
        const { stdout: listOut } = await execAsync('ollama list', { timeout: 5000, env });
        if (parseOllamaList(listOut, true).length > 0) {
          return { found: true, version, authenticated: true };
        }
      } catch {
        /* model list unavailable */
      }

      return { found: true, version, authenticated: false };
    } catch {
      return { found: false, authenticated: false };
    }
  }

  private async codexModelCatalog(env: NodeJS.ProcessEnv): Promise<CodexCliModelCatalog> {
    if (this.codexCatalogCache && this.codexCatalogCache.expiresAt > Date.now()) {
      return this.codexCatalogCache.catalog;
    }
    this.codexCatalogProbe ??= probeCodexAppServerModelCatalog(env).finally(() => {
      this.codexCatalogProbe = undefined;
    });
    const catalog = await this.codexCatalogProbe;
    this.codexCatalogCache = { catalog, expiresAt: Date.now() + 30_000 };
    return catalog;
  }
}

type CodexModelListResponse = {
  data?: Array<{
    id?: unknown;
    model?: unknown;
    hidden?: unknown;
    isDefault?: unknown;
  }>;
};

export function parseCodexModelListResult(value: unknown): CodexCliModelCatalog | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const result = value as CodexModelListResponse;
  const rows = Array.isArray(result.data) ? result.data : [];
  const visible = rows.flatMap(row => {
    if (!row || typeof row !== 'object' || row.hidden === true) return [];
    const id =
      typeof row.id === 'string'
        ? row.id.trim()
        : typeof row.model === 'string'
          ? row.model.trim()
          : '';
    if (!id || id.length > 128) return [];
    return [{ id, isDefault: row.isDefault === true }];
  });
  const availableModels = [...new Set(visible.map(model => model.id))];
  if (availableModels.length === 0) return undefined;
  const selectedModel = visible.find(model => model.isDefault)?.id ?? availableModels[0]!;
  const revision = createHash('sha256')
    .update(
      JSON.stringify({ schemaVersion: 'codex/model-catalog/v1', availableModels, selectedModel }),
    )
    .digest('hex');
  return { availableModels, selectedModel, revision };
}

export function probeCodexAppServerModelCatalog(
  env: NodeJS.ProcessEnv = cliEnv(),
  timeoutMs = 8_000,
): Promise<CodexCliModelCatalog> {
  return new Promise((resolve, reject) => {
    const child = spawn('codex', ['app-server', '--listen', 'stdio://'], {
      shell: false,
      stdio: ['pipe', 'pipe', 'pipe'],
      env,
    }) as ChildProcessWithoutNullStreams;
    let buffer = '';
    let settled = false;
    const finish = (error?: Error, catalog?: CodexCliModelCatalog) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      child.stdin.end();
      child.kill();
      if (error) reject(error);
      else if (catalog) resolve(catalog);
      else reject(new Error('Codex App Server returned no model catalog.'));
    };
    const send = (message: unknown) => {
      child.stdin.write(`${JSON.stringify(message)}\n`);
    };
    const timer = setTimeout(
      () => finish(new Error('Codex App Server model catalog timed out.')),
      timeoutMs,
    );
    timer.unref?.();

    child.once('error', error => finish(error));
    child.once('exit', code => {
      if (!settled) {
        finish(new Error(`Codex App Server exited before model/list (${code ?? 'unknown'}).`));
      }
    });
    // The catalog protocol is carried on stdout. Drain diagnostics so a noisy
    // child cannot fill the stderr pipe and stall the bounded probe.
    child.stderr.resume();
    child.stdout.on('data', (chunk: Buffer) => {
      buffer += chunk.toString('utf8');
      for (;;) {
        const newline = buffer.indexOf('\n');
        if (newline < 0) break;
        const line = buffer.slice(0, newline).trim();
        buffer = buffer.slice(newline + 1);
        if (!line) continue;
        let message: {
          id?: unknown;
          result?: unknown;
          error?: { message?: unknown };
        };
        try {
          message = JSON.parse(line) as typeof message;
        } catch {
          continue;
        }
        if (message.id === 1) {
          if (message.error) {
            finish(new Error(String(message.error.message ?? 'Codex initialize failed.')));
            return;
          }
          send({ method: 'initialized', params: {} });
          send({ method: 'model/list', id: 2, params: { limit: 100, includeHidden: false } });
          continue;
        }
        if (message.id === 2) {
          if (message.error) {
            finish(new Error(String(message.error.message ?? 'Codex model/list failed.')));
            return;
          }
          const catalog = parseCodexModelListResult(message.result);
          finish(
            catalog ? undefined : new Error('Codex model/list returned no available models.'),
            catalog,
          );
          return;
        }
      }
    });
    send({
      method: 'initialize',
      id: 1,
      params: {
        clientInfo: {
          name: 'collab_admin_model_catalog',
          title: 'Collab Admin Model Catalog',
          version: '0.1.0',
        },
      },
    });
  });
}
