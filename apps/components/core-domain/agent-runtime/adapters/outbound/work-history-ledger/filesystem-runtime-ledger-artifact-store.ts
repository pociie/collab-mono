import { createHash, randomUUID } from 'node:crypto';
import {
  closeSync,
  existsSync,
  fsyncSync,
  lstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  renameSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import type {
  RuntimeLedgerArtifactPort,
  RuntimeLedgerArtifactReceipt,
  StoreRuntimeLedgerArtifactCommand,
} from '../../../application/ports/outbound/runtime-ledger-artifact-port.js';

const SHA256 = /^[a-f0-9]{64}$/;

function digest(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex');
}

function assertNoSymlink(path: string): void {
  if (existsSync(path) && lstatSync(path).isSymbolicLink()) {
    throw new Error('symlink_path_rejected');
  }
}

function fsyncDirectory(path: string): void {
  const descriptor = openSync(path, 'r');
  try {
    fsyncSync(descriptor);
  } finally {
    closeSync(descriptor);
  }
}

export class FilesystemRuntimeLedgerArtifactStore implements RuntimeLedgerArtifactPort {
  constructor(private readonly memoryRoot: string) {}

  async store(command: StoreRuntimeLedgerArtifactCommand): Promise<RuntimeLedgerArtifactReceipt> {
    if (
      command.safety.valueSafe !== true ||
      command.safety.containsSecret !== false ||
      command.safety.containsPrivateReasoning !== false ||
      command.safety.containsRawToolOutput !== false
    ) {
      return { outcome: 'rejected', failureCode: 'unsafe_payload_attestation' };
    }
    if (!Number.isFinite(Date.parse(command.createdAt)) || command.bytes.byteLength === 0) {
      return { outcome: 'rejected', failureCode: 'invalid_artifact_metadata' };
    }

    const contentDigest = digest(command.bytes);
    const objectsRoot = join(this.memoryRoot, 'objects');
    const algorithmRoot = join(objectsRoot, 'sha256');
    const target = join(algorithmRoot, contentDigest);
    let temporary: string | undefined;
    try {
      assertNoSymlink(this.memoryRoot);
      mkdirSync(this.memoryRoot, { recursive: true });
      assertNoSymlink(this.memoryRoot);
      mkdirSync(objectsRoot, { recursive: true });
      assertNoSymlink(objectsRoot);
      mkdirSync(algorithmRoot, { recursive: true });
      assertNoSymlink(algorithmRoot);

      if (existsSync(target)) {
        assertNoSymlink(target);
        const existing = readFileSync(target);
        if (digest(existing) !== contentDigest) {
          return { outcome: 'failed', failureCode: 'artifact_digest_collision' };
        }
        return {
          outcome: 'idempotent_replay',
          artifactRef: `sha256:${contentDigest}`,
          contentDigest,
          byteLength: existing.byteLength,
        };
      }

      temporary = join(algorithmRoot, `.${contentDigest}.${randomUUID()}.tmp`);
      writeFileSync(temporary, command.bytes, { flag: 'wx', mode: 0o600 });
      const descriptor = openSync(temporary, 'r');
      try {
        fsyncSync(descriptor);
      } finally {
        closeSync(descriptor);
      }
      if (digest(readFileSync(temporary)) !== contentDigest) {
        throw new Error('artifact_digest_verification_failed');
      }
      renameSync(temporary, target);
      temporary = undefined;
      fsyncDirectory(algorithmRoot);
      return {
        outcome: 'stored',
        artifactRef: `sha256:${contentDigest}`,
        contentDigest,
        byteLength: command.bytes.byteLength,
      };
    } catch (error) {
      return {
        outcome: 'failed',
        failureCode: error instanceof Error ? error.message : 'artifact_store_failed',
      };
    } finally {
      if (temporary && existsSync(temporary)) unlinkSync(temporary);
    }
  }

  async readVerified(artifactRef: string): Promise<Uint8Array | null> {
    const contentDigest = artifactRef.startsWith('sha256:') ? artifactRef.slice(7) : '';
    if (!SHA256.test(contentDigest)) return null;
    const objectsRoot = join(this.memoryRoot, 'objects');
    const algorithmRoot = join(objectsRoot, 'sha256');
    const target = join(algorithmRoot, contentDigest);
    try {
      assertNoSymlink(this.memoryRoot);
      assertNoSymlink(objectsRoot);
      assertNoSymlink(algorithmRoot);
      assertNoSymlink(target);
      const bytes = readFileSync(target);
      return digest(bytes) === contentDigest ? bytes : null;
    } catch {
      return null;
    }
  }
}
