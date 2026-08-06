import { createHash } from 'node:crypto';
import {
  createWorkspaceNotionStorageProvisioner,
  createWorkspaceStorageComposition,
  type WorkspaceNotionStorageProvisionerDependencies,
  type WorkspaceStorageProvisioner,
  type WorkspaceStorageProvisioningOutcome,
} from '@collab/feature-workspace-model/composition';
import type {
  ProvisionWorkspaceStorageInput,
  WorkspaceStorageProvisionResult,
} from '@collab/feature-workspace-model/inbound';
import type {
  InternalWorkspaceProvisioningRequest,
  ProvisionInternalWorkspaceStorage,
} from '../../application/ports/inbound/internal-workspace-provisioning.js';

const MAXIMUM_CREDENTIAL_LENGTH = 8_192;
const MAXIMUM_IDENTIFIER_LENGTH = 128;
const MAXIMUM_REVISION_LENGTH = 256;
const MAXIMUM_WORK_AREA_COUNT = 100;
const IDENTIFIER_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]*$/;
const CONFIGURED_RESOURCE_PATTERN = /^[A-Za-z0-9-]{1,128}$/;
const REQUEST_FIELDS = new Set([
  'operationId',
  'configurationRevision',
  'provider',
  'teamId',
  'projectId',
  'workAreaIds',
  'expectedResourceRevision',
  'credentialHandleId',
  'configuredResourceId',
  'storageCredential',
]);

export interface InternalWorkspaceProvisioningServiceDependencies {
  readonly createNotionProvisioner?: (
    dependencies: WorkspaceNotionStorageProvisionerDependencies,
  ) => WorkspaceStorageProvisioner;
}

export class InternalWorkspaceProvisioningService implements ProvisionInternalWorkspaceStorage {
  private readonly createNotionProvisioner: (
    dependencies: WorkspaceNotionStorageProvisionerDependencies,
  ) => WorkspaceStorageProvisioner;

  constructor(dependencies: InternalWorkspaceProvisioningServiceDependencies = {}) {
    this.createNotionProvisioner =
      dependencies.createNotionProvisioner ?? createWorkspaceNotionStorageProvisioner;
  }

  async provision(request: unknown): Promise<WorkspaceStorageProvisionResult> {
    const parsed = parseRequest(request);
    if (!parsed) return invalidInput();

    let requestCredential: string | undefined = parsed.storageCredential;
    try {
      const provisioner =
        parsed.provider === 'notion'
          ? this.createNotionProvisioner({
              resolveCredential: async credentialHandleId =>
                credentialHandleId === parsed.credentialHandleId ? requestCredential : undefined,
              readConfiguredResourceId: () => parsed.configuredResourceId,
            })
          : obsidianCreateIfAbsentStoppedProvisioner;

      const useCase = createProvisioningUseCase(provisioner);
      return await useCase.conduct(toProviderNeutralInput(parsed));
    } catch {
      return internalFailure();
    } finally {
      requestCredential = undefined;
    }
  }
}

function createProvisioningUseCase(provisioner: WorkspaceStorageProvisioner) {
  return createWorkspaceStorageComposition({
    provisioner,
    receiptDigester: {
      digest: canonicalReceipt =>
        createHash('sha256').update(canonicalReceipt, 'utf8').digest('base64url'),
    },
    readStatus() {
      throw new Error('Internal provisioning does not read legacy storage status');
    },
    async configureStorage() {
      throw new Error('Internal provisioning does not persist storage configuration');
    },
    async reloadStorage() {
      throw new Error('Internal provisioning does not invoke legacy reload');
    },
    async switchStorage() {
      throw new Error('Internal provisioning does not switch legacy storage');
    },
    async syncNotionManifests() {
      throw new Error('Internal provisioning does not synchronize legacy manifests');
    },
    createObsidianAdapter() {
      throw new Error('Internal provisioning does not invoke the legacy Obsidian adapter');
    },
    createNotionAdapter() {
      throw new Error('Internal provisioning does not invoke the legacy Notion test adapter');
    },
    readConfiguredNotionDocumentsDbId() {
      throw new Error('Internal provisioning requires an explicit request-scoped resource');
    },
    async persistDiscoveredNotionDocumentsDbId() {
      throw new Error('Internal provisioning does not persist provider resource identifiers');
    },
  }).provisionStorage;
}

const obsidianCreateIfAbsentStoppedProvisioner: WorkspaceStorageProvisioner = {
  async provision(input): Promise<WorkspaceStorageProvisioningOutcome> {
    if (input.provider !== 'obsidian') {
      return {
        ok: false,
        provider: 'obsidian',
        phase: 'inspect',
        failureCode: 'internal',
        retryable: false,
        reconciliationRequired: true,
        diagnostics: ['provider-result-mismatch'],
      };
    }
    return {
      ok: false,
      provider: 'obsidian',
      phase: 'inspect',
      failureCode: 'conflict',
      retryable: false,
      reconciliationRequired: true,
      diagnostics: ['resource-not-found', 'obsidian-create-if-absent-unproven'],
    };
  },
};

function parseRequest(request: unknown): InternalWorkspaceProvisioningRequest | undefined {
  if (!isRecord(request) || Object.keys(request).some(key => !REQUEST_FIELDS.has(key))) {
    return undefined;
  }

  const provider = request['provider'];
  const configuredResourceId = request['configuredResourceId'];
  const storageCredential = request['storageCredential'];
  const workAreaIds = request['workAreaIds'];
  if (
    (provider !== 'notion' && provider !== 'obsidian') ||
    !isBoundedCredential(storageCredential) ||
    !Array.isArray(workAreaIds) ||
    !workAreaIds.every(workAreaId => typeof workAreaId === 'string') ||
    (provider === 'notion' && !isConfiguredResourceId(configuredResourceId)) ||
    (configuredResourceId !== undefined && !isConfiguredResourceId(configuredResourceId)) ||
    typeof request['operationId'] !== 'string' ||
    typeof request['configurationRevision'] !== 'number' ||
    typeof request['teamId'] !== 'string' ||
    typeof request['projectId'] !== 'string' ||
    typeof request['credentialHandleId'] !== 'string' ||
    (request['expectedResourceRevision'] !== undefined &&
      typeof request['expectedResourceRevision'] !== 'string')
  ) {
    return undefined;
  }

  const identifiers = [
    request['operationId'],
    request['teamId'],
    request['projectId'],
    request['credentialHandleId'],
    ...workAreaIds,
  ];
  if (
    !Number.isSafeInteger(request['configurationRevision']) ||
    request['configurationRevision'] <= 0 ||
    workAreaIds.length === 0 ||
    workAreaIds.length > MAXIMUM_WORK_AREA_COUNT ||
    !identifiers.every(identifier => isBoundedToken(identifier, MAXIMUM_IDENTIFIER_LENGTH)) ||
    (request['expectedResourceRevision'] !== undefined &&
      !isBoundedToken(request['expectedResourceRevision'], MAXIMUM_REVISION_LENGTH))
  ) {
    return undefined;
  }

  return {
    operationId: request['operationId'],
    configurationRevision: request['configurationRevision'],
    provider,
    teamId: request['teamId'],
    projectId: request['projectId'],
    workAreaIds: [...workAreaIds],
    ...(request['expectedResourceRevision'] === undefined
      ? {}
      : { expectedResourceRevision: request['expectedResourceRevision'] }),
    credentialHandleId: request['credentialHandleId'],
    ...(configuredResourceId === undefined ? {} : { configuredResourceId }),
    storageCredential,
  };
}

function toProviderNeutralInput(
  request: InternalWorkspaceProvisioningRequest,
): ProvisionWorkspaceStorageInput {
  return {
    operationId: request.operationId,
    configurationRevision: request.configurationRevision,
    provider: request.provider,
    teamId: request.teamId,
    projectId: request.projectId,
    workAreaIds: [...request.workAreaIds],
    ...(request.expectedResourceRevision === undefined
      ? {}
      : { expectedResourceRevision: request.expectedResourceRevision }),
    credentialHandleId: request.credentialHandleId,
  };
}

function invalidInput(): WorkspaceStorageProvisionResult {
  return {
    ok: false,
    phase: 'inspect',
    failureCode: 'invalid-input',
    retryable: false,
    reconciliationRequired: false,
    diagnostics: ['input-invalid'],
  };
}

function internalFailure(): WorkspaceStorageProvisionResult {
  return {
    ok: false,
    phase: 'inspect',
    failureCode: 'internal',
    retryable: false,
    reconciliationRequired: true,
    diagnostics: ['internal-error'],
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isBoundedCredential(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= MAXIMUM_CREDENTIAL_LENGTH;
}

function isConfiguredResourceId(value: unknown): value is string {
  return typeof value === 'string' && CONFIGURED_RESOURCE_PATTERN.test(value);
}

function isBoundedToken(value: string, maximumLength: number): boolean {
  return value.length <= maximumLength && IDENTIFIER_PATTERN.test(value);
}
