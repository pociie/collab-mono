import { describe, expect, it } from 'vitest';
import {
  PROVIDER_HOST_POLICY_VERSION,
  ProviderHostEnforcementError,
  providerHostReady,
  providerHostRejected,
  requireProviderHostReady,
} from '../application/model-execution/provider-host-enforcement.js';
import { StrictProviderHostMechanismAttestation } from '../adapters/outbound/model-execution/provider-host-mechanism-attestation.js';
import type {
  CliCommand,
  CliCommandRunner,
} from '../adapters/outbound/model-execution/cli-command-runner.js';
import type { RuntimeFilesystemSandboxPolicy } from '../application/runtime-filesystem-sandbox.js';

const sandbox: RuntimeFilesystemSandboxPolicy = {
  kind: 'runtime-filesystem-sandbox',
  mode: 'read_only',
  workspaceRoot: '/workspace',
  readRoots: ['/workspace'],
  writeRoots: [],
  mounts: [
    {
      id: 'codex-home',
      kind: 'approved_root',
      root: '/workspace/.codex',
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
    cwd: '/workspace',
    allowedExecutables: ['claude', 'codex', 'ollama', 'curl'],
    inheritEnvironment: true,
    providerNativeTools: 'disabled',
  },
};

class ProbeRunner implements CliCommandRunner {
  readonly commands: CliCommand[] = [];

  constructor(
    private readonly stdout: string,
    private readonly stderr = '',
  ) {}

  async run(command: CliCommand) {
    this.commands.push(command);
    return { stdout: this.stdout, stderr: this.stderr };
  }
}

const readyDecisionShape = (): Record<PropertyKey, unknown> => ({
  decision: 'ready',
  policyVersion: PROVIDER_HOST_POLICY_VERSION,
  mechanism: 'openai_agents_sdk',
  nativeToolAllowlist: [],
  mcpAllowlist: [],
});

const rejectedDecisionShape = (): Record<PropertyKey, unknown> => ({
  decision: 'rejected',
  policyVersion: PROVIDER_HOST_POLICY_VERSION,
  mechanism: 'openai_agents_sdk',
  reason: 'provider_host_version_unknown',
  wouldBlock: true,
});

function capturedReadinessError(decision: unknown): ProviderHostEnforcementError {
  try {
    requireProviderHostReady(decision, 'openai_agents_sdk');
  } catch (error) {
    expect(error).toBeInstanceOf(ProviderHostEnforcementError);
    return error as ProviderHostEnforcementError;
  }
  throw new Error('expected provider-host rejection');
}

function expectFixedMalformedReadiness(decision: unknown, marker: string): void {
  const error = capturedReadinessError(decision);
  expect(error).toMatchObject({
    name: 'ProviderHostEnforcementError',
    message: 'provider host enforcement blocked',
    policyVersion: PROVIDER_HOST_POLICY_VERSION,
    mechanism: 'openai_agents_sdk',
    reason: 'provider_host_material_malformed',
    wouldBlock: true,
  });
  expect(String(error)).not.toContain(marker);
  expect(JSON.stringify(error)).not.toContain(marker);
}

function accessorDecision(
  kind: 'ready' | 'rejected',
  key: PropertyKey,
  marker: string,
): { readonly decision: object; readonly getterCalls: () => number } {
  const decision = kind === 'ready' ? readyDecisionShape() : rejectedDecisionShape();
  let calls = 0;
  Object.defineProperty(decision, key, {
    configurable: true,
    enumerable: true,
    get() {
      calls += 1;
      throw new Error(marker);
    },
  });
  return { decision, getterCalls: () => calls };
}

function lengthTrapAllowlist(marker: string): {
  readonly allowlist: unknown[];
  readonly trapCalls: () => number;
} {
  let calls = 0;
  return {
    allowlist: new Proxy([], {
      getOwnPropertyDescriptor(target, key) {
        if (key === 'length') {
          calls += 1;
          throw new Error(marker);
        }
        return Reflect.getOwnPropertyDescriptor(target, key);
      },
    }),
    trapCalls: () => calls,
  };
}

describe('provider host empty allowlist enforcement', () => {
  it('accepts only consistent empty readiness decisions', () => {
    const ready = providerHostReady('openai_agents_sdk');
    expect(ready).toEqual({
      decision: 'ready',
      policyVersion: PROVIDER_HOST_POLICY_VERSION,
      mechanism: 'openai_agents_sdk',
      nativeToolAllowlist: [],
      mcpAllowlist: [],
    });
    expect(() => requireProviderHostReady(ready, 'openai_agents_sdk')).not.toThrow();
    const rejected = providerHostRejected(
      'openai_agents_sdk',
      'provider_host_registration_unverifiable',
    );
    expect(rejected).toMatchObject({ wouldBlock: true });
    expect(capturedReadinessError(rejected)).toMatchObject({
      reason: 'provider_host_registration_unverifiable',
      wouldBlock: true,
    });
  });

  it.each([
    ['decision accessor', 'ready', 'decision'],
    ['policyVersion accessor', 'ready', 'policyVersion'],
    ['mechanism accessor', 'ready', 'mechanism'],
    ['native allowlist accessor', 'ready', 'nativeToolAllowlist'],
    ['MCP allowlist accessor', 'ready', 'mcpAllowlist'],
    ['rejected reason accessor', 'rejected', 'reason'],
  ] as const)('contains hostile %s without invoking the getter', (_name, kind, key) => {
    const marker = `hostile-${String(key)}-marker`;
    const hostile = accessorDecision(kind, key, marker);
    expectFixedMalformedReadiness(hostile.decision, marker);
    expect(hostile.getterCalls()).toBe(0);
  });

  it.each([
    ['native allowlist length trap', 'nativeToolAllowlist'],
    ['MCP allowlist length trap', 'mcpAllowlist'],
  ] as const)('contains hostile %s with fixed evidence', (_name, key) => {
    const marker = `hostile-${key}-length-marker`;
    const hostile = lengthTrapAllowlist(marker);
    const decision = readyDecisionShape();
    decision[key] = hostile.allowlist;
    expectFixedMalformedReadiness(decision, marker);
    expect(hostile.trapCalls()).toBe(1);
  });

  it('contains revoked proxies and inherited decision fields', () => {
    const marker = 'hostile-revoked-proxy-marker';
    const revoked = Proxy.revocable(readyDecisionShape(), {});
    revoked.revoke();
    expectFixedMalformedReadiness(revoked.proxy, marker);

    const inherited = Object.create(readyDecisionShape()) as object;
    expectFixedMalformedReadiness(inherited, 'hostile-inherited-marker');
  });

  it('rejects extra string, symbol, and accessor decision fields', () => {
    const extra = readyDecisionShape();
    extra.extra = 'hostile-extra-field-marker';
    expectFixedMalformedReadiness(extra, 'hostile-extra-field-marker');

    const symbolMarker = Symbol('hostile-symbol-field-marker');
    const symbolExtra = readyDecisionShape();
    symbolExtra[symbolMarker] = true;
    expectFixedMalformedReadiness(symbolExtra, 'hostile-symbol-field-marker');

    const accessor = accessorDecision('ready', 'extra', 'hostile-extra-accessor-marker');
    expectFixedMalformedReadiness(accessor.decision, 'hostile-extra-accessor-marker');
    expect(accessor.getterCalls()).toBe(0);
  });

  it('rejects allowlist extras, symbols, accessors, and nonempty arrays', () => {
    const extraAllowlist: unknown[] & { extra?: unknown } = [];
    extraAllowlist.extra = 'hostile-array-extra-marker';
    const extra = readyDecisionShape();
    extra.nativeToolAllowlist = extraAllowlist;
    expectFixedMalformedReadiness(extra, 'hostile-array-extra-marker');

    const symbolMarker = Symbol('hostile-array-symbol-marker');
    const symbolAllowlist: unknown[] = [];
    Object.defineProperty(symbolAllowlist, symbolMarker, { value: true });
    const symbolExtra = readyDecisionShape();
    symbolExtra.nativeToolAllowlist = symbolAllowlist;
    expectFixedMalformedReadiness(symbolExtra, 'hostile-array-symbol-marker');

    let getterCalls = 0;
    const accessorAllowlist: unknown[] = [];
    Object.defineProperty(accessorAllowlist, 'extra', {
      get() {
        getterCalls += 1;
        throw new Error('hostile-array-accessor-marker');
      },
    });
    const accessor = readyDecisionShape();
    accessor.nativeToolAllowlist = accessorAllowlist;
    expectFixedMalformedReadiness(accessor, 'hostile-array-accessor-marker');
    expect(getterCalls).toBe(0);

    const nonempty = readyDecisionShape();
    nonempty.mcpAllowlist = ['hostile-nonempty-marker'];
    expectFixedMalformedReadiness(nonempty, 'hostile-nonempty-marker');
  });

  it('rejects wrong prototypes, wrong field types, and malformed reasons', () => {
    const wrongPrototype = Object.assign(
      Object.create(null) as Record<PropertyKey, unknown>,
      readyDecisionShape(),
    );
    expectFixedMalformedReadiness(wrongPrototype, 'hostile-wrong-prototype-marker');

    const wrongType = readyDecisionShape();
    wrongType.nativeToolAllowlist = {};
    expectFixedMalformedReadiness(wrongType, 'hostile-wrong-type-marker');

    const unknownReason = rejectedDecisionShape();
    unknownReason.reason = 'hostile-unknown-reason-marker';
    expectFixedMalformedReadiness(unknownReason, 'hostile-unknown-reason-marker');
  });

  it.each([
    ['claude', '2.1.178 (Claude Code)', 'claude_version_probe', 'claude_cli'],
    ['codex', 'codex-cli 0.164.0', 'codex_version_probe', 'codex_cli'],
    ['ollama', 'ollama version is 0.31.1', 'ollama_version_probe', 'ollama_cli'],
  ] as const)(
    'attests exact %s output only through the admitted version profile',
    async (tool, stdout, profile, mechanism) => {
      const previousGate = process.env['COLLAB_CODEX_CLI_ENABLED'];
      if (tool === 'codex') process.env['COLLAB_CODEX_CLI_ENABLED'] = '1';
      const runner = new ProbeRunner(stdout);
      const attestation = new StrictProviderHostMechanismAttestation();
      try {
        const decision = await attestation.attestCli({
          tool,
          executable: `/installed/${tool}`,
          runner,
          sandbox,
        });

        expect(decision).toEqual(providerHostReady(mechanism));
        expect(runner.commands).toEqual([
          {
            profile,
            policyVersion: 'g2-a1-v1',
            executable: `/installed/${tool}`,
            args: ['--version'],
            ...(tool === 'codex' ? { env: { CODEX_HOME: '/workspace/.codex' } } : {}),
            cwd: '/workspace',
            sandbox,
          },
        ]);
      } finally {
        if (previousGate === undefined) delete process.env['COLLAB_CODEX_CLI_ENABLED'];
        else process.env['COLLAB_CODEX_CLI_ENABLED'] = previousGate;
      }
    },
  );

  it('rejects Codex before runner use while the explicit feature gate is closed', async () => {
    const previousGate = process.env['COLLAB_CODEX_CLI_ENABLED'];
    delete process.env['COLLAB_CODEX_CLI_ENABLED'];
    const codexRunner = new ProbeRunner('codex-cli 0.145.0');
    const attestation = new StrictProviderHostMechanismAttestation();
    try {
      expect(
        await attestation.attestCli({
          tool: 'codex',
          executable: '/installed/codex',
          runner: codexRunner,
          sandbox,
        }),
      ).toEqual(providerHostRejected('codex_cli', 'provider_host_mechanism_unavailable'));
      expect(codexRunner.commands).toHaveLength(0);
    } finally {
      if (previousGate === undefined) delete process.env['COLLAB_CODEX_CLI_ENABLED'];
      else process.env['COLLAB_CODEX_CLI_ENABLED'] = previousGate;
    }
  });

  it('rejects CLI version drift with value-free evidence', async () => {
    const attestation = new StrictProviderHostMechanismAttestation();
    const driftRunner = new ProbeRunner('synthetic-drift-value');
    const drift = await attestation.attestCli({
      tool: 'claude',
      executable: '/installed/claude',
      runner: driftRunner,
      sandbox,
    });
    expect(drift).toEqual(providerHostRejected('claude_cli', 'provider_host_version_unknown'));
    expect(drift).toMatchObject({ wouldBlock: true });
    expect(JSON.stringify(drift)).not.toContain('synthetic-drift-value');
  });

  it('requires Codex stderr to be exactly empty', async () => {
    const previousGate = process.env['COLLAB_CODEX_CLI_ENABLED'];
    process.env['COLLAB_CODEX_CLI_ENABLED'] = '1';
    try {
      const attestation = new StrictProviderHostMechanismAttestation();
      const decision = await attestation.attestCli({
        tool: 'codex',
        executable: '/installed/codex',
        runner: new ProbeRunner('codex-cli 0.164.0\n', ' \n'),
        sandbox,
      });

      expect(decision).toEqual(
        providerHostRejected('codex_cli', 'provider_host_version_unknown'),
      );
    } finally {
      if (previousGate === undefined) delete process.env['COLLAB_CODEX_CLI_ENABLED'];
      else process.env['COLLAB_CODEX_CLI_ENABLED'] = previousGate;
    }
  });

  it('rejects extra Codex stdout material around the exact version line', async () => {
    const previousGate = process.env['COLLAB_CODEX_CLI_ENABLED'];
    process.env['COLLAB_CODEX_CLI_ENABLED'] = '1';
    try {
      const decision = await new StrictProviderHostMechanismAttestation().attestCli({
        tool: 'codex',
        executable: '/installed/codex',
        runner: new ProbeRunner(' codex-cli 0.164.0\n'),
        sandbox,
      });

      expect(decision).toEqual(
        providerHostRejected('codex_cli', 'provider_host_version_unknown'),
      );
    } finally {
      if (previousGate === undefined) delete process.env['COLLAB_CODEX_CLI_ENABLED'];
      else process.env['COLLAB_CODEX_CLI_ENABLED'] = previousGate;
    }
  });

  it('uses the explicit execution cwd for a workspaceless Codex probe', async () => {
    const previousGate = process.env['COLLAB_CODEX_CLI_ENABLED'];
    process.env['COLLAB_CODEX_CLI_ENABLED'] = '1';
    const workspacelessSandbox: RuntimeFilesystemSandboxPolicy = {
      ...sandbox,
      workspaceRoot: undefined,
      readRoots: ['/runtime'],
      mounts: sandbox.mounts.map(mount => ({ ...mount, root: '/runtime/.codex' })),
      execution: { ...sandbox.execution, cwd: '/runtime' },
    };
    const runner = new ProbeRunner('codex-cli 0.164.0\n');
    try {
      const decision = await new StrictProviderHostMechanismAttestation().attestCli({
        tool: 'codex',
        executable: '/installed/codex',
        runner,
        sandbox: workspacelessSandbox,
      });

      expect(decision).toEqual(providerHostReady('codex_cli'));
      expect(runner.commands[0]).toMatchObject({
        cwd: '/runtime',
        env: { CODEX_HOME: '/runtime/.codex' },
      });
    } finally {
      if (previousGate === undefined) delete process.env['COLLAB_CODEX_CLI_ENABLED'];
      else process.env['COLLAB_CODEX_CLI_ENABLED'] = previousGate;
    }
  });

  it('attenuates provider-native tools for the Codex version probe only', async () => {
    const previousGate = process.env['COLLAB_CODEX_CLI_ENABLED'];
    process.env['COLLAB_CODEX_CLI_ENABLED'] = '1';
    const toolEnabledSandbox: RuntimeFilesystemSandboxPolicy = {
      ...sandbox,
      execution: { ...sandbox.execution, providerNativeTools: 'allowed' },
    };
    const runner = new ProbeRunner('codex-cli 0.164.0\n');
    try {
      const decision = await new StrictProviderHostMechanismAttestation().attestCli({
        tool: 'codex',
        executable: '/installed/codex',
        runner,
        sandbox: toolEnabledSandbox,
      });

      expect(decision).toEqual(providerHostReady('codex_cli'));
      expect(runner.commands[0]?.sandbox?.execution.providerNativeTools).toBe('disabled');
      expect(toolEnabledSandbox.execution.providerNativeTools).toBe('allowed');
    } finally {
      if (previousGate === undefined) delete process.env['COLLAB_CODEX_CLI_ENABLED'];
      else process.env['COLLAB_CODEX_CLI_ENABLED'] = previousGate;
    }
  });

  it('preserves cancellation through the CLI version attestation probe', async () => {
    const controller = new AbortController();
    let receivedSignal: AbortSignal | undefined;
    const runner: CliCommandRunner = {
      async run(_command, cancellationSignal) {
        receivedSignal = cancellationSignal;
        controller.abort();
        throw new Error('probe process terminated');
      },
    };

    const attestation = new StrictProviderHostMechanismAttestation();
    await expect(
      attestation.attestCli({
        tool: 'claude',
        executable: '/installed/claude',
        runner,
        sandbox,
        cancellationSignal: controller.signal,
      }),
    ).rejects.toMatchObject({ name: 'AbortError' });
    expect(receivedSignal).toBe(controller.signal);
  });

  it('attests exact SDK versions on every call without caching', () => {
    const reads: string[] = [];
    const attestation = new StrictProviderHostMechanismAttestation({
      versionOf(packageName) {
        reads.push(packageName);
        return packageName === '@strands-agents/sdk' ? '1.4.0' : '0.11.6';
      },
    });

    expect(attestation.attestOpenAIAgents()).toEqual(providerHostReady('openai_agents_sdk'));
    expect(attestation.attestStrandsAgents()).toEqual(providerHostReady('strands_agents_sdk'));
    expect(attestation.attestOpenAIAgents()).toEqual(providerHostReady('openai_agents_sdk'));
    expect(reads).toEqual([
      '@openai/agents',
      '@openai/agents-core',
      '@strands-agents/sdk',
      '@openai/agents',
      '@openai/agents-core',
    ]);
  });
});
