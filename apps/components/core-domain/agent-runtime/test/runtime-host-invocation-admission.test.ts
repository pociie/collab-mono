import { createServer } from 'node:http';
import { request as httpRequest } from 'node:http';
import { execFile } from 'node:child_process';
import { connect } from 'node:net';
import type { AddressInfo } from 'node:net';
import { chmod, mkdtemp, mkdir, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  RuntimeHostInvocationAdmission,
  RuntimeHostInvocationAdmissionError,
} from '../application/runtime-host-invocation-admission.js';
import type { RuntimeAdmittedNetworkTarget } from '../application/runtime-host-invocation-admission.js';
import {
  CODEX_DISABLED_FEATURES,
  codexReadOnlyModelArguments,
  isGloballyRoutableAddress,
  parseRuntimeNetworkUrl,
} from '../domain/tooling/runtime-host-invocation-policy.js';
import type { RuntimeFilesystemSandboxPolicy } from '../application/runtime-filesystem-sandbox.js';
import { NodeCliCommandRunner } from '../adapters/outbound/model-execution/cli-command-runner.js';
import { ClaudeCliModelAdapter } from '../adapters/outbound/model-execution/cli/claude-cli-model-adapter.js';
import { CodexCliModelAdapter } from '../adapters/outbound/model-execution/cli/codex-cli-model-adapter.js';
import { OllamaCliModelAdapter } from '../adapters/outbound/model-execution/cli/ollama-cli-model-adapter.js';
import { openRuntimeNetworkEgressProxy } from '../adapters/outbound/model-execution/runtime-network-egress-proxy.js';
import type { RuntimeNetworkEgressProxy } from '../adapters/outbound/model-execution/runtime-network-egress-proxy.js';
import { fetchUrlWithBrowser } from '../adapters/outbound/model-execution/browser-fetch.js';

const temporaryPaths: string[] = [];

afterEach(async () => {
  await Promise.all(
    temporaryPaths.splice(0).map(path =>
      rm(path, {
        recursive: true,
        force: true,
      }),
    ),
  );
});

function sandbox(root = '/workspace/project'): RuntimeFilesystemSandboxPolicy {
  return {
    kind: 'runtime-filesystem-sandbox',
    mode: 'read_only',
    workspaceRoot: root,
    readRoots: [root],
    writeRoots: [],
    mounts: [
      {
        id: 'codex-home',
        kind: 'approved_root',
        root: `${root}/.codex`,
        access: 'read_only',
        description: 'Pinned Codex authentication root.',
      },
    ],
    blockedPatterns: ['**/.env', '**/secrets/**'],
    allowSymlink: false,
    maxReadBytes: 200_000,
    maxWriteBytes: 1_000_000,
    execution: {
      surface: 'local_cli',
      cwd: root,
      allowedExecutables: ['claude', 'codex', 'ollama', 'curl'],
      inheritEnvironment: true,
      providerNativeTools: 'disabled',
    },
  };
}

function admission(
  input: {
    readonly canonicalize?: (path: string) => Promise<string>;
    readonly resolveExecutable?: (path: string) => Promise<
      | string
      | {
          readonly entrypoint: string;
          readonly canonicalTarget: string;
        }
    >;
    readonly environment?: Readonly<Record<string, string | undefined>>;
    readonly resolveAll?: (
      hostname: string,
    ) => Promise<readonly { readonly address: string; readonly family: 4 | 6 }[]>;
  } = {},
): RuntimeHostInvocationAdmission {
  return new RuntimeHostInvocationAdmission(
    {
      canonicalize: input.canonicalize ?? (async path => path),
      resolveExecutable: async path => {
        const resolved = await (input.resolveExecutable?.(path) ??
          Promise.resolve(path.includes('/') ? path : `/usr/bin/${path}`));
        if (typeof resolved !== 'string') return resolved;
        return {
          entrypoint: resolved,
          canonicalTarget: resolved,
        };
      },
    },
    {
      snapshot: () =>
        input.environment ?? {
          HOME: '/home/runtime',
          PATH: '/usr/bin',
          OPENAI_API_KEY: 'synthetic-test-value',
          HTTP_PROXY: 'http://untrusted.invalid',
        },
    },
    {
      resolveAll:
        input.resolveAll ??
        (async () => [
          {
            address: '93.184.216.34',
            family: 4,
          },
        ]),
    },
  );
}

function commandInput(
  profile: 'claude_model' | 'codex_model' | 'ollama_model',
  root = '/workspace/project',
) {
  if (profile === 'claude_model') {
    return {
      profile,
      policyVersion: 'g2-a1-v1',
      executable: 'claude',
      args: ['-p', '--tools', '', '--safe-mode', '--strict-mcp-config', '--mcp-config', '{}'],
      stdin: 'ordinary prompt',
      cwd: root,
      sandbox: sandbox(root),
    } as const;
  }
  if (profile === 'codex_model') {
    return {
      profile,
      policyVersion: 'g2-a1-v1',
      executable: 'codex',
      args: codexReadOnlyModelArguments({ model: 'gpt-5', json: true }),
      env: { CODEX_HOME: `${root}/.codex` },
      stdin: 'ordinary prompt',
      cwd: root,
      sandbox: sandbox(root),
    } as const;
  }
  return {
    profile,
    policyVersion: 'g2-a1-v1',
    executable: 'ollama',
    args: [
      'run',
      '--nowordwrap',
      '--think=medium',
      '--experimental=false',
      '--experimental-websearch=false',
      '--experimental-yolo=false',
      'qwen3',
      'ordinary prompt',
    ],
    env: {
      TERM: 'dumb',
      NO_COLOR: '1',
      OLLAMA_NOHISTORY: '1',
    },
    cwd: root,
    sandbox: sandbox(root),
  } as const;
}

function versionProbeInput(
  profile: 'claude_version_probe' | 'codex_version_probe' | 'ollama_version_probe',
  root = '/workspace/project',
) {
  return {
    profile,
    policyVersion: 'g2-a1-v1',
    executable:
      profile === 'claude_version_probe'
        ? 'claude'
        : profile === 'codex_version_probe'
          ? 'codex'
          : 'ollama',
    args: ['--version'],
    ...(profile === 'codex_version_probe' ? { env: { CODEX_HOME: `${root}/.codex` } } : {}),
    cwd: root,
    sandbox: sandbox(root),
  } as const;
}

function expectStableFailure(error: unknown): void {
  expect(error).toBeInstanceOf(RuntimeHostInvocationAdmissionError);
  const failure = error as RuntimeHostInvocationAdmissionError;
  expect(failure.message).toBe('runtime host invocation blocked');
  expect(
    JSON.stringify({
      message: failure.message,
      profile: failure.profile,
      category: failure.category,
      reasonCode: failure.reasonCode,
      findingCount: failure.findingCount,
    }),
  ).not.toContain('synthetic-test-value');
}

async function requestThroughProxy(
  proxy: RuntimeNetworkEgressProxy,
  url: string,
): Promise<{ readonly status: number; readonly location?: string }> {
  const proxyUrl = new URL(proxy.authority.serverUrl);
  return new Promise((resolve, reject) => {
    const request = httpRequest(
      {
        host: proxyUrl.hostname,
        port: Number(proxyUrl.port),
        method: 'GET',
        path: url,
        headers: { host: new URL(url).host },
      },
      response => {
        response.resume();
        response.once('end', () =>
          resolve({
            status: response.statusCode ?? 0,
            location: response.headers.location,
          }),
        );
      },
    );
    request.once('error', reject);
    request.end();
  });
}

async function rawProxyExchange(
  proxy: RuntimeNetworkEgressProxy,
  requestText: string,
): Promise<string> {
  const proxyUrl = new URL(proxy.authority.serverUrl);
  const closedRequest = /^Connection:/im.test(requestText)
    ? requestText.replace(/^Connection:\s*([^\r\n]*)/im, 'Connection: $1, close')
    : requestText.replace('\r\n\r\n', '\r\nConnection: close\r\n\r\n');
  return new Promise((resolve, reject) => {
    const socket = connect(Number(proxyUrl.port), proxyUrl.hostname);
    const chunks: Buffer[] = [];
    const timer = setTimeout(() => {
      socket.destroy();
      reject(new Error('loopback proxy exchange timed out'));
    }, 2_000);
    socket.on('data', chunk => chunks.push(Buffer.from(chunk)));
    socket.once('error', reject);
    socket.once('close', () => {
      clearTimeout(timer);
      resolve(Buffer.concat(chunks).toString('utf8'));
    });
    socket.once('connect', () => socket.write(closedRequest));
  });
}

async function openProxyTunnel(
  proxy: RuntimeNetworkEgressProxy,
  authority: string,
): Promise<ReturnType<typeof connect>> {
  const proxyUrl = new URL(proxy.authority.serverUrl);
  return new Promise((resolve, reject) => {
    const socket = connect(Number(proxyUrl.port), proxyUrl.hostname);
    let response = '';
    const timer = setTimeout(() => {
      socket.destroy();
      reject(new Error('loopback tunnel timed out'));
    }, 2_000);
    socket.once('error', reject);
    socket.on('data', chunk => {
      response += chunk.toString('utf8');
      if (response.includes('\r\n\r\n')) {
        clearTimeout(timer);
        socket.removeAllListeners('data');
        resolve(socket);
      }
    });
    socket.once('connect', () => {
      socket.write(`CONNECT ${authority} HTTP/1.1\r\nHost: ${authority}\r\n\r\n`);
    });
  });
}

function browserProxyFixture(
  failure: () => RuntimeHostInvocationAdmissionError | undefined = () => undefined,
): RuntimeNetworkEgressProxy {
  const observed = new Set<string>();
  const proxy: RuntimeNetworkEgressProxy = {
    authority: { serverUrl: 'http://127.0.0.1:32125/' },
    admitUrl: async url => {
      const parsed = new URL(url);
      return {
        protocol: parsed.protocol as 'http:' | 'https:',
        hostname: parsed.hostname,
        port: Number(parsed.port) || (parsed.protocol === 'https:' ? 443 : 80),
        normalizedUrl: parsed.toString(),
        requestPath: `${parsed.pathname}${parsed.search}`,
        selectedAddress: '93.184.216.34',
        addressFamily: 4,
        answerCount: 1,
      };
    },
    observeUrl: async url => {
      const target = await proxy.admitUrl(url);
      observed.add(target.normalizedUrl);
      return target;
    },
    hasObservedUrl: url => observed.has(new URL(url).toString()),
    failure,
    close: vi.fn(async () => undefined),
  };
  return proxy;
}

describe('runtime host invocation admission', () => {
  it('accepts only exact strict command profiles and curates ambient environment', async () => {
    const claude = await admission().admitCommand(commandInput('claude_model'));
    const codex = await admission().admitCommand(commandInput('codex_model'));
    const ollama = await admission().admitCommand(commandInput('ollama_model'));

    expect(claude).toMatchObject({
      executable: '/usr/bin/claude',
      args: ['-p', '--tools', '', '--safe-mode', '--strict-mcp-config', '--mcp-config', '{}'],
      stdin: 'ordinary prompt',
      cwd: '/workspace/project',
    });
    expect(codex).toMatchObject({
      executable: '/usr/bin/codex',
      args: codexReadOnlyModelArguments({ model: 'gpt-5', json: true }),
      stdin: 'ordinary prompt',
    });
    expect(ollama.args).toEqual([
      'run',
      '--nowordwrap',
      '--think=medium',
      '--experimental=false',
      '--experimental-websearch=false',
      '--experimental-yolo=false',
      'qwen3',
      'ordinary prompt',
    ]);
    expect(codex.env).toEqual({
      CODEX_HOME: '/workspace/project/.codex',
      OPENAI_API_KEY: 'synthetic-test-value',
      PATH: '/usr/bin',
    });
    expect(codex.env).not.toHaveProperty('HTTP_PROXY');
  });

  it('admits exact fixed version probes through the runner without provider environment', async () => {
    const spawnProcess = vi.fn(() => {
      const child = new EventEmitter() as EventEmitter & {
        stdin: PassThrough;
        stdout: PassThrough;
        stderr: PassThrough;
        kill(): void;
      };
      child.stdin = new PassThrough();
      child.stdout = new PassThrough();
      child.stderr = new PassThrough();
      child.kill = vi.fn();
      queueMicrotask(() => child.emit('close', 0, null));
      return child;
    });
    const runner = new NodeCliCommandRunner({
      admission: admission({
        environment: {
          PATH: '/usr/bin',
          CODEX_HOME: '/outside/ambient-codex-home',
          ANTHROPIC_API_KEY: 'synthetic-test-value',
          OLLAMA_HOST: 'http://untrusted.invalid',
        },
      }),
      spawnProcess: spawnProcess as never,
    });

    await runner.run(versionProbeInput('claude_version_probe'));
    await runner.run(versionProbeInput('codex_version_probe'));
    await runner.run(versionProbeInput('ollama_version_probe'));

    expect(spawnProcess).toHaveBeenCalledTimes(3);
    expect(spawnProcess).toHaveBeenNthCalledWith(
      1,
      '/usr/bin/claude',
      ['--version'],
      expect.objectContaining({
        cwd: '/workspace/project',
        shell: false,
        env: { PATH: '/usr/bin' },
      }),
    );
    expect(spawnProcess).toHaveBeenNthCalledWith(
      2,
      '/usr/bin/codex',
      ['--version'],
      expect.objectContaining({
        cwd: '/workspace/project',
        shell: false,
        env: { CODEX_HOME: '/workspace/project/.codex', PATH: '/usr/bin' },
      }),
    );
    expect(spawnProcess).toHaveBeenNthCalledWith(
      3,
      '/usr/bin/ollama',
      ['--version'],
      expect.objectContaining({
        cwd: '/workspace/project',
        shell: false,
        env: { PATH: '/usr/bin' },
      }),
    );
  });

  it('admits the bounded Codex all-allowed personal harness shape', async () => {
    const root = '/workspace/project';
    const writableSandbox: RuntimeFilesystemSandboxPolicy = {
      ...sandbox(root),
      mode: 'workspace_write',
      writeRoots: [root],
      mounts: [
        ...sandbox(root).mounts,
        {
          id: 'workspace:project',
          kind: 'workspace',
          root,
          access: 'agent_write',
          description: 'Personal harness workspace.',
        },
      ],
      execution: {
        ...sandbox(root).execution,
        providerNativeTools: 'allowed',
      },
    };
    const command = new CodexCliModelAdapter().commandForText({
      model: 'gpt-5',
      prompt: '서울 날씨를 조사하고 작업 파일을 생성해줘.',
      chatInput: {
        messages: [{ role: 'user', content: '서울 날씨를 조사하고 작업 파일을 생성해줘.' }],
        toolPolicy: {
          executionProfile: 'loosePersonal',
          webSearch: 'allowed',
          browserFetch: 'allowed',
          fileRead: 'workspaceOnly',
          shellCommand: 'allowed',
          workspaceEdit: 'allowed',
          providerNativeTools: 'allowed',
        },
      },
      sandbox: writableSandbox,
    });

    expect(command.args).toContain('workspace-write');
    expect(command.args).toEqual(
      expect.arrayContaining(['--enable', 'standalone_web_search', '--disable', 'apps']),
    );
    expect(command.args).not.toEqual(expect.arrayContaining(['--disable', 'shell_tool']));
    expect(command.args).not.toEqual(expect.arrayContaining(['--disable', 'browser_use']));
    await expect(admission().admitCommand(command)).resolves.toMatchObject({
      args: command.args,
      sandbox: {
        mode: 'workspace_write',
        execution: { providerNativeTools: 'allowed' },
      },
    });
  });

  it.each([
    {
      name: 'wrong executable',
      command: {
        ...versionProbeInput('claude_version_probe'),
        executable: 'ollama',
      },
    },
    {
      name: 'missing version argument',
      command: {
        ...versionProbeInput('claude_version_probe'),
        args: [],
      },
    },
    {
      name: 'extra version argument',
      command: {
        ...versionProbeInput('ollama_version_probe'),
        args: ['--version', '--verbose'],
      },
    },
    {
      name: 'probe stdin',
      command: {
        ...versionProbeInput('claude_version_probe'),
        stdin: 'synthetic-test-value',
      },
    },
    {
      name: 'empty explicit probe environment',
      command: {
        ...versionProbeInput('ollama_version_probe'),
        env: {},
      },
    },
    {
      name: 'provider probe environment',
      command: {
        ...versionProbeInput('claude_version_probe'),
        env: { ANTHROPIC_API_KEY: 'synthetic-test-value' },
      },
    },
    {
      name: 'missing Codex probe home',
      command: {
        ...versionProbeInput('codex_version_probe'),
        env: undefined,
      },
    },
    {
      name: 'Codex probe home outside read roots',
      command: {
        ...versionProbeInput('codex_version_probe'),
        env: { CODEX_HOME: '/outside/codex-home' },
      },
    },
    {
      name: 'missing probe sandbox',
      command: {
        ...versionProbeInput('ollama_version_probe'),
        sandbox: undefined,
      },
    },
    {
      name: 'provider tools enabled for probe',
      command: {
        ...versionProbeInput('claude_version_probe'),
        sandbox: {
          ...sandbox(),
          execution: {
            ...sandbox().execution,
            providerNativeTools: 'allowed' as const,
          },
        },
      },
    },
    {
      name: 'stale probe policy',
      command: {
        ...versionProbeInput('ollama_version_probe'),
        policyVersion: 'g2-a1-v0',
      },
    },
  ])('blocks $name with zero probe spawn', async ({ command }) => {
    const spawnProcess = vi.fn();
    const runner = new NodeCliCommandRunner({
      admission: admission(),
      spawnProcess: spawnProcess as never,
    });

    let runError: unknown;
    try {
      await runner.run(command as never);
    } catch (error) {
      runError = error;
    }

    expectStableFailure(runError);
    expect(spawnProcess).not.toHaveBeenCalled();
  });

  it('preserves canonical probe entrypoint compatibility and rejects target mismatch', async () => {
    const child = new EventEmitter() as EventEmitter & {
      stdin: PassThrough;
      stdout: PassThrough;
      stderr: PassThrough;
      kill(): void;
    };
    child.stdin = new PassThrough();
    child.stdout = new PassThrough();
    child.stderr = new PassThrough();
    child.kill = vi.fn();
    const spawnProcess = vi.fn(() => {
      queueMicrotask(() => child.emit('close', 0, null));
      return child;
    });
    const checked = admission({
      canonicalize: async path => (path === '/usr/bin/claude' ? '/opt/claude/claude.js' : path),
      resolveExecutable: async () => ({
        entrypoint: '/usr/bin/claude',
        canonicalTarget: '/opt/claude/claude.js',
      }),
      environment: {
        PATH: '/usr/bin:/outside/bin',
        HOME: '/outside/home',
        ANTHROPIC_API_KEY: 'synthetic-test-value',
      },
    });
    const runner = new NodeCliCommandRunner({
      admission: checked,
      spawnProcess: spawnProcess as never,
    });

    await runner.run(versionProbeInput('claude_version_probe'));

    expect(spawnProcess).toHaveBeenCalledWith(
      '/opt/claude/claude.js',
      ['--version'],
      expect.objectContaining({
        shell: false,
        env: {
          PATH: '/usr/bin:/opt/claude',
        },
      }),
    );

    const mismatchSpawn = vi.fn();
    const mismatchRunner = new NodeCliCommandRunner({
      admission: admission({
        canonicalize: async path => (path === '/usr/bin/claude' ? '/unexpected/target' : path),
        resolveExecutable: async () => ({
          entrypoint: '/usr/bin/claude',
          canonicalTarget: '/opt/claude/claude.js',
        }),
      }),
      spawnProcess: mismatchSpawn as never,
    });
    await expect(
      mismatchRunner.run(versionProbeInput('claude_version_probe')),
    ).rejects.toMatchObject({
      message: 'runtime host invocation blocked',
      category: 'executable',
      reasonCode: 'path_not_admitted',
    });
    expect(mismatchSpawn).not.toHaveBeenCalled();
  });

  it('admits final strict Claude, Codex, and Ollama argv while denying enabling forms', async () => {
    const policy = sandbox();
    const textInput = {
      model: 'gpt-5',
      prompt: '-prompt-looking-option\n한국어 prompt',
      chatInput: {
        messages: [{ role: 'user' as const, content: 'hello' }],
        reasoningEffort: 'medium' as const,
      },
      sandbox: policy,
    };

    const claude = new ClaudeCliModelAdapter().commandForText(textInput);
    const codex = new CodexCliModelAdapter().commandForText(textInput);
    const ollama = new OllamaCliModelAdapter().commandForText(textInput);

    expect(claude).toMatchObject({
      profile: 'claude_model',
      policyVersion: 'g2-a1-v1',
      args: ['-p', '--tools', '', '--safe-mode', '--strict-mcp-config', '--mcp-config', '{}'],
      stdin: textInput.prompt,
    });
    expect(codex).toMatchObject({
      profile: 'codex_model',
      args: codexReadOnlyModelArguments({
        model: 'gpt-5',
        json: true,
        reasoningEffort: 'medium',
      }),
      stdin: textInput.prompt,
    });
    expect(CODEX_DISABLED_FEATURES).toEqual([
      'shell_tool',
      'unified_exec',
      'shell_snapshot',
      'apps',
      'enable_mcp_apps',
      'plugins',
      'remote_plugin',
      'browser_use',
      'browser_use_external',
      'browser_use_full_cdp_access',
      'in_app_browser',
      'computer_use',
      'image_generation',
      'multi_agent',
      'multi_agent_v2',
      'skill_search',
      'skill_mcp_dependency_install',
      'view_image',
      'standalone_web_search',
      'tool_call_mcp_elicitation',
    ]);
    expect(ollama).toMatchObject({
      profile: 'ollama_model',
      args: [
        'run',
        '--nowordwrap',
        '--think=medium',
        '--experimental=false',
        '--experimental-websearch=false',
        '--experimental-yolo=false',
        'gpt-5',
        `\n${textInput.prompt}`,
      ],
    });

    await expect(admission().admitCommand(claude)).resolves.toMatchObject({
      args: claude.args,
    });
    await expect(admission().admitCommand(codex)).resolves.toMatchObject({
      args: codex.args,
      sandbox: expect.objectContaining({
        execution: expect.objectContaining({ providerNativeTools: 'disabled' }),
      }),
    });
    await expect(admission().admitCommand(ollama)).resolves.toMatchObject({
      args: ollama.args,
    });
    for (const injectedArgs of [
      ['exec', '--dangerously-bypass-approvals-and-sandbox', '-'],
      ['exec', '--config', 'tools.web_search=true', '-'],
      ['exec', '--add-dir', '/workspace/project', '-'],
      ['exec', '--search', '-'],
    ]) {
      await expect(
        admission().admitCommand({ ...codex, args: injectedArgs }),
      ).rejects.toMatchObject({
        category: 'argument',
        reasonCode: 'unknown_argument_shape',
      });
    }
    await expect(
      admission().admitCommand({
        ...claude,
        args: ['-p'],
      }),
    ).rejects.toMatchObject({
      message: 'runtime host invocation blocked',
      category: 'argument',
      reasonCode: 'unknown_argument_shape',
    });
    await expect(
      admission().admitCommand({
        ...ollama,
        args: [
          'run',
          '--nowordwrap',
          '--think=medium',
          '--experimental=true',
          '--experimental-websearch=false',
          '--experimental-yolo=false',
          'gpt-5',
          `\n${textInput.prompt}`,
        ],
      }),
    ).rejects.toMatchObject({
      message: 'runtime host invocation blocked',
      category: 'argument',
      reasonCode: 'unknown_argument_shape',
    });
  });

  it.each([
    {
      name: 'shell executable',
      command: { ...commandInput('claude_model'), executable: 'bash' },
    },
    {
      name: 'missing profile',
      command: { ...commandInput('claude_model'), profile: undefined },
    },
    {
      name: 'stale policy version',
      command: { ...commandInput('claude_model'), policyVersion: 'g2-a1-v0' },
    },
    {
      name: 'missing sandbox',
      command: { ...commandInput('claude_model'), sandbox: undefined },
    },
    {
      name: 'unknown option',
      command: {
        ...commandInput('codex_model'),
        args: ['exec', '--dangerously-bypass-approvals-and-sandbox', '-'],
      },
    },
    {
      name: 'provider-enabling option',
      command: {
        ...commandInput('claude_model'),
        args: [
          '-p',
          '--tools',
          'default',
          '--safe-mode',
          '--strict-mcp-config',
          '--mcp-config',
          '{}',
        ],
      },
    },
    {
      name: 'provider-enabling Ollama option',
      command: {
        ...commandInput('ollama_model'),
        args: [
          'run',
          '--nowordwrap',
          '--think=medium',
          '--experimental=true',
          '--experimental-websearch=false',
          '--experimental-yolo=false',
          'qwen3',
          'ordinary prompt',
        ],
      },
    },
    {
      name: 'unknown environment override',
      command: {
        ...commandInput('codex_model'),
        env: { NODE_OPTIONS: '--require=untrusted' },
      },
    },
    {
      name: 'missing Codex home mount environment',
      command: {
        ...commandInput('codex_model'),
        env: undefined,
      },
    },
    {
      name: 'Codex home outside read roots',
      command: {
        ...commandInput('codex_model'),
        env: { CODEX_HOME: '/outside/codex-home' },
      },
    },
    {
      name: 'Codex home plus broad home override',
      command: {
        ...commandInput('codex_model'),
        env: {
          CODEX_HOME: '/workspace/project/.codex',
          HOME: '/workspace/project',
        },
      },
    },
    {
      name: 'option-like Ollama prompt',
      command: {
        ...commandInput('ollama_model'),
        args: [
          'run',
          '--nowordwrap',
          '--think=medium',
          '--experimental=false',
          '--experimental-websearch=false',
          '--experimental-yolo=false',
          'qwen3',
          '--experimental',
        ],
      },
    },
  ])('blocks $name before either spawn edge', async ({ command }) => {
    const spawnProcess = vi.fn();
    const runner = new NodeCliCommandRunner({
      admission: admission(),
      spawnProcess: spawnProcess as never,
    });

    let runError: unknown;
    try {
      await runner.run(command as never);
    } catch (error) {
      runError = error;
    }
    let streamError: unknown;
    try {
      for await (const _event of runner.stream(command as never)) {
        // Rejection must occur before the iterator can yield.
      }
    } catch (error) {
      streamError = error;
    }

    expectStableFailure(runError);
    expectStableFailure(streamError);
    expect(spawnProcess).not.toHaveBeenCalled();
  });

  it('passes one admitted command to spawn with shell disabled and curated inputs', async () => {
    const child = new EventEmitter() as EventEmitter & {
      stdin: PassThrough;
      stdout: PassThrough;
      stderr: PassThrough;
      kill(): void;
    };
    child.stdin = new PassThrough();
    child.stdout = new PassThrough();
    child.stderr = new PassThrough();
    child.kill = vi.fn();
    const spawnProcess = vi.fn(() => {
      queueMicrotask(() => child.emit('close', 0, null));
      return child;
    });
    const runner = new NodeCliCommandRunner({
      admission: admission(),
      spawnProcess: spawnProcess as never,
    });

    await expect(runner.run(commandInput('codex_model'))).resolves.toEqual({
      stdout: '',
      stderr: '',
    });
    expect(spawnProcess).toHaveBeenCalledOnce();
    expect(spawnProcess).toHaveBeenCalledWith(
      '/usr/bin/codex',
      codexReadOnlyModelArguments({ model: 'gpt-5', json: true }),
      expect.objectContaining({
        cwd: '/workspace/project',
        shell: false,
        env: {
          CODEX_HOME: '/workspace/project/.codex',
          OPENAI_API_KEY: 'synthetic-test-value',
          PATH: '/usr/bin',
        },
      }),
    );
  });

  it('canonicalizes an admitted strict Claude stream path operand', async () => {
    const checked = admission({
      canonicalize: async path =>
        path === '/workspace/project/source' ? '/workspace/project/canonical-source' : path,
    });

    await expect(
      checked.admitCommand({
        profile: 'claude_model',
        policyVersion: 'g2-a1-v1',
        executable: 'claude',
        args: [
          '-p',
          '--verbose',
          '--output-format',
          'stream-json',
          '--include-partial-messages',
          '--tools',
          '',
          '--safe-mode',
          '--strict-mcp-config',
          '--mcp-config',
          '{}',
          '--add-dir',
          '/workspace/project/source',
        ],
        stdin: 'ordinary prompt',
        cwd: '/workspace/project',
        sandbox: sandbox(),
      }),
    ).resolves.toMatchObject({
      args: [
        '-p',
        '--verbose',
        '--output-format',
        'stream-json',
        '--include-partial-messages',
        '--tools',
        '',
        '--safe-mode',
        '--strict-mcp-config',
        '--mcp-config',
        '{}',
        '--add-dir',
        '/workspace/project/canonical-source',
      ],
    });
  });

  it('canonicalizes cwd and declared path operands and blocks a symlink escape', async () => {
    const root = await mkdtemp(join(tmpdir(), 'runtime-host-admission-'));
    temporaryPaths.push(root);
    const workspace = join(root, 'workspace');
    const outside = join(root, 'outside');
    await mkdir(workspace);
    await mkdir(outside);
    await symlink(outside, join(workspace, 'escape'));
    let resolveCalls = 0;
    const checked = admission({
      canonicalize: path => realpath(path),
      resolveExecutable: async () => {
        resolveCalls += 1;
        return '/usr/bin/claude';
      },
    });
    const spawnProcess = vi.fn();
    const runner = new NodeCliCommandRunner({
      admission: checked,
      spawnProcess: spawnProcess as never,
    });

    await expect(
      runner.run({
        profile: 'claude_model',
        policyVersion: 'g2-a1-v1',
        executable: 'claude',
        args: [
          '-p',
          '--verbose',
          '--output-format',
          'stream-json',
          '--include-partial-messages',
          '--tools',
          '',
          '--safe-mode',
          '--strict-mcp-config',
          '--mcp-config',
          '{}',
          '--add-dir',
          join(workspace, 'escape'),
        ],
        stdin: 'prompt',
        cwd: workspace,
        sandbox: sandbox(workspace),
      }),
    ).rejects.toMatchObject({
      message: 'runtime host invocation blocked',
      category: 'path',
      reasonCode: 'path_not_admitted',
    });
    expect(resolveCalls).toBe(1);
    expect(spawnProcess).not.toHaveBeenCalled();
  });

  it('contains hostile command getters without invoking a spawn', async () => {
    const spawnProcess = vi.fn();
    const runner = new NodeCliCommandRunner({
      admission: admission(),
      spawnProcess: spawnProcess as never,
    });
    let getterCalls = 0;
    const hostile = {
      executable: 'codex',
      args: ['exec', '--model', 'gpt-5', '-'],
      sandbox: sandbox(),
      get profile() {
        getterCalls += 1;
        throw new Error('synthetic-test-value');
      },
    };

    await expect(runner.run(hostile as never)).rejects.toMatchObject({
      message: 'runtime host invocation blocked',
    });
    expect(getterCalls).toBe(0);
    expect(spawnProcess).not.toHaveBeenCalled();
  });

  it('does not invoke hostile argv accessors while rejecting the command', async () => {
    const spawnProcess = vi.fn();
    const runner = new NodeCliCommandRunner({
      admission: admission(),
      spawnProcess: spawnProcess as never,
    });
    let getterCalls = 0;
    const args = ['placeholder'];
    Object.defineProperty(args, '0', {
      enumerable: true,
      get() {
        getterCalls += 1;
        throw new Error('synthetic-test-value');
      },
    });

    await expect(
      runner.run({
        ...commandInput('codex_model'),
        args,
      }),
    ).rejects.toMatchObject({
      message: 'runtime host invocation blocked',
    });
    expect(getterCalls).toBe(0);
    expect(spawnProcess).not.toHaveBeenCalled();
  });

  it('binds the installed entrypoint name to a differently named canonical target', async () => {
    const checked = admission({
      canonicalize: async path =>
        path === '/usr/bin/codex' ? '/opt/codex/codex-aarch64-apple-darwin' : path,
      resolveExecutable: async () => ({
        entrypoint: '/usr/bin/codex',
        canonicalTarget: '/opt/codex/codex-aarch64-apple-darwin',
      }),
      environment: {
        PATH: '/usr/bin:/untrusted/bin',
        HOME: '/untrusted/home',
      },
    });

    await expect(checked.admitCommand(commandInput('codex_model'))).resolves.toMatchObject({
      executable: '/opt/codex/codex-aarch64-apple-darwin',
      env: {
        CODEX_HOME: '/workspace/project/.codex',
        PATH: '/usr/bin:/opt/codex',
      },
    });
  });

  it('resolves installed Claude, Codex, and Ollama probe entrypoints without a model call', async () => {
    const spawnProcess = vi.fn((_executable: string, args: readonly string[]) => {
      expect(args).toEqual(['--version']);
      const child = new EventEmitter() as EventEmitter & {
        stdin: PassThrough;
        stdout: PassThrough;
        stderr: PassThrough;
        kill(): void;
      };
      child.stdin = new PassThrough();
      child.stdout = new PassThrough();
      child.stderr = new PassThrough();
      child.kill = vi.fn();
      queueMicrotask(() => child.emit('close', 0, null));
      return child;
    });
    const runner = new NodeCliCommandRunner({
      admission: admission(),
      spawnProcess: spawnProcess as never,
    });
    const root = process.cwd();

    await runner.run({
      ...versionProbeInput('claude_version_probe', root),
      cwd: root,
      sandbox: sandbox(root),
    });
    await runner.run({
      ...versionProbeInput('codex_version_probe', root),
      cwd: root,
      sandbox: sandbox(root),
    });
    await runner.run({
      ...versionProbeInput('ollama_version_probe', root),
      cwd: root,
      sandbox: sandbox(root),
    });

    expect(spawnProcess).toHaveBeenCalledTimes(3);
    expect(spawnProcess.mock.calls[0]?.[0]).toMatch(/claude(?:\.exe)?$/);
    expect(spawnProcess.mock.calls[1]?.[0]).toMatch(/codex(?:-aarch64-apple-darwin)?$/);
    expect(spawnProcess.mock.calls[2]?.[0]).toMatch(/ollama$/);
  });

  it('resolves a bare executable from ambient PATH before fallback directories', async () => {
    const root = await mkdtemp(join(tmpdir(), 'collab-runtime-path-'));
    temporaryPaths.push(root);
    const ambientBin = join(root, 'ambient-bin');
    const fallbackHome = join(root, 'fallback-home');
    const fallbackBin = join(fallbackHome, '.local', 'bin');
    await Promise.all([
      mkdir(ambientBin, { recursive: true }),
      mkdir(fallbackBin, { recursive: true }),
      mkdir(join(root, '.codex'), { recursive: true }),
    ]);
    const ambientCodex = join(ambientBin, 'codex');
    const fallbackCodex = join(fallbackBin, 'codex');
    await Promise.all([
      writeFile(ambientCodex, '#!/bin/sh\n', 'utf8'),
      writeFile(fallbackCodex, '#!/bin/sh\n', 'utf8'),
    ]);
    await Promise.all([chmod(ambientCodex, 0o755), chmod(fallbackCodex, 0o755)]);

    const previousPath = process.env['PATH'];
    const previousHome = process.env['HOME'];
    process.env['PATH'] = ambientBin;
    process.env['HOME'] = fallbackHome;
    const spawnProcess = vi.fn(() => {
      const child = new EventEmitter() as EventEmitter & {
        stdin: PassThrough;
        stdout: PassThrough;
        stderr: PassThrough;
        kill(): void;
      };
      child.stdin = new PassThrough();
      child.stdout = new PassThrough();
      child.stderr = new PassThrough();
      child.kill = vi.fn();
      queueMicrotask(() => child.emit('close', 0, null));
      return child;
    });

    try {
      const runner = new NodeCliCommandRunner({ spawnProcess: spawnProcess as never });
      await runner.run(versionProbeInput('codex_version_probe', root));
      expect(spawnProcess).toHaveBeenCalledWith(
        await realpath(ambientCodex),
        ['--version'],
        expect.objectContaining({ shell: false }),
      );
    } finally {
      if (previousPath === undefined) delete process.env['PATH'];
      else process.env['PATH'] = previousPath;
      if (previousHome === undefined) delete process.env['HOME'];
      else process.env['HOME'] = previousHome;
    }
  });

  it('preserves installed Claude, Codex, and Ollama entrypoint compatibility', async () => {
    const spawnedExecutables: string[] = [];
    const spawnProcess = vi.fn((executable: string) => {
      spawnedExecutables.push(executable);
      const child = new EventEmitter() as EventEmitter & {
        stdin: PassThrough;
        stdout: PassThrough;
        stderr: PassThrough;
        kill(): void;
      };
      child.stdin = new PassThrough();
      child.stdout = new PassThrough();
      child.stderr = new PassThrough();
      child.kill = vi.fn();
      queueMicrotask(() => child.emit('close', 0, null));
      return child;
    });
    const runner = new NodeCliCommandRunner({
      admission: admission(),
      spawnProcess: spawnProcess as never,
    });
    const root = process.cwd();

    for (const profile of ['claude_model', 'codex_model', 'ollama_model'] as const) {
      await runner.run({
        ...commandInput(profile, root),
        cwd: root,
        sandbox: sandbox(root),
      });
    }

    expect(spawnedExecutables).toHaveLength(3);
    expect(spawnedExecutables[0]).toMatch(/claude(?:\.exe)?$/);
    expect(spawnedExecutables[1]).toMatch(/codex(?:-aarch64-apple-darwin)?$/);
    expect(spawnedExecutables[2]).toMatch(/ollama$/);
  });

  it('rejects an executable when entrypoint provenance does not match its canonical target', async () => {
    const checked = admission({
      canonicalize: async path => (path === '/usr/bin/claude' ? '/unexpected/target' : path),
      resolveExecutable: async () => ({
        entrypoint: '/usr/bin/claude',
        canonicalTarget: '/approved/claude.exe',
      }),
    });

    await expect(checked.admitCommand(commandInput('claude_model'))).rejects.toMatchObject({
      message: 'runtime host invocation blocked',
      category: 'executable',
      reasonCode: 'path_not_admitted',
    });
  });

  it('snapshots nested sandbox material without invoking accessors', async () => {
    let getterCalls = 0;
    const hostile = { ...sandbox() };
    Object.defineProperty(hostile, 'readRoots', {
      enumerable: true,
      get() {
        getterCalls += 1;
        throw new Error('synthetic-test-value');
      },
    });

    await expect(
      admission().admitCommand({
        ...commandInput('codex_model'),
        sandbox: hostile,
      }),
    ).rejects.toMatchObject({
      message: 'runtime host invocation blocked',
    });
    expect(getterCalls).toBe(0);
  });

  it('rejects accessor-backed ambient environment without invoking it', async () => {
    let getterCalls = 0;
    const environment = {};
    Object.defineProperty(environment, 'PATH', {
      enumerable: true,
      get() {
        getterCalls += 1;
        throw new Error('synthetic-test-value');
      },
    });

    await expect(
      admission({
        environment,
      }).admitCommand(commandInput('codex_model')),
    ).rejects.toMatchObject({
      message: 'runtime host invocation blocked',
      category: 'environment',
      reasonCode: 'invalid_environment',
    });
    expect(getterCalls).toBe(0);
  });

  it('admits canonical sandbox paths and removes outside path-bearing environment', async () => {
    const checked = admission({
      environment: {
        HOME: '/outside/home',
        CODEX_HOME: '/outside/codex-home',
        TMPDIR: '/outside/tmp',
        PATH: '/outside/bin:/usr/bin:/usr/bin',
        SSL_CERT_FILE: '/outside/certificate.pem',
        OPENAI_API_KEY: 'synthetic-test-value',
      },
    });

    const admitted = await checked.admitCommand(commandInput('codex_model'));

    expect(admitted.env).toEqual({
      CODEX_HOME: '/workspace/project/.codex',
      OPENAI_API_KEY: 'synthetic-test-value',
      PATH: '/usr/bin',
    });
    expect(Object.values(admitted.env)).not.toContain('/outside/home');
    expect(Object.values(admitted.env)).not.toContain('/outside/codex-home');
    expect(Object.values(admitted.env)).not.toContain('/outside/tmp');
    expect(Object.values(admitted.env)).not.toContain('/outside/certificate.pem');
  });

  it('omits empty optional provider environment values so Codex CLI login remains authoritative', async () => {
    const checked = admission({
      environment: {
        PATH: '/usr/bin',
        OPENAI_API_KEY: '',
        OPENAI_BASE_URL: '',
      },
    });

    const admitted = await checked.admitCommand(commandInput('codex_model'));

    expect(admitted.env).toEqual({
      CODEX_HOME: '/workspace/project/.codex',
      PATH: '/usr/bin',
    });
  });

  it('passes CODEX_HOME only to Codex profiles when it is inside a sandbox read root', async () => {
    const checked = admission({
      environment: {
        HOME: '/workspace/project',
        PATH: '/usr/bin',
        CODEX_HOME: '/workspace/project/.codex',
      },
    });

    const codex = await checked.admitCommand(commandInput('codex_model'));
    expect(codex.env).toEqual({
      CODEX_HOME: '/workspace/project/.codex',
      PATH: '/usr/bin',
    });
    await expect(checked.admitCommand(commandInput('claude_model'))).resolves.toMatchObject({
      env: { HOME: '/workspace/project', PATH: '/usr/bin' },
    });
  });

  it('preserves a path-bearing environment value only inside the canonical sandbox', async () => {
    const checked = admission({
      environment: {
        HOME: '/workspace/project',
        PATH: '/usr/bin',
      },
    });

    await expect(checked.admitCommand(commandInput('claude_model'))).resolves.toMatchObject({
      env: {
        HOME: '/workspace/project',
        PATH: '/usr/bin',
      },
    });
  });
});

describe('runtime network admission and pinned proxy', () => {
  it('rejects special-use IP ranges and accepts representative global addresses', () => {
    expect(isGloballyRoutableAddress('127.0.0.1', 4)).toBe(false);
    expect(isGloballyRoutableAddress('10.1.2.3', 4)).toBe(false);
    expect(isGloballyRoutableAddress('169.254.1.2', 4)).toBe(false);
    expect(isGloballyRoutableAddress('192.0.2.2', 4)).toBe(false);
    expect(isGloballyRoutableAddress('::ffff:127.0.0.1', 6)).toBe(false);
    expect(isGloballyRoutableAddress('fc00::1', 6)).toBe(false);
    expect(isGloballyRoutableAddress('2001:db8::1', 6)).toBe(false);
    expect(isGloballyRoutableAddress('2001::1', 6)).toBe(false);
    expect(isGloballyRoutableAddress('2001:2::1', 6)).toBe(false);
    expect(isGloballyRoutableAddress('2001:10::1', 6)).toBe(false);
    expect(isGloballyRoutableAddress('2001:20::1', 6)).toBe(false);
    expect(isGloballyRoutableAddress('2002:7f00:1::1', 6)).toBe(false);
    expect(isGloballyRoutableAddress('3fff::1', 6)).toBe(false);
    expect(isGloballyRoutableAddress('::ffff:7f00:1', 6)).toBe(false);
    expect(isGloballyRoutableAddress('2606:4700:4700::1111%eth0', 6)).toBe(false);
    expect(isGloballyRoutableAddress('93.184.216.34', 4)).toBe(true);
    expect(isGloballyRoutableAddress('2606:4700:4700::1111', 6)).toBe(true);
    expect(isGloballyRoutableAddress('2606:4700:4700:0000:0000:0000:0000:1111', 6)).toBe(true);
  });

  it('deduplicates equivalent DNS answers before selection and evidence counts', async () => {
    const checked = admission({
      resolveAll: async () => [
        { address: '2606:4700:4700::1111', family: 6 },
        {
          address: '2606:4700:4700:0000:0000:0000:0000:1111',
          family: 6,
        },
      ],
    });

    await expect(checked.admitNetworkUrl('https://public.invalid/')).resolves.toMatchObject({
      selectedAddress: '2606:4700:4700::1111',
      addressFamily: 6,
      answerCount: 1,
    });
  });

  it('blocks credentials, local names, private literals, and mixed DNS before connect', async () => {
    let dnsCalls = 0;
    const checked = admission({
      resolveAll: async () => {
        dnsCalls += 1;
        return [
          { address: '93.184.216.34', family: 4 },
          { address: '10.0.0.7', family: 4 },
        ];
      },
    });

    expect(parseRuntimeNetworkUrl('file:///workspace/file')).toMatchObject({
      decision: 'block',
    });
    await expect(checked.admitNetworkUrl('http://127.0.0.1/')).rejects.toMatchObject({
      reasonCode: 'non_global_address_denied',
    });
    await expect(checked.admitNetworkUrl('https://localhost/')).rejects.toMatchObject({
      reasonCode: 'local_hostname_denied',
    });
    await expect(checked.admitNetworkUrl('https://user:pass@example.com/')).rejects.toMatchObject({
      reasonCode: 'url_credentials_denied',
    });
    await expect(checked.admitNetworkUrl('https://public.invalid/')).rejects.toMatchObject({
      reasonCode: 'non_global_address_denied',
      findingCount: 2,
    });
    expect(dnsCalls).toBe(1);
  });

  it('pins an admitted public source and blocks a private redirect before connector use', async () => {
    const origin = createServer((_request, response) => {
      response.writeHead(302, { location: 'http://private.invalid/' });
      response.end();
    });
    await new Promise<void>(resolve => origin.listen(0, '127.0.0.1', resolve));
    const originPort = (origin.address() as AddressInfo).port;
    let publicConnects = 0;
    let privateConnects = 0;
    const fakeAdmission = {
      admitNetworkUrl: async (url: string): Promise<RuntimeAdmittedNetworkTarget> => {
        const parsed = new URL(url);
        if (parsed.hostname === 'private.invalid') {
          throw new RuntimeHostInvocationAdmissionError({
            profile: 'curl_public_fetch',
            category: 'address',
            reasonCode: 'non_global_address_denied',
            findingCount: 1,
          });
        }
        return {
          protocol: 'http:',
          hostname: parsed.hostname,
          port: originPort,
          normalizedUrl: parsed.toString(),
          requestPath: `${parsed.pathname}${parsed.search}`,
          selectedAddress: '127.0.0.1',
          addressFamily: 4,
          answerCount: 1,
        };
      },
    } as RuntimeHostInvocationAdmission;
    const proxy = await openRuntimeNetworkEgressProxy('http://public.invalid/', {
      admission: fakeAdmission,
      connect: async target => {
        if (target.hostname === 'private.invalid') privateConnects += 1;
        else publicConnects += 1;
        return new Promise((resolve, reject) => {
          const socket = connect(originPort, '127.0.0.1', () => resolve(socket));
          socket.once('error', reject);
        });
      },
    });
    try {
      const first = await requestThroughProxy(proxy, 'http://public.invalid/');
      expect(first).toEqual({
        status: 302,
        location: 'http://private.invalid/',
      });
      const second = await requestThroughProxy(proxy, first.location!);
      expect(second.status).toBe(502);
      expect(publicConnects).toBe(1);
      expect(privateConnects).toBe(0);
      expect(proxy.failure()).toMatchObject({
        message: 'runtime host invocation blocked',
        category: 'address',
      });
    } finally {
      await proxy.close();
      await new Promise<void>(resolve => origin.close(() => resolve()));
    }
  });

  it('forces installed curl redirects through the proxy without a private-host bypass', async () => {
    const origin = createServer((_request, response) => {
      response.writeHead(302, { location: 'http://private.invalid/' });
      response.end();
    });
    await new Promise<void>(resolve => origin.listen(0, '127.0.0.1', resolve));
    const originPort = (origin.address() as AddressInfo).port;
    let publicConnects = 0;
    let privateConnects = 0;
    const fakeAdmission = {
      admitNetworkUrl: async (url: string): Promise<RuntimeAdmittedNetworkTarget> => {
        const parsed = new URL(url);
        if (parsed.hostname === 'private.invalid') {
          throw new RuntimeHostInvocationAdmissionError({
            profile: 'curl_public_fetch',
            category: 'address',
            reasonCode: 'non_global_address_denied',
            findingCount: 1,
          });
        }
        return {
          protocol: 'http:',
          hostname: parsed.hostname,
          port: originPort,
          normalizedUrl: parsed.toString(),
          requestPath: `${parsed.pathname}${parsed.search}`,
          selectedAddress: '127.0.0.1',
          addressFamily: 4,
          answerCount: 1,
        };
      },
    } as RuntimeHostInvocationAdmission;
    const proxy = await openRuntimeNetworkEgressProxy('http://public.invalid/', {
      admission: fakeAdmission,
      connect: async target => {
        if (target.hostname === 'private.invalid') privateConnects += 1;
        else publicConnects += 1;
        return new Promise((resolve, reject) => {
          const socket = connect(originPort, '127.0.0.1', () => resolve(socket));
          socket.once('error', reject);
        });
      },
    });
    try {
      await new Promise<void>((resolve, reject) => {
        execFile(
          'curl',
          [
            '-L',
            '--max-redirs',
            '2',
            '--silent',
            '--show-error',
            '--proxy',
            proxy.authority.serverUrl,
            '--noproxy',
            '',
            '--proto',
            '=http,https',
            '--proto-redir',
            '=http,https',
            'http://public.invalid/',
          ],
          { timeout: 5_000 },
          error => {
            if (error) reject(error);
            else resolve();
          },
        );
      });
      expect(publicConnects).toBe(1);
      expect(privateConnects).toBe(0);
      expect(proxy.failure()).toMatchObject({
        reasonCode: 'non_global_address_denied',
      });
    } finally {
      await proxy.close();
      await new Promise<void>(resolve => origin.close(() => resolve()));
    }
  });

  it('strips request and response hop-by-hop headers without a trailer crash', async () => {
    let receivedHeaders: Record<string, string | string[] | undefined> | undefined;
    const origin = createServer((request, response) => {
      receivedHeaders = request.headers;
      response.writeHead(200, {
        connection: 'X-Response-Hop',
        'x-response-hop': 'synthetic-test-value',
        'keep-alive': 'timeout=5',
        'proxy-authenticate': 'Basic synthetic-test-value',
      });
      response.end('ok');
    });
    await new Promise<void>(resolve => origin.listen(0, '127.0.0.1', resolve));
    const originPort = (origin.address() as AddressInfo).port;
    const fakeAdmission = {
      admitNetworkUrl: async (url: string): Promise<RuntimeAdmittedNetworkTarget> => {
        const parsed = new URL(url);
        return {
          protocol: parsed.protocol as 'http:' | 'https:',
          hostname: parsed.hostname,
          port: originPort,
          normalizedUrl: parsed.toString(),
          requestPath: `${parsed.pathname}${parsed.search}`,
          selectedAddress: '127.0.0.1',
          addressFamily: 4,
          answerCount: 1,
        };
      },
    } as RuntimeHostInvocationAdmission;
    const proxy = await openRuntimeNetworkEgressProxy('http://public.invalid/', {
      admission: fakeAdmission,
      connect: async () =>
        new Promise((resolve, reject) => {
          const socket = connect(originPort, '127.0.0.1', () => resolve(socket));
          socket.once('error', reject);
        }),
    });
    try {
      const response = await rawProxyExchange(
        proxy,
        [
          'GET http://public.invalid/ HTTP/1.1',
          'Host: public.invalid',
          'Connection: X-Request-Hop',
          'X-Request-Hop: synthetic-test-value',
          'TE: trailers',
          'Trailer: X-Trailer',
          '',
          '',
        ].join('\r\n'),
      );

      expect(response).toContain('200 OK');
      expect(response.toLowerCase()).not.toContain('x-response-hop');
      expect(response.toLowerCase()).not.toContain('proxy-authenticate');
      expect(receivedHeaders).not.toHaveProperty('x-request-hop');
      expect(receivedHeaders).not.toHaveProperty('te');
      expect(receivedHeaders).not.toHaveProperty('trailer');
    } finally {
      await proxy.close();
      await new Promise<void>(resolve => origin.close(() => resolve()));
    }
  });

  it('rejects malformed absolute requests, request bodies, and non-explicit CONNECT ports before connect', async () => {
    let connectorCalls = 0;
    const fakeAdmission = {
      admitNetworkUrl: async (url: string): Promise<RuntimeAdmittedNetworkTarget> => {
        const parsed = new URL(url);
        return {
          protocol: parsed.protocol as 'http:' | 'https:',
          hostname: parsed.hostname,
          port: Number(parsed.port) || (parsed.protocol === 'https:' ? 443 : 80),
          normalizedUrl: parsed.toString(),
          requestPath: `${parsed.pathname}${parsed.search}`,
          selectedAddress: '93.184.216.34',
          addressFamily: 4,
          answerCount: 1,
        };
      },
    } as RuntimeHostInvocationAdmission;
    const proxy = await openRuntimeNetworkEgressProxy('http://public.invalid/', {
      admission: fakeAdmission,
      connect: async () => {
        connectorCalls += 1;
        throw new Error('synthetic-test-value');
      },
    });
    try {
      const malformed = [
        'GET /relative HTTP/1.1\r\nHost: public.invalid\r\n\r\n',
        'GET http://public.invalid/ HTTP/1.1\r\nHost: public.invalid\r\nContent-Length: 1\r\n\r\nx',
        'CONNECT public.invalid HTTP/1.1\r\nHost: public.invalid\r\n\r\n',
        'CONNECT public.invalid?x:443 HTTP/1.1\r\nHost: public.invalid\r\n\r\n',
      ];
      for (const requestText of malformed) {
        const response = await rawProxyExchange(proxy, requestText);
        expect(response).toMatch(/400 Bad Request|502 Bad Gateway/);
      }
      expect(connectorCalls).toBe(0);
    } finally {
      await proxy.close();
    }
  });

  it('formats IPv6 Host authorities with brackets', async () => {
    let receivedHost: string | undefined;
    const origin = createServer((request, response) => {
      receivedHost = request.headers.host;
      response.end('ok');
    });
    await new Promise<void>(resolve => origin.listen(0, '127.0.0.1', resolve));
    const originPort = (origin.address() as AddressInfo).port;
    const fakeAdmission = {
      admitNetworkUrl: async (url: string): Promise<RuntimeAdmittedNetworkTarget> => {
        const parsed = new URL(url);
        return {
          protocol: 'http:',
          hostname: '2606:4700:4700::1111',
          port: originPort,
          normalizedUrl: parsed.toString(),
          requestPath: '/',
          selectedAddress: '127.0.0.1',
          addressFamily: 4,
          answerCount: 1,
        };
      },
    } as RuntimeHostInvocationAdmission;
    const proxy = await openRuntimeNetworkEgressProxy(
      `http://[2606:4700:4700::1111]:${originPort}/`,
      {
        admission: fakeAdmission,
        connect: async () =>
          new Promise((resolve, reject) => {
            const socket = connect(originPort, '127.0.0.1', () => resolve(socket));
            socket.once('error', reject);
          }),
      },
    );
    try {
      const result = await rawProxyExchange(
        proxy,
        `GET http://[2606:4700:4700::1111]:${originPort}/ HTTP/1.1\r\nHost: ignored.invalid\r\n\r\n`,
      );
      expect(result).toContain('200 OK');
      expect(receivedHost).toBe(`[2606:4700:4700::1111]:${originPort}`);
    } finally {
      await proxy.close();
      await new Promise<void>(resolve => origin.close(() => resolve()));
    }
  });

  it('closes a live CONNECT tunnel within the bounded cleanup lease', async () => {
    const originSockets = new Set<ReturnType<typeof connect>>();
    const origin = createServer();
    origin.on('connection', socket => {
      originSockets.add(socket);
      socket.once('close', () => originSockets.delete(socket));
    });
    await new Promise<void>(resolve => origin.listen(0, '127.0.0.1', resolve));
    const originPort = (origin.address() as AddressInfo).port;
    const fakeAdmission = {
      admitNetworkUrl: async (url: string): Promise<RuntimeAdmittedNetworkTarget> => {
        const parsed = new URL(url);
        return {
          protocol: parsed.protocol as 'http:' | 'https:',
          hostname: parsed.hostname,
          port: originPort,
          normalizedUrl: parsed.toString(),
          requestPath: '/',
          selectedAddress: '127.0.0.1',
          addressFamily: 4,
          answerCount: 1,
        };
      },
    } as RuntimeHostInvocationAdmission;
    const proxy = await openRuntimeNetworkEgressProxy('https://public.invalid/', {
      admission: fakeAdmission,
      connect: async () =>
        new Promise((resolve, reject) => {
          const socket = connect(originPort, '127.0.0.1', () => resolve(socket));
          socket.once('error', reject);
        }),
      cleanupTimeoutMs: 200,
    });
    const client = await openProxyTunnel(proxy, 'public.invalid:443');

    await expect(
      Promise.race([
        proxy.close().then(() => 'closed'),
        new Promise<string>(resolve => setTimeout(() => resolve('timed-out'), 500)),
      ]),
    ).resolves.toBe('closed');
    if (!client.destroyed) {
      await new Promise<void>(resolve => client.once('close', resolve));
    }
    expect(client.destroyed).toBe(true);

    for (const socket of originSockets) socket.destroy();
    await new Promise<void>(resolve => origin.close(() => resolve()));
  });

  it('contains a post-connect socket error behind stable value-free failure', async () => {
    const origin = createServer();
    await new Promise<void>(resolve => origin.listen(0, '127.0.0.1', resolve));
    const originPort = (origin.address() as AddressInfo).port;
    let outbound: ReturnType<typeof connect> | undefined;
    const fakeAdmission = {
      admitNetworkUrl: async (url: string): Promise<RuntimeAdmittedNetworkTarget> => ({
        protocol: 'https:',
        hostname: new URL(url).hostname,
        port: originPort,
        normalizedUrl: new URL(url).toString(),
        requestPath: '/',
        selectedAddress: '127.0.0.1',
        addressFamily: 4,
        answerCount: 1,
      }),
    } as RuntimeHostInvocationAdmission;
    const proxy = await openRuntimeNetworkEgressProxy('https://public.invalid/', {
      admission: fakeAdmission,
      connect: async () =>
        new Promise((resolve, reject) => {
          outbound = connect(originPort, '127.0.0.1', () => resolve(outbound!));
          outbound.once('error', reject);
        }),
    });
    const client = await openProxyTunnel(proxy, 'public.invalid:443');
    outbound?.destroy(new Error('synthetic-test-value'));
    await new Promise(resolve => setTimeout(resolve, 10));

    expect(proxy.failure()).toMatchObject({
      message: 'runtime host invocation blocked',
      reasonCode: 'network_connection_denied',
    });
    expect(JSON.stringify(proxy.failure())).not.toContain('synthetic-test-value');
    client.destroy();
    await proxy.close();
    await new Promise<void>(resolve => origin.close(() => resolve()));
  });

  it('quarantines a connector that resolves after client abort and proxy close', async () => {
    let resolveConnector: ((socket: ReturnType<typeof connect>) => void) | undefined;
    const pendingConnector = new Promise<ReturnType<typeof connect>>(resolve => {
      resolveConnector = resolve;
    });
    const late = new PassThrough() as unknown as ReturnType<typeof connect>;
    const destroy = vi.spyOn(late, 'destroy');
    const fakeAdmission = {
      admitNetworkUrl: async (url: string): Promise<RuntimeAdmittedNetworkTarget> => ({
        protocol: 'http:',
        hostname: new URL(url).hostname,
        port: 80,
        normalizedUrl: new URL(url).toString(),
        requestPath: '/',
        selectedAddress: '93.184.216.34',
        addressFamily: 4,
        answerCount: 1,
      }),
    } as RuntimeHostInvocationAdmission;
    const connectCalled = vi.fn(() => pendingConnector);
    const proxy = await openRuntimeNetworkEgressProxy('http://public.invalid/', {
      admission: fakeAdmission,
      connect: connectCalled,
      cleanupTimeoutMs: 50,
    });
    const exchange = rawProxyExchange(
      proxy,
      'GET http://public.invalid/ HTTP/1.1\r\nHost: public.invalid\r\n\r\n',
    );
    await vi.waitFor(() => expect(connectCalled).toHaveBeenCalledOnce());
    await proxy.close();
    resolveConnector?.(late);
    await exchange;
    await new Promise(resolve => setTimeout(resolve, 10));
    expect(destroy).toHaveBeenCalled();
  });

  it('closes an established HTTP origin promptly when the proxy client aborts', async () => {
    let observeOriginRequest: (() => void) | undefined;
    const originRequestObserved = new Promise<void>(resolve => {
      observeOriginRequest = resolve;
    });
    let observeOriginClose: ((proxyCloseStarted: boolean) => void) | undefined;
    const originSocketClosed = new Promise<boolean>(resolve => {
      observeOriginClose = resolve;
    });
    let proxyCloseStarted = false;
    const origin = createServer(() => {
      observeOriginRequest?.();
    });
    origin.on('connection', socket => {
      socket.once('close', () => {
        observeOriginClose?.(proxyCloseStarted);
      });
    });
    await new Promise<void>(resolve => origin.listen(0, '127.0.0.1', resolve));
    const originPort = (origin.address() as AddressInfo).port;
    const fakeAdmission = {
      admitNetworkUrl: async (url: string): Promise<RuntimeAdmittedNetworkTarget> => ({
        protocol: 'http:',
        hostname: new URL(url).hostname,
        port: originPort,
        normalizedUrl: new URL(url).toString(),
        requestPath: '/',
        selectedAddress: '127.0.0.1',
        addressFamily: 4,
        answerCount: 1,
      }),
    } as RuntimeHostInvocationAdmission;
    const proxy = await openRuntimeNetworkEgressProxy('http://public.invalid/', {
      admission: fakeAdmission,
      connect: async () =>
        new Promise((resolve, reject) => {
          const socket = connect(originPort, '127.0.0.1', () => resolve(socket));
          socket.once('error', reject);
        }),
      idleTimeoutMs: 1_000,
    });
    const authority = new URL(proxy.authority.serverUrl);
    const client = connect(Number(authority.port), authority.hostname);
    try {
      await new Promise<void>((resolve, reject) => {
        client.once('connect', resolve);
        client.once('error', reject);
      });
      client.write(
        'GET http://public.invalid/ HTTP/1.1\r\n' +
          'Host: public.invalid\r\n' +
          'X-Synthetic: synthetic-test-value\r\n\r\n',
      );
      await originRequestObserved;
      client.destroy();

      await expect(
        Promise.race([
          originSocketClosed.then(closeStarted =>
            closeStarted ? 'closed-after-proxy-close' : 'closed',
          ),
          new Promise<string>(resolve => {
            setTimeout(() => resolve('timed-out'), 250);
          }),
        ]),
      ).resolves.toBe('closed');
      expect(proxy.failure()).toMatchObject({
        message: 'runtime host invocation blocked',
        reasonCode: 'network_connection_denied',
      });
      expect(JSON.stringify(proxy.failure())).not.toContain('synthetic-test-value');
    } finally {
      client.destroy();
      proxyCloseStarted = true;
      await proxy.close();
      await new Promise<void>(resolve => origin.close(() => resolve()));
    }
  });

  it('enforces response and tunnel byte leases before forwarding excess data', async () => {
    const responseOrigin = createServer((_request, response) => {
      response.end('0123456789');
    });
    await new Promise<void>(resolve => responseOrigin.listen(0, '127.0.0.1', resolve));
    const originPort = (responseOrigin.address() as AddressInfo).port;
    const fakeAdmission = {
      admitNetworkUrl: async (url: string): Promise<RuntimeAdmittedNetworkTarget> => ({
        protocol: new URL(url).protocol as 'http:' | 'https:',
        hostname: new URL(url).hostname,
        port: originPort,
        normalizedUrl: new URL(url).toString(),
        requestPath: '/',
        selectedAddress: '127.0.0.1',
        addressFamily: 4,
        answerCount: 1,
      }),
    } as RuntimeHostInvocationAdmission;
    const proxy = await openRuntimeNetworkEgressProxy('http://public.invalid/', {
      admission: fakeAdmission,
      connect: async () =>
        new Promise((resolve, reject) => {
          const socket = connect(originPort, '127.0.0.1', () => resolve(socket));
          socket.once('error', reject);
        }),
      maxResponseBytes: 4,
    });
    try {
      const response = await rawProxyExchange(
        proxy,
        'GET http://public.invalid/ HTTP/1.1\r\nHost: public.invalid\r\n\r\n',
      );
      expect(response).toContain('502 Bad Gateway');
      expect(response).not.toContain('0123456789');
      expect(proxy.failure()).toMatchObject({
        reasonCode: 'network_connection_denied',
      });
    } finally {
      await proxy.close();
      await new Promise<void>(resolve => responseOrigin.close(() => resolve()));
    }
  });

  it('prevents over-limit tunnel bytes and closes both tunnel ends on idle', async () => {
    let originBytes = 0;
    const origin = createServer();
    origin.on('connection', socket => {
      socket.on('data', chunk => {
        originBytes += Buffer.byteLength(chunk);
      });
    });
    await new Promise<void>(resolve => origin.listen(0, '127.0.0.1', resolve));
    const originPort = (origin.address() as AddressInfo).port;
    const fakeAdmission = {
      admitNetworkUrl: async (url: string): Promise<RuntimeAdmittedNetworkTarget> => ({
        protocol: 'https:',
        hostname: new URL(url).hostname,
        port: originPort,
        normalizedUrl: new URL(url).toString(),
        requestPath: '/',
        selectedAddress: '127.0.0.1',
        addressFamily: 4,
        answerCount: 1,
      }),
    } as RuntimeHostInvocationAdmission;
    const proxy = await openRuntimeNetworkEgressProxy('https://public.invalid/', {
      admission: fakeAdmission,
      connect: async () =>
        new Promise((resolve, reject) => {
          const socket = connect(originPort, '127.0.0.1', () => resolve(socket));
          socket.once('error', reject);
        }),
      maxTunnelBytes: 4,
      idleTimeoutMs: 100,
      connectionTimeoutMs: 500,
    });
    const client = await openProxyTunnel(proxy, 'public.invalid:443');
    client.write('12345');

    await vi.waitFor(() =>
      expect(proxy.failure()).toMatchObject({
        reasonCode: 'network_connection_denied',
      }),
    );
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(originBytes).toBe(0);
    expect(client.destroyed).toBe(true);

    await proxy.close();
    await new Promise<void>(resolve => origin.close(() => resolve()));
  });

  it('bounds accepted connections and total proxy lease without growing server handles', async () => {
    const handles = () =>
      (process as unknown as { _getActiveHandles(): readonly object[] })
        ._getActiveHandles()
        .filter(handle => handle.constructor.name === 'Server').length;
    const before = handles();
    const fakeAdmission = {
      admitNetworkUrl: async (url: string): Promise<RuntimeAdmittedNetworkTarget> => ({
        protocol: 'http:',
        hostname: new URL(url).hostname,
        port: 80,
        normalizedUrl: new URL(url).toString(),
        requestPath: '/',
        selectedAddress: '93.184.216.34',
        addressFamily: 4,
        answerCount: 1,
      }),
    } as RuntimeHostInvocationAdmission;

    for (let index = 0; index < 5; index += 1) {
      const proxy = await openRuntimeNetworkEgressProxy('http://public.invalid/', {
        admission: fakeAdmission,
        maxConnections: 1,
        leaseTimeoutMs: 25,
        cleanupTimeoutMs: 50,
      });
      const authority = new URL(proxy.authority.serverUrl);
      const retained = connect(Number(authority.port), authority.hostname);
      await new Promise<void>((resolve, reject) => {
        retained.once('connect', resolve);
        retained.once('error', reject);
      });
      const denied = connect(Number(authority.port), authority.hostname);
      await new Promise<void>(resolve => {
        denied.once('close', resolve);
        denied.once('error', () => resolve());
      });
      await new Promise(resolve => setTimeout(resolve, 40));
      await proxy.close();
      retained.destroy();
    }
    await new Promise<void>(resolve => setImmediate(resolve));
    expect(handles()).toBeLessThanOrEqual(before);
  });
});

describe('browser fetch host admission', () => {
  it('blocks the initial target before loading or launching Chromium', async () => {
    const loadPlaywright = vi.fn();
    const openProxy = vi.fn(async () => {
      throw new RuntimeHostInvocationAdmissionError({
        profile: 'curl_public_fetch',
        category: 'address',
        reasonCode: 'non_global_address_denied',
        findingCount: 1,
      });
    });

    const result = await fetchUrlWithBrowser('http://127.0.0.1/', {
      loadPlaywright,
      openProxy,
    });

    expect(result).toMatchObject({
      status: 'failed',
      error: 'runtime_browser_fetch_failed',
    });
    expect(openProxy).toHaveBeenCalledOnce();
    expect(loadPlaywright).not.toHaveBeenCalled();
  });

  it('fails closed before newPage when installed WebSocket routing is unavailable', async () => {
    const proxy = browserProxyFixture();
    const newPage = vi.fn();

    const result = await fetchUrlWithBrowser('https://public.invalid/', {
      openProxy: async () => proxy,
      loadPlaywright: async () => ({
        chromium: {
          launch: async () => ({
            newContext: async () => ({
              route: async () => undefined,
              newPage,
              close: async () => undefined,
            }),
            close: async () => undefined,
          }),
        },
      }),
    });

    expect(result).toMatchObject({
      status: 'failed',
      error: 'runtime_browser_fetch_failed',
    });
    expect(newPage).not.toHaveBeenCalled();
    expect(proxy.close).toHaveBeenCalledOnce();
  });

  it('installs WebSocket denial before newPage and suppresses navigation fallback', async () => {
    const proxy = browserProxyFixture();
    const order: string[] = [];
    let websocketHandler: ((route: { close(): Promise<void> }) => Promise<void>) | undefined;
    let gotoCalls = 0;
    const closeWebSocket = vi.fn(async () => undefined);

    const result = await fetchUrlWithBrowser('https://public.invalid/', {
      openProxy: async () => proxy,
      loadPlaywright: async () => ({
        chromium: {
          launch: async () => ({
            newContext: async () => ({
              route: async () => {
                order.push('route');
              },
              routeWebSocket: async (_pattern, handler) => {
                order.push('routeWebSocket');
                websocketHandler = handler;
              },
              newPage: async () => {
                order.push('newPage');
                return {
                  goto: async () => {
                    gotoCalls += 1;
                    await websocketHandler?.({ close: closeWebSocket });
                    throw new Error('synthetic-test-value');
                  },
                  title: async () => '',
                  url: () => 'https://public.invalid/',
                  locator: () => ({ innerText: async () => '' }),
                  textContent: async () => '',
                };
              },
              close: async () => undefined,
            }),
            close: async () => undefined,
          }),
        },
      }),
    });

    expect(result.status).toBe('failed');
    expect(order).toEqual(['route', 'routeWebSocket', 'newPage']);
    expect(closeWebSocket).toHaveBeenCalledOnce();
    expect(gotoCalls).toBe(1);
  });

  it('does not retry navigation after a retained proxy failure', async () => {
    let retained: RuntimeHostInvocationAdmissionError | undefined;
    const proxy = browserProxyFixture(() => retained);
    let gotoCalls = 0;

    const result = await fetchUrlWithBrowser('https://public.invalid/', {
      openProxy: async () => proxy,
      loadPlaywright: async () => ({
        chromium: {
          launch: async () => ({
            newContext: async () => ({
              route: async () => undefined,
              routeWebSocket: async () => undefined,
              newPage: async () => ({
                goto: async () => {
                  gotoCalls += 1;
                  retained = new RuntimeHostInvocationAdmissionError({
                    profile: 'curl_public_fetch',
                    category: 'network',
                    reasonCode: 'network_connection_denied',
                    findingCount: 1,
                  });
                  throw new Error('synthetic-test-value');
                },
                title: async () => '',
                url: () => 'https://public.invalid/',
                locator: () => ({ innerText: async () => '' }),
                textContent: async () => '',
              }),
              close: async () => undefined,
            }),
            close: async () => undefined,
          }),
        },
      }),
    });

    expect(result.status).toBe('failed');
    expect(gotoCalls).toBe(1);
  });

  it('rejects an unobserved final URL before title or body reads', async () => {
    const proxy = browserProxyFixture();
    let routeHandler:
      | ((route: {
          request(): { url(): string };
          continue(): Promise<void>;
          abort(): Promise<void>;
        }) => Promise<void>)
      | undefined;
    const title = vi.fn(async () => 'title');
    const body = vi.fn(async () => 'body');

    const result = await fetchUrlWithBrowser('https://public.invalid/start', {
      openProxy: async () => proxy,
      loadPlaywright: async () => ({
        chromium: {
          launch: async () => ({
            newContext: async () => ({
              route: async (_pattern, handler) => {
                routeHandler = handler;
              },
              routeWebSocket: async () => undefined,
              newPage: async () => ({
                goto: async url => {
                  await routeHandler?.({
                    request: () => ({ url: () => url }),
                    continue: async () => undefined,
                    abort: async () => undefined,
                  });
                },
                title,
                url: () => 'https://public.invalid/unobserved',
                locator: () => ({ innerText: body }),
                textContent: body,
              }),
              close: async () => undefined,
            }),
            close: async () => undefined,
          }),
        },
      }),
    });

    expect(result.status).toBe('failed');
    expect(title).not.toHaveBeenCalled();
    expect(body).not.toHaveBeenCalled();
  });

  it('applies a final post-read block check before returning content', async () => {
    let retained: RuntimeHostInvocationAdmissionError | undefined;
    const proxy = browserProxyFixture(() => retained);
    let routeHandler:
      | ((route: {
          request(): { url(): string };
          continue(): Promise<void>;
          abort(): Promise<void>;
        }) => Promise<void>)
      | undefined;

    const result = await fetchUrlWithBrowser('https://public.invalid/', {
      openProxy: async () => proxy,
      loadPlaywright: async () => ({
        chromium: {
          launch: async () => ({
            newContext: async () => ({
              route: async (_pattern, handler) => {
                routeHandler = handler;
              },
              routeWebSocket: async () => undefined,
              newPage: async () => ({
                goto: async url => {
                  await routeHandler?.({
                    request: () => ({ url: () => url }),
                    continue: async () => undefined,
                    abort: async () => undefined,
                  });
                },
                title: async () => 'title',
                url: () => 'https://public.invalid/',
                locator: () => ({
                  innerText: async () => {
                    retained = new RuntimeHostInvocationAdmissionError({
                      profile: 'curl_public_fetch',
                      category: 'network',
                      reasonCode: 'network_connection_denied',
                      findingCount: 1,
                    });
                    return 'body';
                  },
                }),
                textContent: async () => 'body',
              }),
              close: async () => undefined,
            }),
            close: async () => undefined,
          }),
        },
      }),
    });

    expect(result).toMatchObject({
      status: 'failed',
      error: 'runtime_browser_fetch_failed',
    });
    expect(result.content).toBeUndefined();
  });

  it('attempts proxy cleanup independently when Playwright context close hangs', async () => {
    const proxy = browserProxyFixture();
    let routeHandler:
      | ((route: {
          request(): { url(): string };
          continue(): Promise<void>;
          abort(): Promise<void>;
        }) => Promise<void>)
      | undefined;
    const startedAt = Date.now();

    const result = await fetchUrlWithBrowser('https://public.invalid/', {
      openProxy: async () => proxy,
      loadPlaywright: async () => ({
        chromium: {
          launch: async () => ({
            newContext: async () => ({
              route: async (_pattern, handler) => {
                routeHandler = handler;
              },
              routeWebSocket: async () => undefined,
              newPage: async () => ({
                goto: async url => {
                  await routeHandler?.({
                    request: () => ({ url: () => url }),
                    continue: async () => undefined,
                    abort: async () => undefined,
                  });
                },
                title: async () => '',
                url: () => 'https://public.invalid/',
                locator: () => ({ innerText: async () => 'body' }),
                textContent: async () => 'body',
              }),
              close: () => new Promise<void>(() => undefined),
            }),
            close: async () => undefined,
          }),
        },
      }),
    });

    expect(result.status).toBe('success');
    expect(proxy.close).toHaveBeenCalledOnce();
    expect(Date.now() - startedAt).toBeLessThan(3_000);
  }, 4_000);

  it('aborts a private subresource, skips fallback and body reads, and returns value-free failure', async () => {
    let routeHandler:
      | ((route: {
          request(): { url(): string };
          continue(): Promise<void>;
          abort(): Promise<void>;
        }) => Promise<void>)
      | undefined;
    let gotoCalls = 0;
    let privateContinues = 0;
    let bodyReads = 0;
    const observed = new Set<string>();
    const proxy: RuntimeNetworkEgressProxy = {
      authority: { serverUrl: 'http://127.0.0.1:32123/' },
      admitUrl: async url => {
        if (url.includes('private.invalid')) {
          throw new RuntimeHostInvocationAdmissionError({
            profile: 'curl_public_fetch',
            category: 'address',
            reasonCode: 'non_global_address_denied',
            findingCount: 1,
          });
        }
        return {
          protocol: 'https:',
          hostname: 'public.invalid',
          port: 443,
          normalizedUrl: url,
          requestPath: '/',
          selectedAddress: '93.184.216.34',
          addressFamily: 4,
          answerCount: 1,
        };
      },
      observeUrl: async url => {
        const target = await proxy.admitUrl(url);
        observed.add(new URL(url).toString());
        return target;
      },
      hasObservedUrl: url => observed.has(new URL(url).toString()),
      failure: () => undefined,
      close: vi.fn(async () => undefined),
    };
    const abort = vi.fn(async () => undefined);
    const continueRequest = vi.fn(async () => {
      privateContinues += 1;
    });
    const page = {
      goto: vi.fn(async () => {
        gotoCalls += 1;
        await routeHandler?.({
          request: () => ({ url: () => 'https://private.invalid/image.png' }),
          continue: continueRequest,
          abort,
        });
        throw new Error('navigation failed');
      }),
      title: vi.fn(async () => 'title'),
      url: () => 'https://public.invalid/',
      locator: () => ({
        innerText: vi.fn(async () => {
          bodyReads += 1;
          return 'body';
        }),
      }),
      textContent: vi.fn(async () => 'body'),
    };
    const contextOptions: Record<string, unknown>[] = [];
    const result = await fetchUrlWithBrowser('https://public.invalid/', {
      openProxy: async () => proxy,
      loadPlaywright: async () => ({
        chromium: {
          launch: async () => ({
            newContext: async options => {
              contextOptions.push(options ?? {});
              return {
                route: async (_pattern, handler) => {
                  routeHandler = handler;
                },
                routeWebSocket: async () => undefined,
                newPage: async () => page,
                close: async () => undefined,
              };
            },
            close: async () => undefined,
          }),
        },
      }),
    });

    expect(result).toMatchObject({
      status: 'failed',
      error: 'runtime_browser_fetch_failed',
    });
    expect(contextOptions[0]).toMatchObject({
      proxy: {
        server: proxy.authority.serverUrl,
        bypass: '',
      },
      serviceWorkers: 'block',
    });
    expect(gotoCalls).toBe(1);
    expect(abort).toHaveBeenCalledOnce();
    expect(privateContinues).toBe(0);
    expect(bodyReads).toBe(0);
  });

  it('preserves ordinary public rendered output behind the admitted proxy', async () => {
    let routeHandler:
      | ((route: {
          request(): { url(): string };
          continue(): Promise<void>;
          abort(): Promise<void>;
        }) => Promise<void>)
      | undefined;
    const admitted: string[] = [];
    const observed = new Set<string>();
    const proxy: RuntimeNetworkEgressProxy = {
      authority: { serverUrl: 'http://127.0.0.1:32124/' },
      admitUrl: async url => {
        admitted.push(url);
        return {
          protocol: 'https:',
          hostname: 'public.invalid',
          port: 443,
          normalizedUrl: url,
          requestPath: '/',
          selectedAddress: '93.184.216.34',
          addressFamily: 4,
          answerCount: 1,
        };
      },
      observeUrl: async url => {
        const target = await proxy.admitUrl(url);
        observed.add(new URL(url).toString());
        return target;
      },
      hasObservedUrl: url => observed.has(new URL(url).toString()),
      failure: () => undefined,
      close: vi.fn(async () => undefined),
    };
    const page = {
      goto: vi.fn(async (url: string) => {
        await routeHandler?.({
          request: () => ({ url: () => url }),
          continue: async () => undefined,
          abort: async () => undefined,
        });
        await routeHandler?.({
          request: () => ({ url: () => 'https://public.invalid/final' }),
          continue: async () => undefined,
          abort: async () => undefined,
        });
      }),
      title: vi.fn(async () => 'Public title'),
      url: () => 'https://public.invalid/final',
      locator: () => ({ innerText: vi.fn(async () => 'Public body') }),
      textContent: vi.fn(async () => 'Public body'),
    };

    const result = await fetchUrlWithBrowser('https://public.invalid/start', {
      openProxy: async () => proxy,
      loadPlaywright: async () => ({
        chromium: {
          launch: async () => ({
            newContext: async () => ({
              route: async (_pattern, handler) => {
                routeHandler = handler;
              },
              routeWebSocket: async () => undefined,
              newPage: async () => page,
              close: async () => undefined,
            }),
            close: async () => undefined,
          }),
        },
      }),
    });

    expect(result).toMatchObject({
      status: 'success',
      content: expect.stringContaining('Public title'),
    });
    expect(result.content).toContain('renderedUrl: https://public.invalid/final');
    expect(result.content).toContain('Public body');
    expect(admitted).toEqual(['https://public.invalid/start', 'https://public.invalid/final']);
  });

  it('denies installed Chromium WS and WSS routes before any WebSocket host connect', async () => {
    let websocketConnects = 0;
    const websocketOrigin = createServer();
    websocketOrigin.on('connection', socket => {
      websocketConnects += 1;
      socket.destroy();
    });
    await new Promise<void>(resolve => websocketOrigin.listen(0, '127.0.0.1', resolve));
    const websocketPort = (websocketOrigin.address() as AddressInfo).port;
    const pageOrigin = createServer((_request, response) => {
      response.setHeader('content-type', 'text/html');
      response.end(
        [
          '<!doctype html><body>ordinary page',
          '<script>',
          `new WebSocket("ws://public.invalid:${websocketPort}/socket");`,
          `new WebSocket("wss://public.invalid:${websocketPort}/socket");`,
          '</script>',
        ].join(''),
      );
    });
    await new Promise<void>(resolve => pageOrigin.listen(0, '127.0.0.1', resolve));
    const pagePort = (pageOrigin.address() as AddressInfo).port;
    const fakeAdmission = {
      admitNetworkUrl: async (value: string): Promise<RuntimeAdmittedNetworkTarget> => {
        const parsed = new URL(value);
        return {
          protocol: parsed.protocol as 'http:' | 'https:',
          hostname: parsed.hostname,
          port: Number(parsed.port) || (parsed.protocol === 'https:' ? 443 : 80),
          normalizedUrl: parsed.toString(),
          requestPath: `${parsed.pathname}${parsed.search}`,
          selectedAddress: '127.0.0.1',
          addressFamily: 4,
          answerCount: 1,
        };
      },
    } as RuntimeHostInvocationAdmission;
    const proxy = await openRuntimeNetworkEgressProxy(`http://public.invalid:${pagePort}/`, {
      admission: fakeAdmission,
      connect: async target =>
        new Promise((resolve, reject) => {
          const socket = connect(target.port, '127.0.0.1', () => resolve(socket));
          socket.once('error', reject);
        }),
    });

    try {
      const result = await fetchUrlWithBrowser(`http://public.invalid:${pagePort}/`, {
        openProxy: async () => proxy,
      });
      expect(result).toMatchObject({
        status: 'failed',
        error: 'runtime_browser_fetch_failed',
      });
      expect(websocketConnects).toBe(0);
    } finally {
      await proxy.close();
      await Promise.all([
        new Promise<void>(resolve => pageOrigin.close(() => resolve())),
        new Promise<void>(resolve => websocketOrigin.close(() => resolve())),
      ]);
    }
  }, 20_000);

  it('terminates a pending local CLI stream when the execution signal aborts', async () => {
    const children: Array<
      EventEmitter & {
        stdin: PassThrough;
        stdout: PassThrough;
        stderr: PassThrough;
        kill: ReturnType<typeof vi.fn>;
      }
    > = [];
    const spawnProcess = vi.fn(() => {
      const child = new EventEmitter() as EventEmitter & {
        stdin: PassThrough;
        stdout: PassThrough;
        stderr: PassThrough;
        kill: ReturnType<typeof vi.fn>;
      };
      child.stdin = new PassThrough();
      child.stdout = new PassThrough();
      child.stderr = new PassThrough();
      child.kill = vi.fn();
      children.push(child);
      return child;
    });
    const runner = new NodeCliCommandRunner({
      admission: admission(),
      spawnProcess: spawnProcess as never,
    });
    const controller = new AbortController();
    const iterator = runner
      .stream(versionProbeInput('claude_version_probe'), controller.signal)
      [Symbol.asyncIterator]();
    const pending = iterator.next();
    await vi.waitFor(() => expect(spawnProcess).toHaveBeenCalledTimes(1));

    controller.abort();

    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
    expect(children[0]?.kill).toHaveBeenCalledTimes(1);
    expect(children[0]?.kill).toHaveBeenCalledWith('SIGTERM');
  });
});
