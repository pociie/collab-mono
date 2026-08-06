import { access } from 'node:fs/promises';
import { constants } from 'node:fs';
import { delimiter, join } from 'node:path';
import type { WorkflowAIChatInput } from '../../../application/ports/outbound/workflow-ai-client.js';
import type {
  AgentToolCapability,
  AgentToolDescriptor,
  AgentToolResult,
} from '../../../application/tool-runtime/index.js';
import {
  planAgentTools,
  withAgentToolResultContext,
} from '../../../application/tool-runtime/index.js';
import {
  runAfterToolResultHooks,
  runBeforeToolUseHooks,
} from '../../../application/runtime-policy-hooks.js';
import type { CliCommandRunner } from './cli-command-runner.js';
import { fetchUrlWithBrowser } from './browser-fetch.js';
import { openRuntimeNetworkEgressProxy } from './runtime-network-egress-proxy.js';
import {
  resolveRuntimeFilesystemSandboxPolicy,
  RuntimeFilesystemSandboxPolicyResolver,
} from '../../../application/runtime-filesystem-sandbox.js';

type DiscoveredLocalTool = AgentToolDescriptor;

interface LocalToolContextOptions {
  readonly runner: CliCommandRunner;
  readonly discoverTools?: () => Promise<DiscoveredLocalTool[]>;
  readonly browserFetch?: (url: string) => Promise<AgentToolResult>;
}

const MAX_FETCH_BYTES = 120_000;
const TOOL_CAPABILITIES: Record<string, AgentToolCapability> = {
  curl: 'web.fetch',
  wget: 'web.fetch',
  open: 'browser.open',
  xdg_open: 'browser.open',
  git: 'git',
  gh: 'github',
  node: 'node',
  python: 'python',
  python3: 'python',
  claude: 'ai.runtime',
  codex: 'ai.runtime',
  ollama: 'ai.runtime',
};

function pathEntries(): readonly string[] {
  const commonPaths = [
    '/opt/homebrew/bin',
    '/usr/local/bin',
    `${process.env['HOME'] ?? ''}/.local/bin`,
    `${process.env['HOME'] ?? ''}/.npm-global/bin`,
  ].filter(Boolean);

  return [...commonPaths, ...(process.env['PATH'] ?? '').split(delimiter)]
    .map(entry => entry.trim())
    .filter(Boolean);
}

async function isExecutable(path: string): Promise<boolean> {
  try {
    await access(path, constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

async function discoverLocalTools(): Promise<DiscoveredLocalTool[]> {
  const tools = new Map<string, DiscoveredLocalTool>();
  for (const name of Object.keys(TOOL_CAPABILITIES)) {
    for (const dir of pathEntries()) {
      if (tools.has(name)) continue;
      const path = join(dir, name);
      if (await isExecutable(path)) {
        tools.set(name, {
          name,
          executablePath: path,
          capabilities: [TOOL_CAPABILITIES[name] ?? 'local.command'],
        });
      }
    }
  }
  return [...tools.values()].sort((a, b) => a.name.localeCompare(b.name));
}

function compactText(text: string): string {
  const withoutScripts = text
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ');
  const withoutTags = withoutScripts.replace(/<[^>]+>/g, ' ');
  return withoutTags.replace(/\s+/g, ' ').trim();
}

async function fetchUrlWithCurl(
  runner: CliCommandRunner,
  curl: DiscoveredLocalTool,
  url: string,
  input: WorkflowAIChatInput,
): Promise<string> {
  const sandbox = input.runtimeSandbox ?? resolveRuntimeFilesystemSandboxPolicy({
    workspaceRoot: input.toolPolicy?.approvedRoots?.[0],
    toolPolicy: input.toolPolicy,
    surface: 'workflow_ai_client',
  }, new RuntimeFilesystemSandboxPolicyResolver());
  const proxy = await openRuntimeNetworkEgressProxy(url);
  try {
    let result;
    try {
      result = await runner.run({
        profile: 'curl_public_fetch',
        policyVersion: 'g2-a1-v1',
        executable: curl.executablePath,
        args: [
          '-L',
          '--max-redirs',
          '5',
          '--silent',
          '--show-error',
          '--max-time',
          '12',
          '--max-filesize',
          String(MAX_FETCH_BYTES),
          '--compressed',
          '--proto',
          '=http,https',
          '--proto-redir',
          '=http,https',
          '--proxy',
          proxy.authority.serverUrl,
          '--noproxy',
          '',
          '-H',
          'Accept-Language: ko-KR,ko;q=0.9,en-US;q=0.8,en;q=0.7',
          '-A',
          'Collab-Agent/1.0',
          url,
        ],
        sandbox,
        proxyAuthority: proxy.authority,
      });
    } catch (error) {
      throw proxy.failure() ?? error;
    }
    const proxyFailure = proxy.failure();
    if (proxyFailure) throw proxyFailure;
    const raw = result.stdout || result.stderr;
    return compactText(raw).slice(0, MAX_FETCH_BYTES);
  } finally {
    await proxy.close();
  }
}

export async function withLocalToolContext(
  input: WorkflowAIChatInput,
  options: LocalToolContextOptions,
): Promise<WorkflowAIChatInput> {
  const plan = planAgentTools(input);
  if (plan.items.length === 0) return input;

  const tools = await (options.discoverTools ?? discoverLocalTools)();
  const curl = tools.find(tool => tool.name === 'curl' && tool.capabilities.includes('web.fetch'));
  const results: AgentToolResult[] = [];

  const webFetchItems = plan.items.filter(item => item.capability === 'web.fetch');
  if (webFetchItems.length > 0 && !curl) {
    results.push({
      toolName: 'curl',
      capability: 'web.fetch',
      status: 'skipped',
      summary: '웹 조회가 필요하지만 curl 도구를 찾지 못했습니다.',
    });
  }

  if (curl) {
    for (const item of webFetchItems) {
      const guard = runBeforeToolUseHooks(item);
      if (!guard.allowed) {
        if (guard.blockedResult) results.push(guard.blockedResult);
        continue;
      }
      try {
        const text = await fetchUrlWithCurl(options.runner, curl, item.target, input);
        results.push({
          toolName: curl.name,
          capability: 'web.fetch',
          status: text ? 'success' : 'partial',
          target: item.target,
          summary: text
            ? '공개 웹 페이지를 로컬 curl로 조회했습니다.'
            : '응답은 도착했지만 읽을 수 있는 텍스트가 비어 있습니다. JavaScript 렌더링이나 브라우저 확인이 필요할 수 있습니다.',
          content: text || undefined,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        results.push({
          toolName: curl.name,
          capability: 'web.fetch',
          status: 'failed',
          target: item.target,
          summary: '로컬 curl 웹 조회에 실패했습니다. 브라우저 확인이나 다른 웹 도구가 필요할 수 있습니다.',
          error: message,
        });
      }
    }
  }

  const browserFetchItems = plan.items.filter(item => item.capability === 'browser.fetch');
  if (browserFetchItems.length > 0) {
    tools.push({
      name: 'playwright',
      executablePath: 'node:playwright',
      capabilities: ['browser.fetch'],
    });

    for (const item of browserFetchItems) {
      const guard = runBeforeToolUseHooks(item);
      if (!guard.allowed) {
        if (guard.blockedResult) results.push(guard.blockedResult);
        continue;
      }
      results.push(await (options.browserFetch ?? fetchUrlWithBrowser)(item.target));
    }
  }

  const admittedResults = results.map(result => runAfterToolResultHooks(result).result);
  return withAgentToolResultContext(input, { tools, results: admittedResults });
}
