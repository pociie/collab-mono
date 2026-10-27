import { describe, expect, it } from 'vitest';
import { resolveBoardSecurityRuntimeOptions } from './board-security.options.js';

const TOKEN = 'board-runtime-service-token-at-least-thirty-two-characters';

describe('Board security runtime options', () => {
  it('fails production startup without an explicit trusted origin', () => {
    expect(() => resolveBoardSecurityRuntimeOptions({ NODE_ENV: 'production' })).toThrow(
      'Board security runtime configuration is invalid',
    );
  });

  it('keeps direct-dashboard storage access development-only', () => {
    expect(
      resolveBoardSecurityRuntimeOptions({
        NODE_ENV: 'development',
        COLLAB_DIRECT_DASHBOARD_STORAGE_ACCESS: 'true',
      }).directDashboardStorageAccess,
    ).toBe(true);
    expect(() =>
      resolveBoardSecurityRuntimeOptions({
        NODE_ENV: 'production',
        COLLAB_TRUSTED_ORIGINS: 'https://collab.example',
        COLLAB_DIRECT_DASHBOARD_STORAGE_ACCESS: 'true',
      }),
    ).toThrow('Board security runtime configuration is invalid');
  });

  it('parses closed exact service identities without wildcard capabilities', () => {
    const options = resolveBoardSecurityRuntimeOptions({
      COLLAB_TRUSTED_ORIGINS: 'https://collab.example',
      COLLAB_BOARD_SERVICE_IDENTITIES_JSON: JSON.stringify([
        {
          serviceId: 'chat-gateway',
          token: TOKEN,
          capabilities: ['workspace:read'],
        },
      ]),
    });
    expect(options.serviceIdentities).toEqual([
      {
        serviceId: 'chat-gateway',
        token: TOKEN,
        capabilities: ['workspace:read'],
      },
    ]);
    expect(() =>
      resolveBoardSecurityRuntimeOptions({
        COLLAB_BOARD_SERVICE_IDENTITIES_JSON: JSON.stringify([
          { serviceId: 'chat-gateway', token: TOKEN, capabilities: ['workspace:*'] },
        ]),
      }),
    ).toThrow('Board security runtime configuration is invalid');
  });

  it('rejects duplicate service identities and credentials', () => {
    expect(() =>
      resolveBoardSecurityRuntimeOptions({
        COLLAB_BOARD_SERVICE_IDENTITIES_JSON: JSON.stringify([
          { serviceId: 'service-a', token: TOKEN, capabilities: ['workspace:read'] },
          { serviceId: 'service-b', token: TOKEN, capabilities: ['workspace:read'] },
        ]),
      }),
    ).toThrow('Board security runtime configuration is invalid');
  });
});
