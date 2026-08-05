import { describe, expect, it } from 'vitest';
import {
  DESIGN_EDITOR_IMAGE_LAUNCH_POLICY_SCHEMA_VERSION,
  DESIGN_EDITOR_TEXT_LAUNCH_POLICY_SCHEMA_VERSION,
  type ModelConnectionCapability,
} from '@collab/app-tool-runtime';
import type { ModelCredentialResolver } from '../../ports/outbound/model-credential-resolver.js';
import type { ModelConnectionCatalogResolver } from '../../ports/outbound/model-connection-catalog-resolver.js';
import { InMemoryToolLaunchLeaseRepository } from '../../../adapters/outbound/tool-launch/in-memory-tool-launch-lease.repository.js';
import { DesignEditorToolLaunch } from './design-editor-tool-launch.js';

const now = new Date();
const policy = {
  schemaVersion: DESIGN_EDITOR_IMAGE_LAUNCH_POLICY_SCHEMA_VERSION,
  expectedPolicyRevision: 'settings-1',
  generator: {
    connectionRef: 'model-connection:user:openai:apiKey',
    providerId: 'openai' as const,
    modelId: 'image-model',
    quote: {
      currency: 'USD' as const,
      unit: 'generator-candidate' as const,
      unitCostMinor: 2,
      revision: 'operator-1',
    },
    quotaUnits: 12,
  },
  critic: { enabled: false as const },
  maxCostMinor: 24,
  timeoutMs: 180_000,
  updatedAt: now.toISOString(),
};

function credentialResolver(
  capabilities: ModelConnectionCapability[] = ['image.generate'],
  availableModels: string[] = ['image-model'],
): ModelCredentialResolver {
  return {
    async resolve() {
      return {
        connectionRef: policy.generator.connectionRef,
        providerId: 'openai',
        credentialStatus: 'ready',
        capabilities: [...capabilities],
        availableModels,
        secret: 'sentinel-provider-secret',
        credentialRevision: 'credential-1',
      };
    },
  };
}

function textConnections(): ModelConnectionCatalogResolver {
  return {
    async resolve() {
      return {
        connectionRef: 'model-connection:user:codex:cli',
        providerId: 'codex',
        credentialStatus: 'ready',
        capabilities: ['text.generate', 'code.generate'],
        availableModels: ['gpt-account-supported'],
        modelCatalogRevision: 'catalog-1',
      };
    },
  };
}

function service(
  credentials = credentialResolver(),
  modelConnections = textConnections(),
  config: Partial<ConstructorParameters<typeof DesignEditorToolLaunch>[3]> = {},
) {
  return new DesignEditorToolLaunch(
    credentials,
    modelConnections,
    new InMemoryToolLaunchLeaseRepository(),
    {
      toolUrl: 'http://127.0.0.1:5180',
      provisionEndpoint: 'http://127.0.0.1:5180/api/tool-session/provision',
      allowedWebOrigins: ['http://127.0.0.1:5173'],
      ttlMs: 60_000,
      sessionTtlMs: 4 * 60 * 60 * 1_000,
      ...config,
    },
    () => now,
  );
}

function command() {
  return {
    actor: {
      userId: 'user-1',
      origin: 'http://127.0.0.1:5173',
      teamId: 'team-a',
      projectId: 'project-a',
    },
    toolId: 'design-editor',
    scope: { appId: 'agent-runtime-observer', runId: 'run-a' },
    settingsRevision: 'settings-1',
    imagePolicy: policy,
    idempotencyKey: 'launch-1',
  };
}

describe('DesignEditorToolLaunch', () => {
  it('issues an opaque single-use grant and keeps the credential server-side', async () => {
    const launch = service();
    const grant = await launch.issue(command());

    expect(JSON.stringify(grant)).not.toContain('sentinel-provider-secret');
    const lease = await launch.consume(grant.provisioningToken);
    expect(lease?.credential?.secret).toBe('sentinel-provider-secret');
    expect(lease?.tenant).toEqual({ teamId: 'team-a', projectId: 'project-a' });
    expect(lease?.scope).toEqual({ appId: 'agent-runtime-observer', runId: 'run-a' });
    await expect(launch.consume(grant.provisioningToken)).resolves.toBeUndefined();
  });

  it('rejects CLI-like text-only capability before issuing a lease', async () => {
    const launch = service(credentialResolver(['text.generate']));
    await expect(launch.issue(command())).rejects.toThrow(/capability-missing/u);
  });

  it('rejects untrusted origins and stale settings revisions', async () => {
    const launch = service();
    await expect(
      launch.issue({
        ...command(),
        actor: { userId: 'user-1', origin: 'https://attacker.example' },
      }),
    ).rejects.toThrow(/origin/u);
    await expect(
      launch.issue({
        ...command(),
        settingsRevision: 'settings-2',
      }),
    ).rejects.toThrow(/revision conflict/u);
  });

  it('requires the tool and provision endpoint to share an origin dedicated from React', async () => {
    await expect(
      service(credentialResolver(), textConnections(), {
        toolUrl: 'http://127.0.0.1:5173/design-editor',
        provisionEndpoint: 'http://127.0.0.1:5173/api/tool-session/provision',
      }).issue(command()),
    ).rejects.toThrow(/dedicated/u);
    await expect(
      service(credentialResolver(), textConnections(), {
        provisionEndpoint: 'http://127.0.0.1:5190/api/tool-session/provision',
      }).issue(command()),
    ).rejects.toThrow(/provisioning endpoint/u);
  });

  it('rejects malformed app/run scope before issuing a lease', async () => {
    const launch = service();
    await expect(
      launch.issue({ ...command(), scope: { appId: '../other-app', runId: 'run-a' } }),
    ).rejects.toThrow(/launch scope/u);
  });

  it('returns the same token only for an identical idempotent retry', async () => {
    const launch = service();
    const first = await launch.issue(command());
    const replay = await launch.issue(command());
    expect(replay.provisioningToken).toBe(first.provisioningToken);
    await expect(
      launch.issue({
        ...command(),
        imagePolicy: { ...policy, timeoutMs: 200_000 },
      }),
    ).rejects.toThrow(/different settings/u);
  });

  it('revokes an unconsumed grant when its credential revision is revoked', async () => {
    const launch = service();
    const grant = await launch.issue(command());
    await expect(launch.revokeCredential('credential-1')).resolves.toBe(1);
    await expect(launch.consume(grant.provisioningToken)).resolves.toBeUndefined();
  });

  it('issues a text-only tool session without resolving an image credential', async () => {
    const resolve = async () => {
      throw new Error('image credential resolver must not run');
    };
    const launch = service({ resolve });
    const { imagePolicy: _imagePolicy, ...textCommand } = command();
    const grant = await launch.issue(textCommand);
    const lease = await launch.consume(grant.provisioningToken);
    expect(lease?.credential).toBeUndefined();
    expect(lease?.imagePolicy).toBeUndefined();
  });

  it('issues a same-credential critic policy with independently metered model and quota', async () => {
    const launch = service(
      credentialResolver(['image.generate', 'image.evaluate'], ['image-model', 'vision-model']),
    );
    const criticPolicy = {
      ...policy,
      critic: {
        enabled: true as const,
        connectionRef: policy.generator.connectionRef,
        providerId: 'openai' as const,
        modelId: 'vision-model',
        quote: {
          currency: 'USD' as const,
          unit: 'vision-critic-evaluation' as const,
          unitCostMinor: 1,
          revision: 'operator-critic-1',
        },
        quotaUnits: 12,
      },
      maxCostMinor: 36,
    };
    const grant = await launch.issue({ ...command(), imagePolicy: criticPolicy });
    const lease = await launch.consume(grant.provisioningToken);
    expect(lease?.imagePolicy?.critic).toMatchObject({
      enabled: true,
      modelId: 'vision-model',
      quotaUnits: 12,
    });
  });

  it('pins an owner-scoped authenticated text model into the tool lease', async () => {
    const launch = service();
    const textPolicy = {
      schemaVersion: DESIGN_EDITOR_TEXT_LAUNCH_POLICY_SCHEMA_VERSION,
      expectedPolicyRevision: 'settings-1',
      connectionRef: 'model-connection:user:codex:cli',
      providerId: 'codex' as const,
      modelId: 'gpt-account-supported',
      modelCatalogRevision: 'catalog-1',
      reasoningEffort: 'high' as const,
      updatedAt: now.toISOString(),
    };
    const grant = await launch.issue({ ...command(), textPolicy });
    const lease = await launch.consume(grant.provisioningToken);
    expect(lease?.textExecution).toEqual(textPolicy);
  });

  it('rejects a browser-selected text model outside the authenticated connection catalog', async () => {
    const launch = service();
    await expect(
      launch.issue({
        ...command(),
        textPolicy: {
          schemaVersion: DESIGN_EDITOR_TEXT_LAUNCH_POLICY_SCHEMA_VERSION,
          expectedPolicyRevision: 'settings-1',
          connectionRef: 'model-connection:user:codex:cli',
          providerId: 'codex',
          modelId: 'gpt-unsupported',
          modelCatalogRevision: 'catalog-1',
          reasoningEffort: 'high',
          updatedAt: now.toISOString(),
        },
      }),
    ).rejects.toThrow(/text launch is not ready/u);
  });

  it('rejects a text policy copied from a stale account model catalog', async () => {
    const launch = service();
    await expect(
      launch.issue({
        ...command(),
        textPolicy: {
          schemaVersion: DESIGN_EDITOR_TEXT_LAUNCH_POLICY_SCHEMA_VERSION,
          expectedPolicyRevision: 'settings-1',
          connectionRef: 'model-connection:user:codex:cli',
          providerId: 'codex',
          modelId: 'gpt-account-supported',
          modelCatalogRevision: 'catalog-old',
          reasoningEffort: 'high',
          updatedAt: now.toISOString(),
        },
      }),
    ).rejects.toThrow(/text launch is not ready/u);
  });
});
