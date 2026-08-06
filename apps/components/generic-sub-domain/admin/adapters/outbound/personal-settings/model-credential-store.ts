import { createCipheriv, createDecipheriv, createHash, randomBytes, randomUUID } from 'node:crypto';
import {
  chmodSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { isAbsolute, join } from 'node:path';
import type { ModelConnectionCapability } from '../../../domain/model-connection/model-connection.js';

export const MODEL_CREDENTIAL_STORE = Symbol('MODEL_CREDENTIAL_STORE');

export type StoredModelCredential = {
  userId: string;
  connectionRef: string;
  providerId: 'openai';
  secret: string;
  revision: string;
  selectedModel: string;
  availableModels: string[];
  capabilities: ModelConnectionCapability[];
  verified: boolean;
  checkedAt?: string;
  modelCatalogRevision?: string;
  updatedAt: string;
};

export interface ModelCredentialStore {
  put(record: StoredModelCredential): void;
  get(userId: string, connectionRef: string): StoredModelCredential | undefined;
  list(userId: string): StoredModelCredential[];
  delete(userId: string, connectionRef: string): void;
}

export class InMemoryModelCredentialStore implements ModelCredentialStore {
  private readonly records = new Map<string, StoredModelCredential>();

  put(record: StoredModelCredential): void {
    this.records.set(recordKey(record.userId, record.connectionRef), cloneRecord(record));
  }

  get(userId: string, connectionRef: string): StoredModelCredential | undefined {
    const record = this.records.get(recordKey(userId, connectionRef));
    return record ? cloneRecord(record) : undefined;
  }

  list(userId: string): StoredModelCredential[] {
    return [...this.records.values()].filter(record => record.userId === userId).map(cloneRecord);
  }

  delete(userId: string, connectionRef: string): void {
    this.records.delete(recordKey(userId, connectionRef));
  }
}

type EncryptedCredentialEnvelope = {
  schemaVersion: 'collab/model-credential-envelope/v1';
  algorithm: 'aes-256-gcm';
  iv: string;
  ciphertext: string;
  authTag: string;
};

/**
 * Durable production profile backed by an operator-owned directory and a
 * deployment secret. The key and decrypted records never leave the Admin
 * process and are never projected into public settings or tool artifacts.
 */
export class EncryptedFileModelCredentialStore implements ModelCredentialStore {
  constructor(
    private readonly directory: string,
    private readonly key: Buffer,
  ) {
    if (!isAbsolute(directory)) {
      throw new Error('Encrypted model credential store directory must be absolute.');
    }
    if (key.byteLength !== 32) {
      throw new Error('Encrypted model credential store requires a 32-byte key.');
    }
    mkdirSync(directory, { recursive: true, mode: 0o700 });
    chmodSync(directory, 0o700);
  }

  put(record: StoredModelCredential): void {
    assertStoredRecord(record);
    const path = this.path(record.userId, record.connectionRef);
    const temporary = `${path}.${process.pid}.${randomUUID()}.tmp`;
    const envelope = this.encrypt(record, path);
    try {
      writeFileSync(temporary, `${JSON.stringify(envelope)}\n`, {
        encoding: 'utf8',
        flag: 'wx',
        mode: 0o600,
      });
      renameSync(temporary, path);
      chmodSync(path, 0o600);
    } catch (error) {
      try {
        unlinkSync(temporary);
      } catch {
        // The atomic rename may already have completed.
      }
      throw error;
    }
  }

  get(userId: string, connectionRef: string): StoredModelCredential | undefined {
    const path = this.path(userId, connectionRef);
    let raw: string;
    try {
      raw = readFileSync(path, 'utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
      throw error;
    }
    const record = this.decrypt(raw, path);
    if (record.userId !== userId || record.connectionRef !== connectionRef) {
      throw new Error('Encrypted model credential identity mismatch.');
    }
    return record;
  }

  list(userId: string): StoredModelCredential[] {
    return readdirSync(this.directory)
      .filter(name => name.endsWith('.credential'))
      .map(name => {
        const path = join(this.directory, name);
        return this.decrypt(readFileSync(path, 'utf8'), path);
      })
      .filter(record => record.userId === userId);
  }

  delete(userId: string, connectionRef: string): void {
    try {
      unlinkSync(this.path(userId, connectionRef));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  }

  private path(userId: string, connectionRef: string): string {
    const digest = createHash('sha256').update(recordKey(userId, connectionRef)).digest('hex');
    return join(this.directory, `${digest}.credential`);
  }

  private encrypt(record: StoredModelCredential, path: string): EncryptedCredentialEnvelope {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.key, iv);
    cipher.setAAD(Buffer.from(aad(path)));
    const ciphertext = Buffer.concat([
      cipher.update(JSON.stringify(record), 'utf8'),
      cipher.final(),
    ]);
    return {
      schemaVersion: 'collab/model-credential-envelope/v1',
      algorithm: 'aes-256-gcm',
      iv: iv.toString('base64'),
      ciphertext: ciphertext.toString('base64'),
      authTag: cipher.getAuthTag().toString('base64'),
    };
  }

  private decrypt(raw: string, path: string): StoredModelCredential {
    const envelope = JSON.parse(raw) as EncryptedCredentialEnvelope;
    if (
      envelope.schemaVersion !== 'collab/model-credential-envelope/v1' ||
      envelope.algorithm !== 'aes-256-gcm'
    ) {
      throw new Error('Unsupported encrypted model credential envelope.');
    }
    const decipher = createDecipheriv('aes-256-gcm', this.key, Buffer.from(envelope.iv, 'base64'));
    decipher.setAAD(Buffer.from(aad(path)));
    decipher.setAuthTag(Buffer.from(envelope.authTag, 'base64'));
    const plaintext = Buffer.concat([
      decipher.update(Buffer.from(envelope.ciphertext, 'base64')),
      decipher.final(),
    ]).toString('utf8');
    const record = JSON.parse(plaintext) as StoredModelCredential;
    assertStoredRecord(record);
    return record;
  }
}

export function createModelCredentialStore(
  env: NodeJS.ProcessEnv = process.env,
): ModelCredentialStore {
  const profile = env.COLLAB_ADMIN_MODEL_CREDENTIAL_STORE?.trim();
  if (!profile || profile === 'memory') {
    if (env.NODE_ENV === 'production') {
      throw new Error('Production requires a durable Admin model credential store profile.');
    }
    return new InMemoryModelCredentialStore();
  }
  if (profile !== 'encrypted-file') {
    throw new Error(`Unsupported Admin model credential store profile: ${profile}`);
  }
  const directory = env.COLLAB_ADMIN_MODEL_CREDENTIAL_STORE_DIR?.trim();
  const encodedKey = env.COLLAB_ADMIN_MODEL_CREDENTIAL_STORE_KEY?.trim();
  if (!directory || !encodedKey) {
    throw new Error('Encrypted Admin model credential store configuration is incomplete.');
  }
  const key = Buffer.from(encodedKey, 'base64');
  if (key.toString('base64').replace(/=+$/u, '') !== encodedKey.replace(/=+$/u, '')) {
    throw new Error('Encrypted Admin model credential store key must be canonical base64.');
  }
  return new EncryptedFileModelCredentialStore(directory, key);
}

function recordKey(userId: string, connectionRef: string): string {
  return `${userId}\u0000${connectionRef}`;
}

function aad(path: string): string {
  return `collab:model-credential:v1:${path}`;
}

function cloneRecord(record: StoredModelCredential): StoredModelCredential {
  return {
    ...record,
    availableModels: [...record.availableModels],
    capabilities: [...record.capabilities],
  };
}

function assertStoredRecord(record: StoredModelCredential): void {
  if (
    !record.userId?.trim() ||
    !record.connectionRef?.trim() ||
    record.providerId !== 'openai' ||
    !record.secret?.trim() ||
    !record.revision?.trim() ||
    !record.selectedModel?.trim() ||
    !Array.isArray(record.availableModels) ||
    !Array.isArray(record.capabilities) ||
    !Number.isFinite(Date.parse(record.updatedAt))
  ) {
    throw new Error('Invalid stored model credential record.');
  }
}
