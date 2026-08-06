import { createHmac } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createToolRedemptionAuthPayload } from '@collab/app-tool-runtime';
import { ToolLaunchController } from './tool-launch.controller.js';
import type { DesignEditorToolLaunch } from '../../../application/use-cases/tool-launch/design-editor-tool-launch.js';
import type { PersonalSettingsService } from '../../outbound/personal-settings/personal-settings.service.js';
import type { DesignEditorSessionRevoker } from '../../outbound/tool-launch/design-editor-session-revoker.js';
import type { RequestAuthorityHttpResolver } from './security/request-authority-http-resolver.js';

afterEach(() => {
  vi.unstubAllEnvs();
});

function controller(consume: ReturnType<typeof vi.fn>) {
  return new ToolLaunchController(
    {} as PersonalSettingsService,
    { consume } as unknown as DesignEditorToolLaunch,
    {} as DesignEditorSessionRevoker,
    browserAuthorities(),
  );
}

function browserAuthorities(): RequestAuthorityHttpResolver {
  return {
    resolve: vi.fn(async () => ({
      outcome: 'available' as const,
      authority: {
        kind: 'browser' as const,
        sessionId: 'session-1',
        principalId: 'user-1',
        memberships: [],
        systemPermissions: [],
      },
    })),
  } as unknown as RequestAuthorityHttpResolver;
}

const lease = {
  userId: 'user-1',
  origin: 'https://web.example.test',
  toolId: 'design-editor' as const,
  tenant: {},
  scope: { appId: 'observer' },
  settingsRevision: 'settings-1',
  expiresAt: new Date(Date.now() + 60_000).toISOString(),
  sessionExpiresAt: new Date(Date.now() + 60_000).toISOString(),
};

describe('ToolLaunchController redemption authentication', () => {
  it('authenticates a production request before consuming the one-time token', async () => {
    const secret = 'production-redemption-secret-at-least-32-bytes';
    const timestamp = String(Date.now());
    const toolOrigin = 'https://design.example.test';
    const provisioningToken = 'one-time-production-token';
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('COLLAB_DESIGN_EDITOR_URL', toolOrigin);
    vi.stubEnv('COLLAB_DESIGN_EDITOR_LAUNCH_REDEMPTION_SECRET', secret);
    const payload = createToolRedemptionAuthPayload({
      timestamp,
      toolOrigin,
      provisioningToken,
    });
    const signature = `v1:${createHmac('sha256', secret).update(payload).digest('base64url')}`;
    const consume = vi.fn(async () => lease);
    const response = { setHeader: vi.fn() };

    await expect(
      controller(consume).redeemToolLaunchSession(
        { headers: {}, socket: { remoteAddress: '203.0.113.10' } },
        toolOrigin,
        timestamp,
        signature,
        { provisioningToken },
        response,
      ),
    ).resolves.toEqual(lease);
    expect(consume).toHaveBeenCalledOnce();
    expect(response.setHeader).toHaveBeenCalledWith('Cache-Control', 'no-store');
  });

  it('does not consume a grant when production authentication fails', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('COLLAB_DESIGN_EDITOR_URL', 'https://design.example.test');
    vi.stubEnv(
      'COLLAB_DESIGN_EDITOR_LAUNCH_REDEMPTION_SECRET',
      'production-redemption-secret-at-least-32-bytes',
    );
    const consume = vi.fn(async () => lease);

    await expect(
      controller(consume).redeemToolLaunchSession(
        { headers: {}, socket: { remoteAddress: '203.0.113.10' } },
        'https://design.example.test',
        String(Date.now()),
        undefined,
        { provisioningToken: 'one-time-production-token' },
        { setHeader: vi.fn() },
      ),
    ).rejects.toMatchObject({ status: 403 });
    expect(consume).not.toHaveBeenCalled();
  });

  it('keeps the development profile loopback-only', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('COLLAB_DESIGN_EDITOR_URL', 'http://127.0.0.1:5180');
    const consume = vi.fn(async () => lease);

    await expect(
      controller(consume).redeemToolLaunchSession(
        { headers: {}, socket: { remoteAddress: '198.51.100.8' } },
        'http://127.0.0.1:5180',
        undefined,
        undefined,
        { provisioningToken: 'development-token' },
        { setHeader: vi.fn() },
      ),
    ).rejects.toMatchObject({ status: 403 });
    expect(consume).not.toHaveBeenCalled();
  });
});

describe('ToolLaunchController credential rotation', () => {
  it('verifies first, revokes the previous revision, and only then commits the replacement', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    const events: string[] = [];
    const prepared = {
      userId: 'user-1',
      apiKey: 'replacement-key',
      selectedModel: 'image-model',
      verification: {
        providerId: 'openai' as const,
        generatorModel: 'image-model',
        availableModels: ['image-model'],
        capabilities: ['image.generate' as const],
        checkedAt: new Date().toISOString(),
        revision: 'catalog-2',
      },
    };
    const settings = { userId: 'user-1', overrides: [], modelAuth: [] };
    const personalSettings = {
      resolveModelCredential: vi.fn(() => ({ revision: 'credential-old' })),
      prepareOpenAiCredential: vi.fn(async () => {
        events.push('verified');
        return prepared;
      }),
      commitPreparedOpenAiCredential: vi.fn(async () => {
        events.push('committed');
        return settings;
      }),
    };
    const launch = {
      revokeCredential: vi.fn(async () => {
        events.push('grant-revoked');
        return 1;
      }),
    };
    const sessionRevoker = {
      revokeCredential: vi.fn(async () => {
        events.push('session-revoked');
        return 1;
      }),
    };
    const subject = new ToolLaunchController(
      personalSettings as unknown as PersonalSettingsService,
      launch as unknown as DesignEditorToolLaunch,
      sessionRevoker as unknown as DesignEditorSessionRevoker,
      browserAuthorities(),
    );

    await expect(
      subject.storeOpenAiCredential(
        { headers: { cookie: 'collab_user_id=user-1' } },
        { apiKey: 'replacement-key', selectedModel: 'image-model' },
      ),
    ).resolves.toEqual(settings);

    expect(events[0]).toBe('verified');
    expect(events.at(-1)).toBe('committed');
    expect(events.slice(1, -1).sort()).toEqual(['grant-revoked', 'session-revoked']);
  });

  it('does not activate the prepared replacement when previous-session revocation fails', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    const commitPreparedOpenAiCredential = vi.fn();
    const personalSettings = {
      resolveModelCredential: vi.fn(() => ({ revision: 'credential-old' })),
      prepareOpenAiCredential: vi.fn(async () => ({
        userId: 'user-1',
        apiKey: 'replacement-key',
        selectedModel: 'image-model',
        verification: {
          providerId: 'openai' as const,
          generatorModel: 'image-model',
          availableModels: ['image-model'],
          capabilities: ['image.generate' as const],
          checkedAt: new Date().toISOString(),
          revision: 'catalog-2',
        },
      })),
      commitPreparedOpenAiCredential,
    };
    const subject = new ToolLaunchController(
      personalSettings as unknown as PersonalSettingsService,
      { revokeCredential: vi.fn(async () => 1) } as unknown as DesignEditorToolLaunch,
      {
        revokeCredential: vi.fn(async () => {
          throw new Error('revocation unavailable');
        }),
      } as unknown as DesignEditorSessionRevoker,
      browserAuthorities(),
    );

    await expect(
      subject.storeOpenAiCredential(
        { headers: { cookie: 'collab_user_id=user-1' } },
        { apiKey: 'replacement-key', selectedModel: 'image-model' },
      ),
    ).rejects.toMatchObject({ status: 400 });
    expect(commitPreparedOpenAiCredential).not.toHaveBeenCalled();
  });
});
