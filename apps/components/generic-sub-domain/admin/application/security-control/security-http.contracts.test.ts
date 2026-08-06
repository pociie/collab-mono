import { describe, expect, it } from 'vitest';
import type {
  SafeErrorDto,
  SetupFailureDto,
  StorageAdministrationDto,
} from './security-http.contracts.js';

describe('Admin public security DTO serialization', () => {
  it('keeps storage, setup failure, and safe error projections bounded', () => {
    const administration: StorageAdministrationDto = {
      state: 'degraded',
      provider: 'notion',
      configured: true,
      retryable: true,
      configurationRevision: 4,
      resource: {
        kind: 'notion-database',
        resourceId: 'resource-safe-id',
      },
      credentialStored: true,
    };
    const failure: SetupFailureDto = {
      step: 'workspace-storage',
      code: 'cleanup-required',
      retryable: false,
      reconciliationRequired: true,
      correlationId: 'correlation-safe-id',
    };
    const error: SafeErrorDto = {
      code: 'storage.unavailable',
      retryable: true,
      correlationId: 'correlation-safe-id',
    };

    const serialized = JSON.stringify({ administration, failure, error });
    for (const forbidden of [
      'secretReference',
      'secretId',
      'setupSessionId',
      'sessionId',
      'receiptId',
      'providerResponse',
      'rawException',
      'details',
      'message',
      'token',
    ]) {
      expect(serialized).not.toContain(forbidden);
    }
  });
});
