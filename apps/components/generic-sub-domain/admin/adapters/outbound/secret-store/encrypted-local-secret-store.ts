import { createCipheriv, createDecipheriv, randomBytes, randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { SecretMetadata, SecretReference } from '../../../domain/security-control/index.js';
import type {
  ReplaceSecretInput,
  SecretStore,
  StoreSecretInput,
} from '../../../application/security-control/ports/secret-store.js';
import { openControlDatabase } from '../control-store/sqlite-control-database.js';

const ALGORITHM = 'aes-256-gcm';
const NONCE_BYTES = 12;

interface SecretRow {
  secret_id: string;
  purpose: string;
  key_version: number | bigint;
  algorithm: string;
  nonce: Uint8Array;
  ciphertext: Uint8Array;
  auth_tag: Uint8Array;
  revision: number | bigint;
  created_at: string;
  updated_at: string;
}

export interface ExternalSecretKeyInput {
  readonly version: number;
  readonly base64Key: string;
}

export interface EncryptedLocalSecretStoreOptions {
  readonly databasePath: string;
  readonly activeKeyVersion: number;
  readonly keys: readonly ExternalSecretKeyInput[];
  readonly now?: () => Date;
}

export interface EncryptedLocalSecretStoreEnvironmentOptions {
  readonly databasePath: string;
  readonly activeKeyVersion?: number;
  readonly readableKeyVersions?: readonly number[];
  readonly environment?: Readonly<Record<string, string | undefined>>;
  readonly now?: () => Date;
}

export class SecretStoreConfigurationError extends Error {
  constructor() {
    super('Admin secret-store key configuration is unavailable');
    this.name = 'SecretStoreConfigurationError';
  }
}

export class SecretStoreAccessError extends Error {
  constructor() {
    super('Admin secret material is unavailable');
    this.name = 'SecretStoreAccessError';
  }
}

export class EncryptedLocalSecretStore implements SecretStore {
  private readonly database: DatabaseSync;
  private readonly keys: Map<number, Buffer>;
  private readonly activeKeyVersion: number;
  private readonly now: () => Date;
  private closed = false;

  constructor(options: EncryptedLocalSecretStoreOptions) {
    this.activeKeyVersion = validVersion(options.activeKeyVersion);
    this.keys = decodeKeys(options.keys);
    if (!this.keys.has(this.activeKeyVersion)) {
      zeroKeys(this.keys);
      throw new SecretStoreConfigurationError();
    }
    this.now = options.now ?? (() => new Date());
    try {
      this.database = openControlDatabase(options.databasePath);
    } catch {
      zeroKeys(this.keys);
      throw new SecretStoreAccessError();
    }
  }

  static fromEnvironment(
    options: EncryptedLocalSecretStoreEnvironmentOptions,
  ): EncryptedLocalSecretStore {
    const activeKeyVersion = options.activeKeyVersion ?? 1;
    const versions = new Set(options.readableKeyVersions ?? [activeKeyVersion]);
    versions.add(activeKeyVersion);
    const environment = options.environment ?? process.env;
    const keys = [...versions].map(version => {
      const base64Key = environment[`COLLAB_CONTROL_SECRET_KEY_V${version}`];
      if (!base64Key) throw new SecretStoreConfigurationError();
      return { version, base64Key };
    });
    return new EncryptedLocalSecretStore({
      databasePath: options.databasePath,
      activeKeyVersion,
      keys,
      ...(options.now ? { now: options.now } : {}),
    });
  }

  store(input: StoreSecretInput): SecretMetadata {
    this.assertOpen();
    const purpose = requireNonEmpty(input.purpose);
    const value = requireNonEmpty(input.value);
    const secretId = `secret_${randomUUID()}`;
    const at = this.now().toISOString();
    const nonce = randomBytes(NONCE_BYTES);
    const key = this.keys.get(this.activeKeyVersion);
    if (!key) throw new SecretStoreConfigurationError();
    const cleartext = Buffer.from(value, 'utf8');

    try {
      const cipher = createCipheriv(ALGORITHM, key, nonce);
      cipher.setAAD(aad(secretId, purpose, this.activeKeyVersion));
      const ciphertext = Buffer.concat([cipher.update(cleartext), cipher.final()]);
      const authTag = cipher.getAuthTag();
      this.database
        .prepare(
          `INSERT INTO encrypted_secret
             (secret_id, purpose, key_version, algorithm, nonce, ciphertext, auth_tag,
              revision, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
        )
        .run(
          secretId,
          purpose,
          this.activeKeyVersion,
          ALGORITHM,
          nonce,
          ciphertext,
          authTag,
          at,
          at,
        );
      return {
        secretId,
        purpose,
        keyVersion: this.activeKeyVersion,
        revision: 1,
        createdAt: at,
        updatedAt: at,
      };
    } catch {
      throw new SecretStoreAccessError();
    } finally {
      cleartext.fill(0);
    }
  }

  read(reference: SecretReference): string {
    this.assertOpen();
    const row = this.secretRow(reference.secretId);
    if (!row) throw new SecretStoreAccessError();
    if (row.algorithm !== ALGORITHM) throw new SecretStoreAccessError();
    const keyVersion = Number(row.key_version);
    const key = this.keys.get(keyVersion);
    if (!key) throw new SecretStoreConfigurationError();

    let cleartext: Buffer | undefined;
    try {
      const decipher = createDecipheriv(ALGORITHM, key, Buffer.from(row.nonce));
      decipher.setAAD(aad(row.secret_id, row.purpose, keyVersion));
      decipher.setAuthTag(Buffer.from(row.auth_tag));
      cleartext = Buffer.concat([decipher.update(Buffer.from(row.ciphertext)), decipher.final()]);
      return cleartext.toString('utf8');
    } catch {
      throw new SecretStoreAccessError();
    } finally {
      cleartext?.fill(0);
    }
  }

  replace(input: ReplaceSecretInput): SecretMetadata {
    this.assertOpen();
    const value = requireNonEmpty(input.value);
    const at = this.now().toISOString();
    const cleartext = Buffer.from(value, 'utf8');
    let inTransaction = false;

    try {
      this.database.exec('BEGIN IMMEDIATE');
      inTransaction = true;
      const current = this.secretRow(input.reference.secretId);
      if (!current) throw new SecretStoreAccessError();
      this.verifyAuthenticity(current);

      const key = this.keys.get(this.activeKeyVersion);
      if (!key) throw new SecretStoreConfigurationError();
      const nonce = randomBytes(NONCE_BYTES);
      const cipher = createCipheriv(ALGORITHM, key, nonce);
      cipher.setAAD(aad(current.secret_id, current.purpose, this.activeKeyVersion));
      const ciphertext = Buffer.concat([cipher.update(cleartext), cipher.final()]);
      const authTag = cipher.getAuthTag();
      const result = this.database
        .prepare(
          `UPDATE encrypted_secret
           SET key_version = ?,
               algorithm = ?,
               nonce = ?,
               ciphertext = ?,
               auth_tag = ?,
               revision = revision + 1,
               updated_at = ?
           WHERE secret_id = ? AND revision = ?`,
        )
        .run(
          this.activeKeyVersion,
          ALGORITHM,
          nonce,
          ciphertext,
          authTag,
          at,
          current.secret_id,
          current.revision,
        );
      if (Number(result.changes) !== 1) throw new SecretStoreAccessError();
      const replaced = this.secretRow(current.secret_id);
      if (!replaced) throw new SecretStoreAccessError();
      this.database.exec('COMMIT');
      inTransaction = false;
      return toMetadata(replaced);
    } catch (error) {
      if (inTransaction) this.database.exec('ROLLBACK');
      if (error instanceof SecretStoreConfigurationError) throw error;
      throw new SecretStoreAccessError();
    } finally {
      cleartext.fill(0);
    }
  }

  metadata(reference: SecretReference): SecretMetadata | undefined {
    this.assertOpen();
    const row = this.secretRow(reference.secretId);
    return row ? toMetadata(row) : undefined;
  }

  remove(reference: SecretReference): boolean {
    this.assertOpen();
    const result = this.database
      .prepare('DELETE FROM encrypted_secret WHERE secret_id = ?')
      .run(reference.secretId);
    return Number(result.changes) === 1;
  }

  close(): void {
    if (this.closed) return;
    this.database.close();
    zeroKeys(this.keys);
    this.closed = true;
  }

  private secretRow(secretId: string): SecretRow | undefined {
    return this.database
      .prepare(
        `SELECT secret_id, purpose, key_version, algorithm, nonce, ciphertext,
                auth_tag, revision, created_at, updated_at
         FROM encrypted_secret WHERE secret_id = ?`,
      )
      .get(secretId) as unknown as SecretRow | undefined;
  }

  private assertOpen(): void {
    if (this.closed) throw new SecretStoreAccessError();
  }

  private verifyAuthenticity(row: SecretRow): void {
    if (row.algorithm !== ALGORITHM) throw new SecretStoreAccessError();
    const keyVersion = Number(row.key_version);
    const key = this.keys.get(keyVersion);
    if (!key) throw new SecretStoreConfigurationError();
    let cleartext: Buffer | undefined;
    try {
      const decipher = createDecipheriv(ALGORITHM, key, Buffer.from(row.nonce));
      decipher.setAAD(aad(row.secret_id, row.purpose, keyVersion));
      decipher.setAuthTag(Buffer.from(row.auth_tag));
      cleartext = Buffer.concat([decipher.update(Buffer.from(row.ciphertext)), decipher.final()]);
    } catch {
      throw new SecretStoreAccessError();
    } finally {
      cleartext?.fill(0);
    }
  }
}

function decodeKey(encoded: string): Buffer {
  if (!/^[A-Za-z0-9+/]{43}=$/.test(encoded)) {
    throw new SecretStoreConfigurationError();
  }
  const key = Buffer.from(encoded, 'base64');
  if (key.length !== 32 || key.toString('base64') !== encoded) {
    key.fill(0);
    throw new SecretStoreConfigurationError();
  }
  return key;
}

function validVersion(version: number): number {
  if (!Number.isSafeInteger(version) || version <= 0) {
    throw new SecretStoreConfigurationError();
  }
  return version;
}

function decodeKeys(inputs: readonly ExternalSecretKeyInput[]): Map<number, Buffer> {
  const keys = new Map<number, Buffer>();
  try {
    for (const input of inputs) {
      const version = validVersion(input.version);
      if (keys.has(version)) throw new SecretStoreConfigurationError();
      keys.set(version, decodeKey(input.base64Key));
    }
    return keys;
  } catch (error) {
    zeroKeys(keys);
    throw error;
  }
}

function requireNonEmpty(value: string): string {
  if (!value) throw new SecretStoreAccessError();
  return value;
}

function aad(secretId: string, purpose: string, keyVersion: number): Buffer {
  return Buffer.from(`${secretId}\0${purpose}\0${keyVersion}\0${ALGORITHM}`, 'utf8');
}

function toMetadata(row: SecretRow): SecretMetadata {
  return {
    secretId: row.secret_id,
    purpose: row.purpose,
    keyVersion: Number(row.key_version),
    revision: Number(row.revision),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function zeroKeys(keys: Map<number, Buffer>): void {
  for (const key of keys.values()) key.fill(0);
  keys.clear();
}
