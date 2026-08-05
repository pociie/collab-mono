import type {
  BootstrapOperationFailureCode,
  BootstrapOperationStep,
  StorageProvider,
} from '../../../domain/security-control/index.js';

export interface BootstrapProviderOperationInput {
  readonly operationId: string;
  readonly configurationRevision: number;
  readonly credentialHandleId: string;
  readonly provider: StorageProvider;
  readonly principal: {
    readonly principalId: string;
    readonly displayName: string;
  };
  readonly team: {
    readonly teamId: string;
    readonly name: string;
    readonly handle: string;
  };
  readonly project: {
    readonly projectId: string;
    readonly name: string;
  };
  readonly workAreaIds: readonly string[];
}

export interface BootstrapProviderStorageTestInput {
  readonly provider: StorageProvider;
  readonly credential: string;
  readonly endpointOrigin?: string;
  readonly resourceKind?: 'notion-parent' | 'notion-database' | 'obsidian-vault';
  readonly resourceId?: string;
}

export type BootstrapProviderOperationResult =
  | {
      readonly ok: true;
      readonly receiptId: string;
    }
  | {
      readonly ok: false;
      readonly failureCode: BootstrapOperationFailureCode;
      readonly retryable: boolean;
      readonly reconciliationRequired: boolean;
      readonly receiptId?: string;
    };

/**
 * Server-side provider collaboration used by the bootstrap coordinator.
 *
 * Implementations may call Team or Board transports, but must never return
 * credentials, provider response bodies, request URLs, or raw exceptions.
 */
export interface BootstrapProviderOperations {
  testStorage(input: BootstrapProviderStorageTestInput): Promise<BootstrapProviderOperationResult>;
  execute(
    step: BootstrapOperationStep,
    input: BootstrapProviderOperationInput,
  ): Promise<BootstrapProviderOperationResult>;
}
