import { describe, expect, it, vi } from 'vitest';
import { ReadPersonalAgentSettingsHandler } from './query-handlers.js';
import { ReadPersonalAgentSettingsQuery } from './queries.js';
import type { PersonalSettingsService } from '../../../outbound/personal-settings/personal-settings.service.js';

describe('ReadPersonalAgentSettingsHandler', () => {
  it('uses default agent settings when the user has no persisted personal settings', async () => {
    const personalSettings = {
      findAgentSettingsByUser: vi.fn().mockResolvedValue(undefined),
      defaultAgentSettingsForUser: vi.fn().mockResolvedValue({
        userId: 'metrix.observer',
        overrides: [],
        modelAuth: [
          {
            providerId: 'codex',
            connectionMethod: 'cli',
            authenticated: true,
          },
        ],
      }),
    } as unknown as PersonalSettingsService;
    const handler = new ReadPersonalAgentSettingsHandler(personalSettings);

    await expect(
      handler.execute(new ReadPersonalAgentSettingsQuery('metrix.observer')),
    ).resolves.toMatchObject({
      userId: 'metrix.observer',
      modelAuth: [
        expect.objectContaining({
          providerId: 'codex',
          connectionMethod: 'cli',
          authenticated: true,
        }),
      ],
    });
    expect(personalSettings.defaultAgentSettingsForUser).toHaveBeenCalledWith('metrix.observer');
  });
});
