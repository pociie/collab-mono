import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  HARNESS_EXECUTION_MODES,
  RUNTIME_CAPABILITY_IDS,
  RUNTIME_MODE_POLICY_VERSION,
  RUNTIME_MODE_TRANSITION_TARGETS,
  RuntimeModePolicyCatalog,
} from '../domain/execution-mode/index.js';

interface ModeCatalog {
  readonly catalogVersion: number;
  readonly status: 'report_only';
  readonly authorityEffect: 'none';
  readonly modes: readonly {
    readonly id: string;
    readonly candidateCapabilities: readonly string[];
    readonly transitionTargets: readonly string[];
    readonly authorityEffect: 'none';
  }[];
}

interface CapabilityCatalog {
  readonly catalogVersion: number;
  readonly capabilities: readonly { readonly id: string }[];
}

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../../../../');

function readCatalog<T>(path: string): T {
  return JSON.parse(
    readFileSync(resolve(repositoryRoot, path), 'utf8'),
  ) as T;
}

describe('AI execution catalog/runtime parity', () => {
  const modes = readCatalog<ModeCatalog>(
    'artifacts/loop-architecture/components/execution-routing/patterns/six-mode-execution-routing/policy/ai-execution-mode.policy.json',
  );
  const capabilities = readCatalog<CapabilityCatalog>(
    'artifacts/agent-loop/execution-preparation/tool-capability-resolution/policy/runtime-capability.policy.json',
  );

  it('pins runtime vocabulary and policy version to the artifact catalogs', () => {
    expect(HARNESS_EXECUTION_MODES).toEqual(modes.modes.map(mode => mode.id));
    expect(RUNTIME_CAPABILITY_IDS).toEqual(
      capabilities.capabilities.map(capability => capability.id),
    );
    expect(modes.catalogVersion).toBe(capabilities.catalogVersion);
    expect(RUNTIME_MODE_POLICY_VERSION).toBe(`ai-execution-mode-catalog-v${modes.catalogVersion}`);
    expect(modes.status).toBe('report_only');
    expect(modes.authorityEffect).toBe('none');
    expect(modes.modes.every(mode => mode.authorityEffect === 'none')).toBe(true);
    expect(RUNTIME_MODE_TRANSITION_TARGETS).toEqual(
      Object.fromEntries(modes.modes.map(mode => [mode.id, mode.transitionTargets])),
    );
  });

  it('derives exactly the candidate capability set declared for each mode', () => {
    const catalog = RuntimeModePolicyCatalog.standard();

    for (const mode of modes.modes) {
      const envelope = catalog.derive({
        mode: mode.id,
        capabilityRequests: mode.candidateCapabilities.map(capabilityId => ({
          capabilityId,
          requirement: 'optional',
          evidenceRefs: [`catalog:${capabilityId}`],
        })),
        ...(mode.candidateCapabilities.includes('workspace_write')
          ? {
              workspace: {
                status: 'write_authorized',
                root: '/catalog-parity',
                authorityRef: 'catalog:workspace-authority',
              },
            }
          : mode.candidateCapabilities.includes('workspace_read')
            ? {
                workspace: {
                  status: 'read_authorized',
                  root: '/catalog-parity',
                  authorityRef: 'catalog:workspace-authority',
                },
              }
            : {}),
      });

      expect(envelope.execution.capabilityRequests.map(request => request.capabilityId)).toEqual(
        mode.candidateCapabilities,
      );
    }
  });
});
