import { randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { SecretStoreConfigurationError } from '../../adapters/outbound/secret-store/encrypted-local-secret-store.js';
import {
  AdminSecurityRuntimeConfigurationError,
  resolveAdminAuthMode,
  resolveAdminSecurityRuntimeOptions,
} from '../runtime/admin-security-runtime.options.js';
import {
  createAdminSecurityControlComposition,
  type AdminSecurityControlComposition,
} from './security-control.composition.js';

const createdDirectories: string[] = [];
const createdCompositions: AdminSecurityControlComposition[] = [];

afterEach(() => {
  for (const composition of createdCompositions.splice(0)) composition.close();
  for (const directory of createdDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

describe('Admin security-control composition', () => {
  it('shares one control-store authority across bootstrap application and security services', () => {
    const composition = createComposition({ bootstrapToken: 'configured-bootstrap-token' });

    expect(composition.application.readBootstrapStatus()).toEqual({ state: 'uninitialized' });
    const claimed = composition.application.claimBootstrap('configured-bootstrap-token');
    expect(claimed.outcome).toBe('claimed');
    expect(composition.securityControl.readBootstrap()).toMatchObject({
      state: 'configuring',
      revision: 2,
    });
    expect(JSON.stringify(composition)).not.toContain('configured-bootstrap-token');
  });

  it('does not compose secret functionality without a key', () => {
    const composition = createComposition();
    expect(composition.storageSecurityControl).toBeUndefined();
  });

  it('fails closed when secret functionality is requested without a configured key', () => {
    const directory = createDirectory();
    expect(() =>
      createAdminSecurityControlComposition(
        {
          databasePath: join(directory, 'control.db'),
          authMode: 'session',
          trustedOrigins: ['http://admin.test'],
          secureCookies: false,
          setupSessionTtlMs: 60_000,
          normalSessionTtlMs: 60_000,
          secretStore: {
            activeKeyVersion: 1,
            readableKeyVersions: [1],
            environment: {},
          },
        },
        { listTeams: async () => [] },
      ),
    ).toThrow(SecretStoreConfigurationError);
  });

  it('composes storage security only with an explicit external key', () => {
    const key = randomBytes(32).toString('base64');
    const composition = createComposition({
      secretStore: {
        activeKeyVersion: 1,
        readableKeyVersions: [1],
        environment: { COLLAB_CONTROL_SECRET_KEY_V1: key },
      },
    });
    expect(composition.storageSecurityControl).toBeDefined();
  });

  it('composes durable invitation security only with an explicit 256-bit HMAC key', () => {
    const pepper = new Uint8Array(randomBytes(32));
    const controlKey = randomBytes(32).toString('base64');
    const composition = createComposition({
      secretStore: {
        activeKeyVersion: 1,
        readableKeyVersions: [1],
        environment: { COLLAB_CONTROL_SECRET_KEY_V1: controlKey },
      },
      invitationSecurity: {
        keyId: 'invitation-v1',
        pepper,
      },
    });
    expect(composition.invitationSecurity).toBeDefined();
    expect(composition.invitationAdministration).toBeDefined();
    expect(composition.invitationRedemption).toBeDefined();

    expect(
      resolveAdminSecurityRuntimeOptions({
        COLLAB_INVITATION_HMAC_KEY_ID: 'invitation-v1',
        COLLAB_INVITATION_HMAC_KEY: Buffer.from(pepper).toString('base64'),
      }).invitationSecurity,
    ).toMatchObject({ keyId: 'invitation-v1' });
    expect(() =>
      resolveAdminSecurityRuntimeOptions({
        COLLAB_INVITATION_HMAC_KEY_ID: 'invitation-v1',
        COLLAB_INVITATION_HMAC_KEY: Buffer.from('short').toString('base64'),
      }),
    ).toThrow(AdminSecurityRuntimeConfigurationError);
  });

  it('rejects invalid auth modes and production dev-picker startup', () => {
    expect(() => resolveAdminAuthMode('invalid')).toThrow(AdminSecurityRuntimeConfigurationError);
    expect(() =>
      resolveAdminSecurityRuntimeOptions({
        NODE_ENV: 'production',
        COLLAB_AUTH_MODE: 'dev-picker',
        COLLAB_DEV_PICKER_ENABLED: 'true',
        COLLAB_TRUSTED_ORIGINS: 'https://admin.example',
      }),
    ).toThrow(AdminSecurityRuntimeConfigurationError);
    expect(() =>
      resolveAdminSecurityRuntimeOptions({
        NODE_ENV: 'production',
        COLLAB_TRUSTED_ORIGINS: 'https://admin.example',
        COLLAB_DIRECT_DASHBOARD_STORAGE_ACCESS: 'true',
      }),
    ).toThrow(AdminSecurityRuntimeConfigurationError);
    expect(
      resolveAdminSecurityRuntimeOptions({
        NODE_ENV: 'development',
        COLLAB_DIRECT_DASHBOARD_STORAGE_ACCESS: 'true',
      }).directDashboardStorageAccess,
    ).toBe(true);
    expect(() =>
      resolveAdminSecurityRuntimeOptions({
        NODE_ENV: 'development',
        COLLAB_AUTH_MODE: 'dev-picker',
      }),
    ).toThrow(AdminSecurityRuntimeConfigurationError);
    expect(
      resolveAdminSecurityRuntimeOptions({
        NODE_ENV: 'development',
        COLLAB_AUTH_MODE: 'dev-picker',
        COLLAB_DEV_PICKER_ENABLED: 'true',
      }).authMode,
    ).toBe('dev-picker');
    expect(() =>
      resolveAdminSecurityRuntimeOptions({
        WORKSPACE_SERVICE_URL: 'https://user:password@workspace.example/path',
      }),
    ).toThrow(AdminSecurityRuntimeConfigurationError);
    expect(() =>
      resolveAdminSecurityRuntimeOptions({
        COLLAB_INTERNAL_SERVICE_TOKEN: 'too-short',
      }),
    ).toThrow(AdminSecurityRuntimeConfigurationError);
    expect(
      resolveAdminSecurityRuntimeOptions({
        WORKSPACE_SERVICE_URL: 'http://localhost:3002',
        COLLAB_INTERNAL_SERVICE_TOKEN: 'i'.repeat(48),
      }),
    ).toMatchObject({
      workspaceServiceUrl: 'http://localhost:3002',
      internalServiceToken: 'i'.repeat(48),
    });
  });

  it('accepts only bounded, exact Admin service identity configuration', () => {
    const token = 's'.repeat(48);
    expect(
      resolveAdminSecurityRuntimeOptions({
        COLLAB_ADMIN_SERVICE_IDENTITIES_JSON: JSON.stringify([
          {
            serviceId: 'workspace-rsc',
            token,
            capabilities: ['team:read', 'workspace:read'],
          },
        ]),
      }).serviceIdentities,
    ).toEqual([
      {
        serviceId: 'workspace-rsc',
        audience: 'admin',
        token,
        capabilities: ['team:read', 'workspace:read'],
      },
    ]);
    expect(() =>
      resolveAdminSecurityRuntimeOptions({
        COLLAB_ADMIN_SERVICE_IDENTITIES_JSON: JSON.stringify([
          { serviceId: 'workspace-rsc', token, capabilities: ['admin:*'] },
        ]),
      }),
    ).toThrow(AdminSecurityRuntimeConfigurationError);
  });
});

function createComposition(
  options: Partial<Parameters<typeof createAdminSecurityControlComposition>[0]> = {},
): AdminSecurityControlComposition {
  const directory = createDirectory();
  const composition = createAdminSecurityControlComposition(
    {
      databasePath: join(directory, 'control.db'),
      authMode: 'session',
      trustedOrigins: ['http://admin.test'],
      secureCookies: false,
      setupSessionTtlMs: 60_000,
      normalSessionTtlMs: 60_000,
      ...options,
    },
    { listTeams: async () => [] },
  );
  createdCompositions.push(composition);
  return composition;
}

function createDirectory(): string {
  const directory = mkdtempSync(join(tmpdir(), 'collab-admin-composition-'));
  createdDirectories.push(directory);
  return directory;
}
