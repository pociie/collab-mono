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
  SessionHandoffContentPort,
  StoreSessionHandoffContentCommand,
  StoreSessionHandoffContentResult,
} from '../../../application/ports/outbound/session-handoff-content-port.js';
import type { ManagedHandoffContentEvidence } from '../../../domain/session-handoff/index.js';

const CONTENT_REF_PREFIX = 'session-handoff-content:sha256:';
const SHA256 = /^[a-f0-9]{64}$/;

function digest(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex');
}

function assertNotSymlink(path: string): void {
  if (existsSync(path) && lstatSync(path).isSymbolicLink()) {
    throw new Error('session_handoff_content_symlink_rejected');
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

/**
 * A separate content-addressed store for managed prompts, narratives, and
 * provider-exposed reasoning. Lifecycle records contain only its immutable refs.
 */
export class FilesystemSessionHandoffContentStore implements SessionHandoffContentPort {
  constructor(private readonly memoryRoot: string) {}

  async store(
    command: StoreSessionHandoffContentCommand,
  ): Promise<StoreSessionHandoffContentResult> {
    const contentDigest = digest(command.bytes);
    if (
      command.bytes.byteLength === 0 ||
      command.expectedDigest !== `sha256:${contentDigest}` ||
      !command.accessPolicyRef.trim() ||
      !command.retentionPolicyRef.trim() ||
      !Number.isFinite(Date.parse(command.capturedAt))
    ) {
      return { outcome: 'rejected', failureCode: 'invalid_managed_content' };
    }

    const managedRoot = join(this.memoryRoot, 'managed-session-handoff-content');
    const algorithmRoot = join(managedRoot, 'sha256');
    const target = join(algorithmRoot, contentDigest);
    let temporary: string | undefined;
    try {
      assertNotSymlink(this.memoryRoot);
      mkdirSync(this.memoryRoot, { recursive: true });
      assertNotSymlink(this.memoryRoot);
      mkdirSync(managedRoot, { recursive: true, mode: 0o700 });
      assertNotSymlink(managedRoot);
      mkdirSync(algorithmRoot, { recursive: true, mode: 0o700 });
      assertNotSymlink(algorithmRoot);

      if (existsSync(target)) {
        assertNotSymlink(target);
        const existing = readFileSync(target);
        if (digest(existing) !== contentDigest) {
          return { outcome: 'failed', failureCode: 'managed_content_digest_collision' };
        }
        return this.success('idempotent_replay', command, contentDigest);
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
        throw new Error('managed_content_digest_verification_failed');
      }
      renameSync(temporary, target);
      temporary = undefined;
      fsyncDirectory(algorithmRoot);
      return this.success('stored', command, contentDigest);
    } catch (error) {
      return {
        outcome: 'failed',
        failureCode: error instanceof Error ? error.message : 'managed_content_store_failed',
      };
    } finally {
      if (temporary && existsSync(temporary)) unlinkSync(temporary);
    }
  }

  async readVerified(evidence: ManagedHandoffContentEvidence): Promise<Uint8Array | null> {
    if (
      evidence.availability !== 'captured' ||
      !evidence.contentRef?.startsWith(CONTENT_REF_PREFIX) ||
      !evidence.contentDigest
    ) {
      return null;
    }
    const contentDigest = evidence.contentRef.slice(CONTENT_REF_PREFIX.length);
    if (!SHA256.test(contentDigest) || evidence.contentDigest !== `sha256:${contentDigest}`) {
      return null;
    }
    const managedRoot = join(this.memoryRoot, 'managed-session-handoff-content');
    const algorithmRoot = join(managedRoot, 'sha256');
    const target = join(algorithmRoot, contentDigest);
    try {
      assertNotSymlink(this.memoryRoot);
      assertNotSymlink(managedRoot);
      assertNotSymlink(algorithmRoot);
      assertNotSymlink(target);
      const bytes = readFileSync(target);
      return digest(bytes) === contentDigest ? bytes : null;
    } catch {
      return null;
    }
  }

  private success(
    outcome: 'stored' | 'idempotent_replay',
    command: StoreSessionHandoffContentCommand,
    contentDigest: string,
  ): StoreSessionHandoffContentResult {
    return {
      outcome,
      evidence: {
        kind: command.kind,
        availability: 'captured',
        classification: command.classification,
        contentRef: `${CONTENT_REF_PREFIX}${contentDigest}`,
        contentDigest: `sha256:${contentDigest}`,
        accessPolicyRef: command.accessPolicyRef,
        retentionPolicyRef: command.retentionPolicyRef,
      },
    };
  }
}
