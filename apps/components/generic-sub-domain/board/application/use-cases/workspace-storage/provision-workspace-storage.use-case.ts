import type {
  ProvisionWorkspaceStorage,
  ProvisionWorkspaceStorageInput,
} from '../../ports/inbound/provision-workspace-storage.js';
import type { WorkspaceStorageOperationsPort } from '../../ports/outbound/workspace-storage-operations.js';
import type { WorkspaceStorageProvisionResult } from '@collab/feature-workspace-model/inbound';

export class ProvisionWorkspaceStorageUseCase implements ProvisionWorkspaceStorage {
  constructor(private readonly storage: WorkspaceStorageOperationsPort) {}

  async conduct(input: ProvisionWorkspaceStorageInput): Promise<WorkspaceStorageProvisionResult> {
    const result = await this.storage.provisionStorage.conduct({
      operationId: input.operationId,
      configurationRevision: input.configurationRevision,
      provider: input.provider,
      teamId: input.teamId,
      projectId: input.projectId,
      workAreaIds: [...input.workAreaIds],
      ...(input.expectedResourceRevision === undefined
        ? {}
        : { expectedResourceRevision: input.expectedResourceRevision }),
      credentialHandleId: input.credentialHandleId,
    });

    if (result.ok) {
      return {
        ok: true,
        receipt: {
          version: result.receipt.version,
          receiptId: result.receipt.receiptId,
          operationId: result.receipt.operationId,
          configurationRevision: result.receipt.configurationRevision,
          provider: result.receipt.provider,
          resourceKind: result.receipt.resourceKind,
          resourceFingerprint: result.receipt.resourceFingerprint,
          schemaRevision: result.receipt.schemaRevision,
          projectionRevision: result.receipt.projectionRevision,
          disposition: result.receipt.disposition,
        },
        diagnostics: [...result.diagnostics],
      };
    }

    return {
      ok: false,
      phase: result.phase,
      failureCode: result.failureCode,
      retryable: result.retryable,
      reconciliationRequired: result.reconciliationRequired,
      ...(result.receiptId === undefined ? {} : { receiptId: result.receiptId }),
      diagnostics: [...result.diagnostics],
    };
  }
}
