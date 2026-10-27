import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import {
  providerHostReady,
  providerHostRejected,
  type ProviderHostReadinessDecision,
} from '../../../application/model-execution/provider-host-enforcement.js';
import type { RuntimeFilesystemSandboxPolicy } from '../../../application/runtime-filesystem-sandbox.js';
import { throwIfRuntimeDriverCancelled } from '../../../application/runtime-driver-event-admission.js';
import type { CliCommandRunner } from './cli-command-runner.js';
import { codexHomeEnvironment } from './cli/codex-cli-environment.js';
import type { CliModelTool } from './cli/cli-model-adapter.js';

export interface ProviderHostCliAttestationInput {
  readonly tool: CliModelTool;
  readonly executable: string;
  readonly runner: CliCommandRunner;
  readonly sandbox: RuntimeFilesystemSandboxPolicy;
  readonly cancellationSignal?: AbortSignal;
}

export interface ProviderHostMechanismAttestation {
  attestCli(input: ProviderHostCliAttestationInput): Promise<ProviderHostReadinessDecision>;
  attestOpenAIAgents(): ProviderHostReadinessDecision;
  attestStrandsAgents(): ProviderHostReadinessDecision;
}

export interface ProviderHostSdkVersionSource {
  versionOf(packageName: string): string | undefined;
}

const moduleRequire = createRequire(import.meta.url);

function installedPackageVersion(packageName: string): string | undefined {
  try {
    let cursor = dirname(moduleRequire.resolve(packageName));
    for (let depth = 0; depth < 12; depth += 1) {
      try {
        const parsed = JSON.parse(readFileSync(join(cursor, 'package.json'), 'utf8')) as {
          name?: unknown;
          version?: unknown;
        };
        if (parsed.name === packageName) {
          return typeof parsed.version === 'string' ? parsed.version : undefined;
        }
      } catch {
        // Keep walking towards the package root.
      }
      const parent = dirname(cursor);
      if (parent === cursor) break;
      cursor = parent;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

const defaultSdkVersionSource: ProviderHostSdkVersionSource = {
  versionOf: installedPackageVersion,
};

function exactSdkVersion(
  source: ProviderHostSdkVersionSource,
  packageName: string,
  expected: string,
): 'ready' | 'missing' | 'unknown' | 'unreadable' {
  try {
    const version = source.versionOf(packageName);
    if (version === undefined) return 'missing';
    return version === expected ? 'ready' : 'unknown';
  } catch {
    return 'unreadable';
  }
}

function sdkDecision(
  mechanism: 'openai_agents_sdk' | 'strands_agents_sdk',
  states: readonly ('ready' | 'missing' | 'unknown' | 'unreadable')[],
): ProviderHostReadinessDecision {
  if (states.every(state => state === 'ready')) return providerHostReady(mechanism);
  if (states.includes('unreadable')) {
    return providerHostRejected(mechanism, 'provider_host_version_unreadable');
  }
  if (states.includes('missing')) {
    return providerHostRejected(mechanism, 'provider_host_version_missing');
  }
  return providerHostRejected(mechanism, 'provider_host_version_unknown');
}

export class StrictProviderHostMechanismAttestation implements ProviderHostMechanismAttestation {
  constructor(private readonly versions: ProviderHostSdkVersionSource = defaultSdkVersionSource) {}

  async attestCli(input: ProviderHostCliAttestationInput): Promise<ProviderHostReadinessDecision> {
    if (input.tool === 'codex' && process.env['COLLAB_CODEX_CLI_ENABLED'] !== '1') {
      return providerHostRejected('codex_cli', 'provider_host_mechanism_unavailable');
    }
    const isClaude = input.tool === 'claude';
    const isCodex = input.tool === 'codex';
    const mechanism = isClaude ? 'claude_cli' : isCodex ? 'codex_cli' : 'ollama_cli';
    const probeSandbox: RuntimeFilesystemSandboxPolicy = {
      ...input.sandbox,
      execution: {
        ...input.sandbox.execution,
        providerNativeTools: 'disabled',
      },
    };
    try {
      const result = await input.runner.run(
        {
          profile: isClaude
            ? 'claude_version_probe'
            : isCodex
              ? 'codex_version_probe'
              : 'ollama_version_probe',
          policyVersion: 'g2-a1-v1',
          executable: input.executable,
          args: ['--version'],
          ...(isCodex ? { env: codexHomeEnvironment(probeSandbox) } : {}),
          cwd: probeSandbox.execution.cwd ?? probeSandbox.workspaceRoot,
          sandbox: probeSandbox,
        },
        input.cancellationSignal,
      );
      const expected = isClaude
        ? '2.1.178 (Claude Code)'
        : isCodex
          ? 'codex-cli 0.164.0'
          : 'ollama version is 0.31.1';
      if (!result.stdout.trim()) {
        return providerHostRejected(mechanism, 'provider_host_version_missing');
      }
      const stdoutMatches = isCodex
        ? result.stdout === expected
          || result.stdout === `${expected}\n`
          || result.stdout === `${expected}\r\n`
        : result.stdout.trim() === expected;
      const stderrPresent = isCodex ? result.stderr !== '' : Boolean(result.stderr.trim());
      if (!stdoutMatches || stderrPresent) {
        return providerHostRejected(mechanism, 'provider_host_version_unknown');
      }
      return providerHostReady(mechanism);
    } catch {
      throwIfRuntimeDriverCancelled(input.cancellationSignal);
      return providerHostRejected(mechanism, 'provider_host_version_unreadable');
    }
  }

  attestOpenAIAgents(): ProviderHostReadinessDecision {
    return sdkDecision('openai_agents_sdk', [
      exactSdkVersion(this.versions, '@openai/agents', '0.11.6'),
      exactSdkVersion(this.versions, '@openai/agents-core', '0.11.6'),
    ]);
  }

  attestStrandsAgents(): ProviderHostReadinessDecision {
    return sdkDecision('strands_agents_sdk', [
      exactSdkVersion(this.versions, '@strands-agents/sdk', '1.4.0'),
    ]);
  }
}
