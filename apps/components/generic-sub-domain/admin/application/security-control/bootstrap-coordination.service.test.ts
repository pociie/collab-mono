import { describe, expect, it } from 'vitest';
import type { BootstrapOperation } from '../../domain/security-control/index.js';
import {
  BootstrapCoordinationService,
  type BootstrapOperationIntent,
} from './bootstrap-coordination.service.js';
import type {
  ControlStore,
  ControlTransaction,
  PrepareBootstrapOperationInput,
} from './ports/control-store.js';
import type { IssuedSecurityToken, SecurityTokenService } from './ports/security-token-service.js';

const NOW = new Date('2026-07-27T03:00:00.000Z');
const INTENT: BootstrapOperationIntent = {
  principalId: 'principal-first',
  principalDisplayName: 'First Administrator',
  teamId: 'team-first',
  teamName: 'First Team',
  teamHandle: 'first-team',
  projectId: 'project-first',
  projectName: 'First Project',
  storageProvider: 'notion',
  workAreaIds: ['planning'],
  storageConfigurationRevision: 1,
  storageSecretId: 'secret-storage-first',
};

class DeterministicTokens implements SecurityTokenService {
  private sequence = 0;

  issueOpaqueToken(): IssuedSecurityToken {
    const token = `opaque_${++this.sequence}`;
    return { token, digest: this.digest(token) };
  }

  digest(value: string): string {
    let hash = 2_166_136_261;
    for (const character of value) {
      hash ^= character.charCodeAt(0);
      hash = Math.imul(hash, 16_777_619);
    }
    return `digest_${(hash >>> 0).toString(36).padStart(36, '0')}`;
  }

  issueIdentifier(prefix: string): string {
    return `${prefix}_${++this.sequence}`;
  }
}

function recordingStore() {
  const preparedInputs: PrepareBootstrapOperationInput[] = [];
  let transactionCount = 0;
  const transaction = {
    prepareBootstrapOperation(input: PrepareBootstrapOperationInput) {
      preparedInputs.push(input);
      const operation: BootstrapOperation = {
        ...input.operation,
        setupSessionId: 'setup-session-1',
        state: 'prepared',
        revision: 1,
        teamStorage: { state: 'pending' },
        workspaceStorage: { state: 'pending' },
        firstDirectory: { state: 'pending' },
        reconciliationRequired: false,
        createdAt: input.preparedAt,
        updatedAt: input.preparedAt,
      };
      return { outcome: 'created' as const, operation };
    },
  } as unknown as ControlTransaction;
  const store: ControlStore = {
    transaction<T>(operation: (control: ControlTransaction) => T): T {
      transactionCount += 1;
      return operation(transaction);
    },
    close() {},
  };
  return {
    store,
    preparedInputs,
    transactionCount: () => transactionCount,
  };
}

describe('BootstrapCoordinationService', () => {
  it('normalizes intent and sends only digests plus the bounded canonical record to the store', () => {
    const recorded = recordingStore();
    const service = new BootstrapCoordinationService(
      recorded.store,
      new DeterministicTokens(),
      () => NOW,
    );
    const intentWithUntrustedExtra = {
      ...INTENT,
      principalDisplayName: '  First Administrator  ',
      metadata: { providerResponse: 'must-not-cross-the-port' },
    } as BootstrapOperationIntent & {
      readonly metadata: { readonly providerResponse: string };
    };

    service.prepare({
      setupSessionToken: 'setup-token-plaintext',
      idempotencyKey: '0123456789abcdef012345',
      intent: intentWithUntrustedExtra,
    });
    service.prepare({
      setupSessionToken: 'setup-token-plaintext',
      idempotencyKey: '0123456789abcdef012345',
      intent: { ...INTENT },
    });

    expect(recorded.preparedInputs).toHaveLength(2);
    expect(recorded.preparedInputs[0]!.operation.requestFingerprint).toBe(
      recorded.preparedInputs[1]!.operation.requestFingerprint,
    );
    expect(recorded.preparedInputs[0]!.operation.idempotencyKeyDigest).toBe(
      recorded.preparedInputs[1]!.operation.idempotencyKeyDigest,
    );
    expect(recorded.preparedInputs[0]!.operation.principalDisplayName).toBe('First Administrator');
    const serialized = JSON.stringify(recorded.preparedInputs);
    expect(serialized).not.toContain('setup-token-plaintext');
    expect(serialized).not.toContain('0123456789abcdef012345');
    expect(serialized).not.toContain('must-not-cross-the-port');
    expect(serialized).not.toContain('metadata');
  });

  it('rejects low-capacity keys and non-opaque receipts before opening a transaction', () => {
    const recorded = recordingStore();
    const service = new BootstrapCoordinationService(
      recorded.store,
      new DeterministicTokens(),
      () => NOW,
    );

    expect(() =>
      service.prepare({
        setupSessionToken: 'setup-token-plaintext',
        idempotencyKey: 'too-short',
        intent: INTENT,
      }),
    ).toThrow('Bootstrap idempotency key is invalid');
    expect(recorded.transactionCount()).toBe(0);

    expect(() =>
      service.recordStep({
        operationId: 'bootstrap-operation-1',
        expectedRevision: 1,
        step: 'team-storage',
        state: 'failed',
        receiptId: '{"provider":"response-body"}',
        failureCode: 'internal',
        retryable: false,
        reconciliationRequired: true,
      }),
    ).toThrow('Bootstrap coordination receipt is invalid');
    expect(recorded.transactionCount()).toBe(0);
  });
});
