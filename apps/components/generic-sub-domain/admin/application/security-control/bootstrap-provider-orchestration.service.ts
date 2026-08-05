import type {
  BootstrapOperation,
  BootstrapOperationStep,
  StorageProvider,
} from '../../domain/security-control/index.js';
import type { BootstrapCoordinationService } from './bootstrap-coordination.service.js';
import type {
  BootstrapProviderOperationInput,
  BootstrapProviderOperationResult,
  BootstrapProviderOperations,
  BootstrapProviderStorageTestInput,
} from './ports/bootstrap-provider-operations.js';
import type { SecurityControlService } from './security-control.service.js';

export interface RunBootstrapProviderOperationsRequest {
  readonly setupSessionToken: string;
  readonly idempotencyKey: string;
  readonly provider: StorageProvider;
  readonly principalId: string;
  readonly principalDisplayName: string;
  readonly teamId: string;
  readonly teamName: string;
  readonly teamHandle: string;
  readonly projectId: string;
  readonly projectName: string;
  readonly workAreaIds: readonly string[];
  readonly storageConfigurationRevision: number;
  readonly storageSecretId: string;
}

export type RunBootstrapProviderOperationsResult =
  | {
      readonly outcome: 'prepared';
      readonly operation: BootstrapOperation;
    }
  | {
      readonly outcome: 'failed';
      readonly operation: BootstrapOperation;
    }
  | { readonly outcome: 'setup-expired' | 'conflict' };

const steps: readonly BootstrapOperationStep[] = [
  'team-storage',
  'workspace-storage',
  'first-directory',
];

export class BootstrapProviderOrchestrationService {
  constructor(
    private readonly security: SecurityControlService,
    private readonly coordination: BootstrapCoordinationService,
    private readonly providers: BootstrapProviderOperations,
  ) {}

  async testStorage(
    setupSessionToken: string,
    input: BootstrapProviderStorageTestInput,
  ): Promise<
    BootstrapProviderOperationResult | { readonly ok: false; readonly setupExpired: true }
  > {
    if (!this.hasActiveSetupSession(setupSessionToken)) {
      return { ok: false, setupExpired: true };
    }
    try {
      return await this.providers.testStorage(input);
    } catch {
      return {
        ok: false,
        failureCode: 'internal',
        retryable: false,
        reconciliationRequired: false,
      };
    }
  }

  async run(
    request: RunBootstrapProviderOperationsRequest,
  ): Promise<RunBootstrapProviderOperationsResult> {
    if (!this.hasActiveSetupSession(request.setupSessionToken)) {
      return { outcome: 'setup-expired' };
    }

    const operation = this.prepare(request);
    if (!operation) return { outcome: 'conflict' };
    if (operation.state !== 'prepared')
      return operation.state === 'failed'
        ? { outcome: 'failed', operation }
        : { outcome: 'conflict' };

    const providerInput = providerInputFrom(request, operation.operationId);
    return this.executeRemaining(operation, providerInput);
  }

  async resume(
    setupSessionToken: string,
    operationId: string,
    expectedRevision: number,
  ): Promise<RunBootstrapProviderOperationsResult> {
    const setupSession = this.activeSetupSession(setupSessionToken);
    if (!setupSession) return { outcome: 'setup-expired' };

    let operation: BootstrapOperation | undefined;
    try {
      operation = this.coordination.read(operationId);
    } catch {
      return { outcome: 'conflict' };
    }
    if (
      !operation ||
      operation.setupSessionId !== setupSession.setupSessionId ||
      operation.state !== 'failed' ||
      operation.retryable !== true ||
      operation.revision !== expectedRevision
    ) {
      return { outcome: 'conflict' };
    }

    try {
      operation = this.coordination.resume(operation.operationId, operation.revision);
    } catch {
      return { outcome: 'conflict' };
    }
    if (!operation) return { outcome: 'conflict' };
    return this.executeRemaining(operation, providerInputFromOperation(operation));
  }

  private async executeRemaining(
    initialOperation: BootstrapOperation,
    providerInput: BootstrapProviderOperationInput,
  ): Promise<RunBootstrapProviderOperationsResult> {
    let operation = initialOperation;
    for (const step of steps) {
      if (stepResult(operation, step).state === 'succeeded') continue;

      const result = await this.executeProvider(step, providerInput);
      const updated = this.recordProviderResult(operation, step, result);
      if (!updated) return { outcome: 'conflict' };
      operation = updated;
      if (!result.ok) return { outcome: 'failed', operation };
    }

    return { outcome: 'prepared', operation };
  }

  private hasActiveSetupSession(token: string): boolean {
    return this.activeSetupSession(token) !== undefined;
  }

  private activeSetupSession(token: string) {
    try {
      return this.security.lookupSetupSession(token);
    } catch {
      return undefined;
    }
  }

  private prepare(request: RunBootstrapProviderOperationsRequest): BootstrapOperation | undefined {
    try {
      const prepared = this.coordination.prepare({
        setupSessionToken: request.setupSessionToken,
        idempotencyKey: request.idempotencyKey,
        intent: {
          principalId: request.principalId,
          principalDisplayName: request.principalDisplayName,
          teamId: request.teamId,
          teamName: request.teamName,
          teamHandle: request.teamHandle,
          projectId: request.projectId,
          projectName: request.projectName,
          storageProvider: request.provider,
          workAreaIds: request.workAreaIds,
          storageConfigurationRevision: request.storageConfigurationRevision,
          storageSecretId: request.storageSecretId,
        },
      });
      return prepared.outcome === 'conflict' ? undefined : prepared.operation;
    } catch {
      return undefined;
    }
  }

  private async executeProvider(
    step: BootstrapOperationStep,
    input: BootstrapProviderOperationInput,
  ): Promise<BootstrapProviderOperationResult> {
    try {
      return await this.providers.execute(step, input);
    } catch {
      return {
        ok: false,
        failureCode: 'internal',
        retryable: false,
        reconciliationRequired: true,
      };
    }
  }

  private recordProviderResult(
    operation: BootstrapOperation,
    step: BootstrapOperationStep,
    result: BootstrapProviderOperationResult,
  ): BootstrapOperation | undefined {
    try {
      return this.coordination.recordStep(
        result.ok
          ? {
              operationId: operation.operationId,
              expectedRevision: operation.revision,
              step,
              state: 'succeeded',
              receiptId: result.receiptId,
            }
          : {
              operationId: operation.operationId,
              expectedRevision: operation.revision,
              step,
              state: 'failed',
              ...(result.receiptId ? { receiptId: result.receiptId } : {}),
              failureCode: result.failureCode,
              retryable: result.retryable,
              reconciliationRequired: result.reconciliationRequired,
            },
      );
    } catch {
      return undefined;
    }
  }
}

function providerInputFrom(
  request: RunBootstrapProviderOperationsRequest,
  operationId: string,
): BootstrapProviderOperationInput {
  return {
    operationId,
    configurationRevision: request.storageConfigurationRevision,
    credentialHandleId: request.storageSecretId,
    provider: request.provider,
    principal: {
      principalId: request.principalId,
      displayName: request.principalDisplayName,
    },
    team: {
      teamId: request.teamId,
      name: request.teamName,
      handle: request.teamHandle,
    },
    project: {
      projectId: request.projectId,
      name: request.projectName,
    },
    workAreaIds: [...request.workAreaIds],
  };
}

function providerInputFromOperation(
  operation: BootstrapOperation,
): BootstrapProviderOperationInput {
  return {
    operationId: operation.operationId,
    configurationRevision: operation.storageConfigurationRevision,
    credentialHandleId: operation.storageSecretId,
    provider: operation.storageProvider,
    principal: {
      principalId: operation.principalId,
      displayName: operation.principalDisplayName,
    },
    team: {
      teamId: operation.teamId,
      name: operation.teamName,
      handle: operation.teamHandle,
    },
    project: {
      projectId: operation.projectId,
      name: operation.projectName,
    },
    workAreaIds: [...operation.workAreaIds],
  };
}

function stepResult(operation: BootstrapOperation, step: BootstrapOperationStep) {
  switch (step) {
    case 'team-storage':
      return operation.teamStorage;
    case 'workspace-storage':
      return operation.workspaceStorage;
    case 'first-directory':
      return operation.firstDirectory;
  }
}
