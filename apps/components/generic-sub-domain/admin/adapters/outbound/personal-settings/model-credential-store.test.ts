import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  createModelCredentialStore,
  EncryptedFileModelCredentialStore,
  type StoredModelCredential,
} from './model-credential-store.js';

const roots: string[] = [];

afterEach(async () => {
  await Promise.all(roots.splice(0).map(root => rm(root, { recursive: true, force: true })));
});

describe('encrypted model credential store', () => {
  it('survives adapter restart without writing secret or owner identity as plaintext', async () => {
    const directory = await root();
    const key = Buffer.alloc(32, 7);
    const first = new EncryptedFileModelCredentialStore(directory, key);
    first.put(record());

    const files = (await import('node:fs/promises')).readdir(directory);
    const [filename] = await files;
    expect(filename).toMatch(/^[a-f0-9]{64}\.credential$/u);
    const serialized = await readFile(join(directory, filename!), 'utf8');
    expect(serialized).not.toContain('sentinel-provider-secret');
    expect(serialized).not.toContain('user-1');
    expect(serialized).not.toContain('model-connection:user-1:openai:apiKey');

    const restarted = new EncryptedFileModelCredentialStore(directory, key);
    expect(restarted.get('user-1', record().connectionRef)).toMatchObject({
      secret: 'sentinel-provider-secret',
      verified: true,
      capabilities: ['image.generate', 'image.edit'],
    });
    expect(restarted.get('user-2', record().connectionRef)).toBeUndefined();
    restarted.delete('user-1', record().connectionRef);
    expect(restarted.get('user-1', record().connectionRef)).toBeUndefined();
  });

  it('fails closed for tampering or a different deployment key', async () => {
    const directory = await root();
    const key = Buffer.alloc(32, 3);
    const store = new EncryptedFileModelCredentialStore(directory, key);
    store.put(record());
    const [filename] = await (await import('node:fs/promises')).readdir(directory);
    const path = join(directory, filename!);
    const envelope = JSON.parse(await readFile(path, 'utf8')) as { ciphertext: string };
    envelope.ciphertext = `${envelope.ciphertext.slice(0, -2)}AA`;
    await writeFile(path, JSON.stringify(envelope));

    expect(() => store.get('user-1', record().connectionRef)).toThrow();
    expect(() =>
      new EncryptedFileModelCredentialStore(directory, Buffer.alloc(32, 4)).get(
        'user-1',
        record().connectionRef,
      ),
    ).toThrow();
  });

  it('uses memory only outside production and requires explicit durable production config', async () => {
    expect(() => createModelCredentialStore({ NODE_ENV: 'production' })).toThrow(/durable/u);
    expect(() =>
      createModelCredentialStore({
        NODE_ENV: 'production',
        COLLAB_ADMIN_MODEL_CREDENTIAL_STORE: 'encrypted-file',
      }),
    ).toThrow(/incomplete/u);
    const directory = await root();
    expect(
      createModelCredentialStore({
        NODE_ENV: 'production',
        COLLAB_ADMIN_MODEL_CREDENTIAL_STORE: 'encrypted-file',
        COLLAB_ADMIN_MODEL_CREDENTIAL_STORE_DIR: directory,
        COLLAB_ADMIN_MODEL_CREDENTIAL_STORE_KEY: Buffer.alloc(32, 9).toString('base64'),
      }),
    ).toBeInstanceOf(EncryptedFileModelCredentialStore);
  });
});

function record(): StoredModelCredential {
  return {
    userId: 'user-1',
    connectionRef: 'model-connection:user-1:openai:apiKey',
    providerId: 'openai',
    secret: 'sentinel-provider-secret',
    revision: 'credential-revision-1',
    selectedModel: 'image-model',
    availableModels: ['image-model'],
    capabilities: ['image.generate', 'image.edit'],
    verified: true,
    checkedAt: '2026-08-05T00:00:00.000Z',
    modelCatalogRevision: 'catalog-1',
    updatedAt: '2026-08-05T00:00:00.000Z',
  };
}

async function root(): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), 'collab-model-credential-store-'));
  roots.push(directory);
  return directory;
}
