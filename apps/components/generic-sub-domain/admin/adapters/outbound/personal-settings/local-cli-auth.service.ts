import { exec } from 'node:child_process';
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
}
