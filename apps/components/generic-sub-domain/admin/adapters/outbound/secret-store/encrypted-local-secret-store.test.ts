import { randomBytes } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, sep } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import {
  EncryptedLocalSecretStore,
  SecretStoreAccessError,
  SecretStoreConfigurationError,
} from './encrypted-local-secret-store.js';

const TEMP_DIRECTORY_PREFIX = join(tmpdir(), 'collab-admin-secret-');
const cleanupDirectories: string[] = [];
const openStores: EncryptedLocalSecretStore[] = [];

function temporaryDatabasePath(): { directory: string; databasePath: string } {
  const directory = mkdtempSync(TEMP_DIRECTORY_PREFIX);
  cleanupDirectories.push(directory);
  return { directory, databasePath: join(directory, 'admin-control.db') };
}

function environmentKey(): string {
  return randomBytes(32).toString('base64');
}

function openStore(
  databasePath: string,
  key: string,
  version = 1,
  now?: () => Date,
): EncryptedLocalSecretStore {
  const store = EncryptedLocalSecretStore.fromEnvironment({
    databasePath,
    activeKeyVersion: version,
    environment: {
      [`COLLAB_CONTROL_SECRET_KEY_V${version}`]: key,
    },
    ...(now ? { now } : {}),
  });
  openStores.push(store);
  return store;
}

afterEach(() => {
  for (const store of openStores.splice(0)) store.close();
  for (const directory of cleanupDirectories.splice(0)) {
    if (!directory.startsWith(`${TEMP_DIRECTORY_PREFIX}`) || directory.includes(`..${sep}`)) {
      throw new Error('Refusing to clean an unexpected test directory');
    }
    rmSync(directory, { recursive: true, force: true });
  }
});

describe('EncryptedLocalSecretStore', () => {
  it('round-trips authenticated encryption across restart while exposing only safe metadata', () => {
    const { databasePath } = temporaryDatabasePath();
    const key = environmentKey();
    const secretValue = randomBytes(48).toString('base64url');
    const first = openStore(databasePath, key);

    const metadata = first.store({
      purpose: 'team-storage-credential',
      value: secretValue,
    });
    expect(first.read(metadata)).toBe(secretValue);
    expect(metadata).toEqual({
      secretId: expect.stringMatching(/^secret_/),
      purpose: 'team-storage-credential',
      keyVersion: 1,
      revision: 1,
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    });
    expect(JSON.stringify(metadata)).not.toContain(secretValue);
    first.close();

    expect(readFileSync(databasePath).toString('latin1')).not.toContain(secretValue);
    const restarted = openStore(databasePath, key);
    expect(restarted.metadata(metadata)).toEqual(metadata);
    expect(restarted.read(metadata)).toBe(secretValue);
  });

  it('fails closed when the external key is missing, malformed, or wrong', () => {
    const { databasePath } = temporaryDatabasePath();

    expect(() =>
      EncryptedLocalSecretStore.fromEnvironment({
        databasePath,
        environment: {},
      }),
    ).toThrow(SecretStoreConfigurationError);
    expect(() => openStore(databasePath, 'not-base64')).toThrow(SecretStoreConfigurationError);

    const correctKey = environmentKey();
    const first = openStore(databasePath, correctKey);
    const metadata = first.store({
      purpose: 'workspace-storage-credential',
      value: randomBytes(48).toString('base64url'),
    });
    first.close();

    const wrongKeyStore = openStore(databasePath, environmentKey());
    expect(() => wrongKeyStore.read(metadata)).toThrow(SecretStoreAccessError);
    expect(() => wrongKeyStore.read(metadata)).toThrow('Admin secret material is unavailable');
    expect(() =>
      wrongKeyStore.replace({
        reference: metadata,
        value: randomBytes(48).toString('base64url'),
      }),
    ).toThrow(SecretStoreAccessError);
  });

  it('replaces a secret under the same opaque reference and survives restart', () => {
    const { databasePath } = temporaryDatabasePath();
    const key = environmentKey();
    const originalValue = randomBytes(48).toString('base64url');
    const replacementValue = randomBytes(48).toString('base64url');
    let now = new Date('2026-07-27T03:00:00.000Z');
    const first = openStore(databasePath, key, 1, () => now);
    const original = first.store({
      purpose: 'provider-credential',
      value: originalValue,
    });

    now = new Date('2026-07-27T03:01:00.000Z');
    const replaced = first.replace({
      reference: original,
      value: replacementValue,
    });
    expect(replaced).toEqual({
      ...original,
      revision: 2,
      updatedAt: now.toISOString(),
    });
    expect(first.read(original)).toBe(replacementValue);
    expect(JSON.stringify(replaced)).not.toContain(originalValue);
    expect(JSON.stringify(replaced)).not.toContain(replacementValue);
    expect(JSON.stringify(replaced)).not.toContain(key);
    first.close();

    const databaseBytes = readFileSync(databasePath).toString('latin1');
    expect(databaseBytes).not.toContain(originalValue);
    expect(databaseBytes).not.toContain(replacementValue);
    expect(databaseBytes).not.toContain(key);
    const restarted = openStore(databasePath, key);
    expect(restarted.metadata(original)).toEqual(replaced);
    expect(restarted.read(original)).toBe(replacementValue);
  });

  it('rejects ciphertext tampering through the GCM authentication tag', () => {
    const { databasePath } = temporaryDatabasePath();
    const key = environmentKey();
    const first = openStore(databasePath, key);
    const metadata = first.store({
      purpose: 'provider-credential',
      value: randomBytes(48).toString('base64url'),
    });
    first.close();

    const database = new DatabaseSync(databasePath);
    database
      .prepare(
        `UPDATE encrypted_secret
         SET ciphertext = zeroblob(length(ciphertext))
         WHERE secret_id = ?`,
      )
      .run(metadata.secretId);
    database.close();

    const reopened = openStore(databasePath, key);
    expect(() => reopened.read(metadata)).toThrow(SecretStoreAccessError);
    expect(() =>
      reopened.replace({
        reference: metadata,
        value: randomBytes(48).toString('base64url'),
      }),
    ).toThrow(SecretStoreAccessError);
  });

  it('reads an older key version while writing with the active external key version', () => {
    const { databasePath } = temporaryDatabasePath();
    const firstKey = environmentKey();
    const secondKey = environmentKey();
    const oldValue = randomBytes(48).toString('base64url');
    const first = openStore(databasePath, firstKey);
    const oldMetadata = first.store({
      purpose: 'versioned-provider-credential',
      value: oldValue,
    });
    first.close();

    const store = EncryptedLocalSecretStore.fromEnvironment({
      databasePath,
      activeKeyVersion: 2,
      readableKeyVersions: [1, 2],
      environment: {
        COLLAB_CONTROL_SECRET_KEY_V1: firstKey,
        COLLAB_CONTROL_SECRET_KEY_V2: secondKey,
      },
    });
    openStores.push(store);
    const newMetadata = store.store({
      purpose: 'versioned-provider-credential',
      value: randomBytes(48).toString('base64url'),
    });

    expect(store.read(oldMetadata)).toBe(oldValue);
    expect(oldMetadata.keyVersion).toBe(1);
    expect(oldMetadata.revision).toBe(1);
    expect(newMetadata.keyVersion).toBe(2);
    expect(newMetadata.revision).toBe(1);
    expect(JSON.stringify([oldMetadata, newMetadata])).not.toContain(firstKey);
    expect(JSON.stringify([oldMetadata, newMetadata])).not.toContain(secondKey);
  });
});
