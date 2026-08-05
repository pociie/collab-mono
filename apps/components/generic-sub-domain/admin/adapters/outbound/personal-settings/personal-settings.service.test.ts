import { describe, expect, it, vi } from 'vitest';
import type { CollabPersonalSettings } from '@collab/feature-team-collaboration/composition';
import type { StorageConfigService } from '../storage/runtime-config/storage-config.service.js';
import type { LocalCliAuthService } from './local-cli-auth.service.js';
import { ModelCredentialVault } from './model-credential-vault.js';
import { PersonalSettingsService } from './personal-settings.service.js';
import type { OpenAiImageModelAccessProbe } from '../../../application/ports/outbound/openai-image-model-access-probe.js';

describe('PersonalSettingsService legacy credential migration', () => {
  it('moves a legacy API key into the vault and removes plaintext from the durable source record', async () => {
    let records: CollabPersonalSettings[] = [
      {
        userId: 'user-1',
        activeTeamId: 'team-1',
        activeProjectId: 'project-1',
        assignedWorkAreaIds: [],
        modelAuth: [
          {
            providerId: 'openai',
            connectionMethod: 'apiKey' as const,
            selectedModel: 'image-model',
            apiKey: 'sentinel-legacy-plaintext',
          },
        ],
      },
    ];
    const writeAll = vi.fn(async (next: CollabPersonalSettings[]) => {
      records = structuredClone(next);
    });
    const writeUserProfile = vi.fn(async () => undefined);
    const vault = new ModelCredentialVault();
    const service = new PersonalSettingsService(
      {
        obsidianConfigured: false,
        obsidianApiUrl: '',
        obsidianApiKey: '',
      } as StorageConfigService,
      {
        status: vi.fn(async () => ({ found: false, authenticated: false })),
      } as unknown as LocalCliAuthService,
      vault,
      {} as OpenAiImageModelAccessProbe,
    );
    Object.assign(service as object, {
      adapter: {
        readAll: async () => structuredClone(records),
        writeAll,
      },
      runtimeProfileArtifact: { writeUserProfile },
    });

    const projected = await service.findAgentSettingsByUser('user-1');

    expect(writeAll).toHaveBeenCalledOnce();
    expect(writeUserProfile).toHaveBeenCalledOnce();
    expect(JSON.stringify(records)).not.toContain('sentinel-legacy-plaintext');
    expect(JSON.stringify(projected)).not.toContain('sentinel-legacy-plaintext');
    const connectionRef = vault.list('user-1')[0]?.connectionRef;
    expect(connectionRef).toBeTruthy();
    expect(vault.resolve('user-1', connectionRef!)).toMatchObject({
      secret: 'sentinel-legacy-plaintext',
      selectedModel: 'image-model',
    });
  });
});
