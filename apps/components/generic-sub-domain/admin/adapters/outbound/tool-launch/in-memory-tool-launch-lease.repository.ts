import { createHash, randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type {
  DesignEditorToolLaunchLease,
  ToolLaunchLeaseRepository,
} from '../../../application/ports/outbound/tool-launch-lease-repository.js';

type StoredLease = {
  lease: DesignEditorToolLaunchLease;
  idempotencyKey: string;
  fingerprint: string;
};

@Injectable()
export class InMemoryToolLaunchLeaseRepository implements ToolLaunchLeaseRepository {
  private readonly byToken = new Map<string, StoredLease>();
  private readonly tokenByIdempotencyKey = new Map<string, string>();

  async issue(input: {
    lease: DesignEditorToolLaunchLease;
    idempotencyKey: string;
  }): Promise<{ provisioningToken: string; expiresAt: string }> {
    this.pruneExpired();
    const fingerprint = leaseFingerprint(input.lease);
    const priorToken = this.tokenByIdempotencyKey.get(input.idempotencyKey);
    const prior = priorToken ? this.byToken.get(priorToken) : undefined;
    if (prior) {
      if (prior.fingerprint !== fingerprint) {
        throw new Error('Tool launch idempotency key was reused with different settings.');
      }
      return { provisioningToken: priorToken!, expiresAt: prior.lease.expiresAt };
    }

    const provisioningToken = randomBytes(32).toString('base64url');
    this.byToken.set(provisioningToken, {
      lease: input.lease,
      idempotencyKey: input.idempotencyKey,
      fingerprint,
    });
    this.tokenByIdempotencyKey.set(input.idempotencyKey, provisioningToken);
    return { provisioningToken, expiresAt: input.lease.expiresAt };
  }

  async consume(provisioningToken: string): Promise<DesignEditorToolLaunchLease | undefined> {
    const stored = this.byToken.get(provisioningToken);
    if (!stored) return undefined;
    this.delete(provisioningToken, stored);
    if (Date.parse(stored.lease.expiresAt) <= Date.now()) return undefined;
    return stored.lease;
  }

  async revoke(provisioningToken: string): Promise<void> {
    const stored = this.byToken.get(provisioningToken);
    if (stored) this.delete(provisioningToken, stored);
  }

  async revokeCredential(credentialRevision: string): Promise<number> {
    const matching = [...this.byToken.entries()].filter(
      ([, stored]) => stored.lease.credential?.revision === credentialRevision,
    );
    for (const [token, stored] of matching) this.delete(token, stored);
    return matching.length;
  }

  private pruneExpired() {
    const now = Date.now();
    for (const [token, stored] of this.byToken) {
      if (Date.parse(stored.lease.expiresAt) <= now) this.delete(token, stored);
    }
  }

  private delete(token: string, stored: StoredLease) {
    this.byToken.delete(token);
    if (this.tokenByIdempotencyKey.get(stored.idempotencyKey) === token) {
      this.tokenByIdempotencyKey.delete(stored.idempotencyKey);
    }
  }
}

function leaseFingerprint(lease: DesignEditorToolLaunchLease): string {
  const {
    expiresAt: _expiresAt,
    sessionExpiresAt: _sessionExpiresAt,
    ...pinnedConfig
  } = lease;
  return createHash('sha256').update(JSON.stringify(pinnedConfig)).digest('hex');
}
