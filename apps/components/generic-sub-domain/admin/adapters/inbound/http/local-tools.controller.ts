import 'reflect-metadata';
import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Param,
  HttpException,
  HttpStatus,
  Inject,
} from '@nestjs/common';
import {
  cliEnv,
  LocalCliAuthService,
  parseOllamaList,
} from '../../outbound/personal-settings/local-cli-auth.service.js';

const execAsync = promisify(exec);

// ── CLI login process tracker ─────────────────────────────────────────────────
//
// Some CLIs (`codex login`, and presumably `ollama signin`) run a localhost
// callback server themselves — opening the printed URL in a browser is enough,
// the spawned process completes on its own once the browser redirects back.
//
// Claude Code's `claude auth login` instead prints a hosted (non-localhost)
// authorization URL and then blocks on stdin, waiting for the user to paste
// back the code shown on that page. We keep the child's stdin open so we can
// relay that code from the frontend.

interface LoginEntry {
  child: ChildProcessWithoutNullStreams;
  startedAt: number;
  authUrl?: string;
  awaitingCode: boolean;
  output: string;
}

const loginProcesses = new Map<string, LoginEntry>();
const loginResults = new Map<string, { authenticated: boolean; completedAt: number }>();

const URL_RE = /https?:\/\/\S+/;

function feedOutput(entry: LoginEntry, chunk: string) {
  entry.output = (entry.output + chunk).slice(-4000);

  if (!entry.authUrl) {
    const match = entry.output.match(URL_RE);
    if (match) entry.authUrl = match[0].replace(/[)\]>.,]+$/, '');
  }

  if (/paste code|enter.*code|authorization code/i.test(entry.output)) {
    entry.awaitingCode = true;
  }
}

// Cleanup stale process entries after 10 min
setInterval(
  () => {
    const tenMin = 10 * 60 * 1000;
    for (const [tool, p] of loginProcesses) {
      if (Date.now() - p.startedAt > tenMin) {
        p.child.kill();
        loginProcesses.delete(tool);
      }
    }
    const oneHour = 60 * 60 * 1000;
    for (const [tool, result] of loginResults) {
      if (Date.now() - result.completedAt > oneHour) {
        loginResults.delete(tool);
      }
    }
  },
  2 * 60 * 1000,
).unref();

// ── Shared interfaces ─────────────────────────────────────────────────────────

export interface CliAuthStatus {
  found: boolean;
  version?: string;
  authenticated: boolean;
  user?: string;
  modelCatalog?: {
    availableModels: string[];
    selectedModel: string;
    revision: string;
  };
  loginInProgress: boolean;
}

export interface CliLoginInfo {
  running: boolean;
  authUrl?: string;
  awaitingCode: boolean;
}

interface OllamaModel {
  name: string;
  paramSize?: string;
  sizeGb?: string;
}

interface OllamaProbeResult {
  ok: boolean;
  version?: string;
  models: OllamaModel[];
  error?: string;
}

interface OllamaCliModelsResult {
  ok: boolean;
  models: OllamaModel[];
  error?: string;
}

const CLI_TOOLS = ['claude', 'codex', 'ollama'] as const;
type CliTool = (typeof CLI_TOOLS)[number];

const LOGIN_COMMANDS: Record<CliTool, string[]> = {
  claude: ['claude', 'auth', 'login'],
  codex: ['codex', 'login'],
  ollama: ['ollama', 'signin'],
};

// ── Controller ────────────────────────────────────────────────────────────────

@Controller('local-tools')
export class LocalToolsController {
  constructor(@Inject(LocalCliAuthService) private readonly cliAuth: LocalCliAuthService) {}

  // ── CLI: status check ─────────────────────────────────────────────────────

  @Get('cli/:tool/status')
  async cliStatus(@Param('tool') tool: string): Promise<CliAuthStatus> {
    if (!CLI_TOOLS.includes(tool as CliTool)) {
      throw new HttpException('Unknown tool', HttpStatus.BAD_REQUEST);
    }

    const loginInProgress = loginProcesses.has(tool);
    const loginResult = loginResults.get(tool);
    const withLoginResult = (status: Omit<CliAuthStatus, 'loginInProgress'>): CliAuthStatus => ({
      ...status,
      authenticated: status.authenticated || Boolean(loginResult?.authenticated),
      loginInProgress,
    });

    switch (tool as CliTool) {
      case 'claude':
        return withLoginResult(await this.cliAuth.status('claude'));
      case 'codex':
        return withLoginResult(await this.cliAuth.status('codex'));
      case 'ollama':
        return withLoginResult(await this.cliAuth.status('ollama'));
    }
  }

  // ── CLI: login progress (auth URL / waiting-for-pasted-code state) ────────

  @Get('cli/:tool/login-info')
  cliLoginInfo(@Param('tool') tool: string): CliLoginInfo {
    const entry = loginProcesses.get(tool);
    if (!entry) return { running: false, awaitingCode: false };
    return { running: true, authUrl: entry.authUrl, awaitingCode: entry.awaitingCode };
  }

  // ── CLI: trigger browser login ────────────────────────────────────────────

  @Post('cli/:tool/login')
  cliLogin(@Param('tool') tool: string): { started: boolean; alreadyRunning: boolean } {
    if (!CLI_TOOLS.includes(tool as CliTool)) {
      throw new HttpException('Unknown tool', HttpStatus.BAD_REQUEST);
    }

    if (loginProcesses.has(tool)) {
      return { started: true, alreadyRunning: true };
    }

    const [cmd, ...args] = LOGIN_COMMANDS[tool as CliTool];
    const child = spawn(cmd, args, {
      shell: false,
      stdio: ['pipe', 'pipe', 'pipe'],
      env: cliEnv(),
    }) as ChildProcessWithoutNullStreams;

    const entry: LoginEntry = { child, startedAt: Date.now(), awaitingCode: false, output: '' };
    loginProcesses.set(tool, entry);

    child.stdout.on('data', (chunk: Buffer) => feedOutput(entry, chunk.toString()));
    child.stderr.on('data', (chunk: Buffer) => feedOutput(entry, chunk.toString()));

    child.on('exit', code => {
      if (code === 0) {
        loginResults.set(tool, { authenticated: true, completedAt: Date.now() });
      }
      loginProcesses.delete(tool);
    });
    child.on('error', () => loginProcesses.delete(tool));

    return { started: true, alreadyRunning: false };
  }

  // ── CLI: submit a pasted authorization code (Claude's manual-paste flow) ──

  @Post('cli/:tool/submit-code')
  submitCode(@Param('tool') tool: string, @Body() body: { code: string }): { ok: boolean } {
    const entry = loginProcesses.get(tool);
    if (!entry) {
      throw new HttpException('진행 중인 로그인이 없습니다.', HttpStatus.NOT_FOUND);
    }
    const code = body?.code?.trim();
    if (!code) {
      throw new HttpException('code가 필요합니다.', HttpStatus.BAD_REQUEST);
    }

    entry.child.stdin.write(`${code}\n`);
    entry.awaitingCode = false;
    return { ok: true };
  }

  // ── Ollama local probe ────────────────────────────────────────────────────

  @Get('ollama/probe')
  async ollamaProbe(@Query('url') url?: string): Promise<OllamaProbeResult> {
    const baseUrl = (url ?? 'http://localhost:11434').replace(/\/$/, '');

    try {
      const res = await fetch(`${baseUrl}/api/tags`, {
        signal: AbortSignal.timeout(5000),
      });

      if (!res.ok) {
        return { ok: false, models: [], error: `HTTP ${res.status}` };
      }

      const data = (await res.json()) as {
        models?: Array<{
          name: string;
          details?: { parameter_size?: string };
          size?: number;
        }>;
      };

      const models: OllamaModel[] = (data.models ?? []).map(m => ({
        name: m.name,
        paramSize: m.details?.parameter_size,
        sizeGb: m.size != null ? `${(m.size / 1e9).toFixed(1)} GB` : undefined,
      }));

      let version: string | undefined;
      try {
        const vRes = await fetch(`${baseUrl}/api/version`, { signal: AbortSignal.timeout(2000) });
        if (vRes.ok) {
          const v = (await vRes.json()) as { version?: string };
          version = v.version;
        }
      } catch {
        /* optional */
      }

      return { ok: true, version, models };
    } catch (err) {
      return { ok: false, models: [], error: err instanceof Error ? err.message : String(err) };
    }
  }

  @Get('ollama/models')
  async ollamaCliModels(@Query('cloudOnly') cloudOnly?: string): Promise<OllamaCliModelsResult> {
    const onlyCloud = cloudOnly !== 'false';
    try {
      const { stdout } = await execAsync('ollama list', { timeout: 5000, env: cliEnv() });
      return { ok: true, models: parseOllamaList(stdout, onlyCloud) };
    } catch (err) {
      return { ok: false, models: [], error: err instanceof Error ? err.message : String(err) };
    }
  }
}
