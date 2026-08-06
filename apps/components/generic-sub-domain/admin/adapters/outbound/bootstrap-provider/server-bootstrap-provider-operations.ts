import { createHash } from 'node:crypto';
import {
  createTeamDirectoryProvisioningComposition,
  createTeamNotionDirectoryProvisioner,
} from '@collab/feature-team-collaboration/composition';
import type {
  ProvisionTeamDirectoryInput,
  ProvisionTeamDirectory,
  TeamDirectoryProvisioningResourceBinding,
  TeamDirectoryProvisioningResult,
} from '@collab/feature-team-collaboration/inbound';
import type {
  BootstrapStorageBinding,
  RedactedStorageConfiguration,
  SecurityAuditEvent,
} from '../../../domain/security-control/index.js';
import type {
  BootstrapProviderOperationInput,
  BootstrapProviderOperationResult,
  BootstrapProviderOperations,
  BootstrapProviderStorageTestInput,
} from '../../../application/security-control/ports/bootstrap-provider-operations.js';
import type {
  ControlStore,
  PersistBootstrapStorageBindingResult,
} from '../../../application/security-control/ports/control-store.js';

const NOTION_VERSION = '2025-09-03';
const INTERNAL_TOKEN_HEADER = 'x-collab-internal-service-token';
const TEAM_BINDING_RESOURCES = ['teams', 'users', 'memberships', 'projects', 'work-areas'] as const;
const SAFE_FAILURE_CODES = new Set([
  'unavailable',
  'conflict',
  'read-only',
  'invalid-schema',
  'cleanup-required',
  'internal',
]);

interface FetchResponse {
  readonly ok: boolean;
  readonly status: number;
  json(): Promise<unknown>;
}

export interface ServerBootstrapProviderOperationsDependencies {
  readonly controlStore: ControlStore;
  readonly resolveCredential: (credentialHandleId: string) => string | undefined;
  readonly issueIdentifier: (prefix: string) => string;
  readonly workspaceServiceUrl: string;
  readonly internalServiceToken?: string;
  readonly fetcher?: (input: string | URL, init?: RequestInit) => Promise<FetchResponse>;
  readonly now?: () => Date;
  readonly teamProvisioning?: ProvisionTeamDirectory;
}

/**
 * Concrete server-side fan-in for the three Admin bootstrap journal steps.
 * Raw credentials live only in request-local variables and are never returned,
 * persisted as bindings, or included in receipt material.
 */
export class ServerBootstrapProviderOperations implements BootstrapProviderOperations {
  readonly #controlStore: ControlStore;
  readonly #resolveCredential: (credentialHandleId: string) => string | undefined;
  readonly #issueIdentifier: (prefix: string) => string;
  readonly #internalServiceToken?: string;
  private readonly fetcher: NonNullable<ServerBootstrapProviderOperationsDependencies['fetcher']>;
  private readonly now: () => Date;
  private readonly workspaceServiceOrigin?: string;
  private readonly teamProvisioning;

  constructor(dependencies: ServerBootstrapProviderOperationsDependencies) {
    this.#controlStore = dependencies.controlStore;
    this.#resolveCredential = dependencies.resolveCredential;
    this.#issueIdentifier = dependencies.issueIdentifier;
    this.#internalServiceToken = dependencies.internalServiceToken;
    this.fetcher = dependencies.fetcher ?? fetch;
    this.now = dependencies.now ?? (() => new Date());
    this.workspaceServiceOrigin = safeServiceOrigin(dependencies.workspaceServiceUrl);
    this.teamProvisioning =
      dependencies.teamProvisioning ??
      createTeamDirectoryProvisioningComposition({
        provisioner: createTeamNotionDirectoryProvisioner({
          resolveCredential: async credentialHandleId =>
            this.#resolveCredential(credentialHandleId),
          persistResourceBinding: async persisted => {
            const result = this.#controlStore.transaction(transaction =>
              transaction.persistBootstrapStorageBinding({
                binding: {
                  operationId: persisted.operationId,
                  configurationRevision: persisted.configurationRevision,
                  provider: persisted.provider,
                  parentId: persisted.parentId,
                  resource: persisted.binding.resource,
                  containerId: persisted.binding.containerId,
                  collectionId: persisted.binding.collectionId,
                  schemaContractVersion: persisted.schemaContractVersion,
                  createdAt: this.now().toISOString(),
                },
                audit: this.audit(
                  'storage-binding-saved',
                  persisted.operationId,
                  persisted.binding.resource,
                ),
              }),
            );
            assertBindingPersisted(result);
          },
        }),
        receiptDigester: {
          digest: value => digest(value),
        },
      });
  }

  async testStorage(
    input: BootstrapProviderStorageTestInput,
  ): Promise<BootstrapProviderOperationResult> {
    try {
      if (input.provider === 'notion') return await this.testNotion(input);
      return await this.testObsidian(input);
    } catch {
      return failure('unavailable', true, false);
    }
  }

  async execute(
    step: Parameters<BootstrapProviderOperations['execute']>[0],
    input: BootstrapProviderOperationInput,
  ): Promise<BootstrapProviderOperationResult> {
    const configuration = this.readMatchingConfiguration(input);
    if (!configuration) return failure('conflict', false, false);
    if (input.provider === 'obsidian') {
      return failure('read-only', false, true);
    }
    if (configuration.resourceKind !== 'notion-parent' || !configuration.resourceId) {
      return failure('conflict', false, false);
    }

    if (step === 'workspace-storage') {
      return this.provisionWorkspace(input, configuration);
    }
    return this.provisionTeam(step, input, configuration);
  }

  private async testNotion(
    input: BootstrapProviderStorageTestInput,
  ): Promise<BootstrapProviderOperationResult> {
    if (
      input.resourceKind !== 'notion-parent' ||
      !safeIdentifier(input.resourceId) ||
      !boundedCredential(input.credential)
    ) {
      return failure('conflict', false, false);
    }
    const response = await this.fetcher(
      `https://api.notion.com/v1/pages/${encodeURIComponent(input.resourceId)}`,
      {
        method: 'GET',
        headers: {
          authorization: `Bearer ${input.credential}`,
          'notion-version': NOTION_VERSION,
        },
        signal: timeoutSignal(),
      },
    );
    if (!response.ok) {
      return failure(
        response.status === 429 || response.status >= 500 ? 'unavailable' : 'conflict',
        response.status === 429 || response.status >= 500,
        false,
      );
    }
    const body = await response.json();
    if (!isExactNotionPage(body, input.resourceId)) {
      return failure('conflict', false, false);
    }
    return {
      ok: true,
      receiptId: `notion-storage-test-v1-${digest(
        JSON.stringify(['notion', normalizedNotionId(input.resourceId)]),
      )}`,
    };
  }

  private async testObsidian(
    input: BootstrapProviderStorageTestInput,
  ): Promise<BootstrapProviderOperationResult> {
    const origin = safeLoopbackOrigin(input.endpointOrigin);
    if (
      input.resourceKind !== 'obsidian-vault' ||
      !origin ||
      !safeIdentifier(input.resourceId) ||
      !boundedCredential(input.credential)
    ) {
      return failure('conflict', false, false);
    }
    const response = await this.fetcher(`${origin}/vault/`, {
      method: 'GET',
      headers: { authorization: `Bearer ${input.credential}` },
      signal: timeoutSignal(),
    });
    if (!response.ok) {
      return failure(
        response.status >= 500 ? 'unavailable' : 'conflict',
        response.status >= 500,
        false,
      );
    }
    // Connectivity alone cannot authorize bootstrap. The selected Local REST
    // contract still lacks atomic create-if-absent for the canonical files.
    return failure('read-only', false, false);
  }

  private async provisionTeam(
    step: 'team-storage' | 'first-directory',
    input: BootstrapProviderOperationInput,
    configuration: RedactedStorageConfiguration,
  ): Promise<BootstrapProviderOperationResult> {
    const bindings =
      step === 'first-directory'
        ? this.#controlStore.transaction(transaction =>
            transaction.listBootstrapStorageBindings(input.configurationRevision),
          )
        : [];
    const selection = teamSelection(step, configuration.resourceId!, bindings);
    if (!selection) return failure('conflict', false, true);

    const result = await this.teamProvisioning.conduct({
      ...teamInput(input, this.now()),
      scope: step === 'team-storage' ? 'storage' : 'directory',
      selection,
    });
    return mapTeamResult(result);
  }

  private async provisionWorkspace(
    input: BootstrapProviderOperationInput,
    configuration: RedactedStorageConfiguration,
  ): Promise<BootstrapProviderOperationResult> {
    const serviceToken = this.#internalServiceToken;
    const credential = this.#resolveCredential(input.credentialHandleId);
    if (!this.workspaceServiceOrigin || !boundedInternalToken(serviceToken) || !credential) {
      return failure('unavailable', true, false);
    }

    let requestCredential: string | undefined = credential;
    try {
      const response = await this.fetcher(
        `${this.workspaceServiceOrigin}/internal/workspace-storage/provision`,
        {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            [INTERNAL_TOKEN_HEADER]: serviceToken,
          },
          body: JSON.stringify({
            operationId: input.operationId,
            configurationRevision: input.configurationRevision,
            provider: input.provider,
            teamId: input.team.teamId,
            projectId: input.project.projectId,
            workAreaIds: [...input.workAreaIds],
            credentialHandleId: input.credentialHandleId,
            configuredResourceId: configuration.resourceId,
            storageCredential: requestCredential,
          }),
          signal: timeoutSignal(),
        },
      );
      if (!response.ok) {
        return failure(
          response.status === 429 || response.status >= 500 ? 'unavailable' : 'conflict',
          response.status === 429 || response.status >= 500,
          false,
        );
      }
      return mapWorkspaceResult(await response.json(), [
        requestCredential,
        serviceToken,
        input.credentialHandleId,
      ]);
    } catch {
      return failure('unavailable', true, false);
    } finally {
      requestCredential = undefined;
    }
  }

  private readMatchingConfiguration(
    input: BootstrapProviderOperationInput,
  ): RedactedStorageConfiguration | undefined {
    const configuration = this.#controlStore.transaction(transaction =>
      transaction.readStorageConfiguration(),
    );
    return configuration &&
      configuration.revision === input.configurationRevision &&
      configuration.provider === input.provider &&
      configuration.secretReference.secretId === input.credentialHandleId
      ? configuration
      : undefined;
  }

  private audit(
    type: SecurityAuditEvent['type'],
    actorId: string,
    subjectId: string,
  ): SecurityAuditEvent {
    return {
      eventId: this.#issueIdentifier('audit'),
      type,
      actorId,
      subjectId,
      occurredAt: this.now().toISOString(),
    };
  }
}

function teamInput(
  input: BootstrapProviderOperationInput,
  enrolledAt: Date,
): Omit<ProvisionTeamDirectoryInput, 'scope' | 'selection'> {
  return {
    operationId: input.operationId,
    configurationRevision: input.configurationRevision,
    provider: input.provider,
    credentialHandleId: input.credentialHandleId,
    user: {
      userId: input.principal.principalId,
      displayName: input.principal.displayName,
    },
    team: {
      teamId: input.team.teamId,
      name: input.team.name,
      handle: input.team.handle,
      color: '#6366F1',
      language: 'ko',
      status: 'active',
    },
    membership: {
      teamId: input.team.teamId,
      userId: input.principal.principalId,
      role: 'owner',
      enrolledAt,
    },
    project: {
      projectId: input.project.projectId,
      teamId: input.team.teamId,
      name: input.project.name,
      color: '#6366F1',
      status: 'active',
      activeWorkAreaIds: [...input.workAreaIds],
    },
    workAreas: input.workAreaIds.map((workAreaId, index) => ({
      workAreaId,
      label: workAreaId,
      color: '#6366F1',
      order: index,
    })),
  };
}

function teamSelection(
  step: 'team-storage' | 'first-directory',
  parentId: string,
  bindings: readonly BootstrapStorageBinding[],
): ProvisionTeamDirectoryInput['selection'] | undefined {
  if (step === 'team-storage') {
    return { parentId, mode: 'provision-new' };
  }
  if (
    bindings.length !== TEAM_BINDING_RESOURCES.length ||
    bindings.some(
      (binding, index) =>
        binding.provider !== 'notion' ||
        binding.parentId !== parentId ||
        binding.resource !== TEAM_BINDING_RESOURCES[index],
    )
  ) {
    return undefined;
  }
  return {
    parentId,
    mode: 'use-existing',
    bindings: bindings.map(
      (binding): TeamDirectoryProvisioningResourceBinding => ({
        resource: binding.resource,
        containerId: binding.containerId,
        collectionId: binding.collectionId,
      }),
    ),
  };
}

function mapTeamResult(result: TeamDirectoryProvisioningResult): BootstrapProviderOperationResult {
  if (result.ok) return { ok: true, receiptId: result.receipt.receiptId };
  return {
    ok: false,
    failureCode: result.failureCode === 'invalid-input' ? 'internal' : result.failureCode,
    retryable: result.retryable,
    reconciliationRequired: result.reconciliationRequired,
    ...(result.receiptId ? { receiptId: result.receiptId } : {}),
  };
}

function mapWorkspaceResult(
  result: unknown,
  forbiddenValues: readonly (string | undefined)[] = [],
): BootstrapProviderOperationResult {
  if (!isRecord(result)) return failure('internal', false, true);
  if (result['ok'] === true) {
    const receipt = result['receipt'];
    if (
      !isRecord(receipt) ||
      !safeReceiptId(receipt['receiptId']) ||
      containsForbiddenValue(receipt['receiptId'], forbiddenValues)
    ) {
      return failure('internal', false, true);
    }
    return { ok: true, receiptId: receipt['receiptId'] };
  }
  if (
    result['ok'] !== false ||
    typeof result['failureCode'] !== 'string' ||
    !SAFE_FAILURE_CODES.has(result['failureCode']) ||
    typeof result['retryable'] !== 'boolean' ||
    typeof result['reconciliationRequired'] !== 'boolean'
  ) {
    return failure('internal', false, true);
  }
  return {
    ok: false,
    failureCode: result['failureCode'] as Exclude<
      BootstrapProviderOperationResult,
      { readonly ok: true }
    >['failureCode'],
    retryable: result['retryable'],
    reconciliationRequired: result['reconciliationRequired'],
    ...(safeReceiptId(result['receiptId']) ? { receiptId: result['receiptId'] } : {}),
  };
}

function containsForbiddenValue(
  value: string,
  forbiddenValues: readonly (string | undefined)[],
): boolean {
  return forbiddenValues.some(forbidden => Boolean(forbidden) && value.includes(forbidden!));
}

function assertBindingPersisted(result: PersistBootstrapStorageBindingResult): void {
  if (result === 'conflict') {
    throw new Error('Bootstrap storage binding conflict');
  }
}

function failure(
  failureCode: Exclude<BootstrapProviderOperationResult, { readonly ok: true }>['failureCode'],
  retryable: boolean,
  reconciliationRequired: boolean,
): BootstrapProviderOperationResult {
  return { ok: false, failureCode, retryable, reconciliationRequired };
}

function isExactNotionPage(value: unknown, expectedId: string): boolean {
  return (
    isRecord(value) &&
    value['object'] === 'page' &&
    typeof value['id'] === 'string' &&
    normalizedNotionId(value['id']) === normalizedNotionId(expectedId)
  );
}

function normalizedNotionId(value: string): string {
  return value.replaceAll('-', '').toLowerCase();
}

function safeIdentifier(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length >= 1 &&
    value.length <= 200 &&
    /^[A-Za-z0-9][A-Za-z0-9._:/-]*$/.test(value)
  );
}

function safeReceiptId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length >= 1 &&
    value.length <= 200 &&
    /^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(value)
  );
}

function boundedCredential(value: unknown): value is string {
  return typeof value === 'string' && value.length >= 1 && value.length <= 8_192;
}

function boundedInternalToken(value: unknown): value is string {
  return typeof value === 'string' && value.length >= 32 && value.length <= 512;
}

function safeServiceOrigin(value: string): string | undefined {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return undefined;
  }
  return url.protocol === 'http:' || url.protocol === 'https:'
    ? url.username || url.password || url.pathname !== '/' || url.search || url.hash
      ? undefined
      : url.origin
    : undefined;
}

function safeLoopbackOrigin(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const origin = safeServiceOrigin(value);
  if (!origin) return undefined;
  const host = new URL(origin).hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '::1' ? origin : undefined;
}

function timeoutSignal(): AbortSignal | undefined {
  return typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(10_000) : undefined;
}

function digest(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('base64url');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
