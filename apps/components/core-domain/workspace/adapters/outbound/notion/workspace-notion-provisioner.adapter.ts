import { createHash } from 'node:crypto';
import type { ProvisionWorkspaceStorageInput } from '../../../application/ports/inbound/workspace-storage.js';
import type {
  WorkspaceStorageProvisioner,
  WorkspaceStorageProvisioningOutcome,
} from '../../../application/ports/outbound/workspace-storage-provisioning.js';
import type { WorkspaceStoreSnapshot } from '../storage/workspace-projection.js';
import {
  WorkspaceNotionAdapter,
  WorkspaceNotionAdapterError,
  type FindOrCreateResult,
  type NotionSchemaCheck,
} from './workspace-notion.adapter.js';

const SCHEMA_CONTRACT_VERSION = 'workspace-notion-schema-v1';

export interface WorkspaceNotionProvisioningAdapter {
  findOrCreateDatabase(): Promise<FindOrCreateResult>;
  checkSchema(): Promise<NotionSchemaCheck>;
  ensureSchema(workAreaOptions?: string[]): Promise<NotionSchemaCheck>;
  loadSnapshot(options?: { syncMissingManifests?: boolean }): Promise<WorkspaceStoreSnapshot>;
}

export interface WorkspaceNotionStorageProvisionerDependencies {
  resolveCredential(credentialHandleId: string): Promise<string | undefined>;
  readConfiguredResourceId(
    input: ProvisionWorkspaceStorageInput,
  ): Promise<string | undefined> | string | undefined;
  createAdapter?(
    apiKey: string,
    configuredResourceId: string,
    defaultTeamId: string,
  ): WorkspaceNotionProvisioningAdapter;
}

/**
 * Provider-specific implementation of the provider-neutral provisioning port.
 * It emits only bounded codes and hashes after the resource, schema, and
 * projected read model have all been validated.
 */
export class WorkspaceNotionStorageProvisioner implements WorkspaceStorageProvisioner {
  constructor(private readonly dependencies: WorkspaceNotionStorageProvisionerDependencies) {}

  async provision(
    input: ProvisionWorkspaceStorageInput,
  ): Promise<WorkspaceStorageProvisioningOutcome> {
    if (input.provider !== 'notion') {
      return failure('inspect', 'internal', false, true, 'provider-result-mismatch');
    }

    let apiKey: string | undefined;
    try {
      apiKey = await this.dependencies.resolveCredential(input.credentialHandleId);
    } catch {
      return failure('inspect', 'unavailable', false, false, 'authentication-rejected');
    }
    if (!apiKey) {
      return failure('inspect', 'unavailable', false, false, 'authentication-rejected');
    }

    let configuredResourceId = '';
    try {
      configuredResourceId = (await this.dependencies.readConfiguredResourceId(input)) ?? '';
    } catch {
      return failure('inspect', 'unavailable', true, false, 'endpoint-unreachable');
    }

    let adapter: WorkspaceNotionProvisioningAdapter;
    try {
      adapter =
        this.dependencies.createAdapter?.(apiKey, configuredResourceId, input.teamId) ??
        new WorkspaceNotionAdapter(apiKey, configuredResourceId, input.teamId);
    } catch {
      return failure('inspect', 'unavailable', true, false, 'endpoint-unreachable');
    }

    let binding: FindOrCreateResult;
    try {
      binding = await adapter.findOrCreateDatabase();
    } catch (error) {
      return resourceFailure(error);
    }
    if (
      binding.id !== binding.databaseId ||
      !isBoundedProviderId(binding.databaseId) ||
      !isBoundedProviderId(binding.dataSourceId)
    ) {
      return failure('inspect', 'conflict', false, true, 'resource-conflict');
    }

    let before: NotionSchemaCheck;
    try {
      before = await adapter.checkSchema();
    } catch {
      return failure('reconcile', 'invalid-schema', false, true, 'schema-unknown');
    }
    if (before.typeMismatches.length > 0) {
      return failure('reconcile', 'invalid-schema', false, true, 'schema-invalid');
    }

    try {
      await adapter.ensureSchema([...input.workAreaIds]);
    } catch {
      return failure('reconcile', 'invalid-schema', false, true, 'schema-unknown');
    }

    let schema: NotionSchemaCheck;
    try {
      schema = await adapter.checkSchema();
    } catch {
      return failure('reconcile', 'invalid-schema', false, true, 'schema-unknown');
    }
    const missingWorkAreas = input.workAreaIds.some(
      workAreaId => !schema.workAreaOptions.includes(workAreaId),
    );
    if (
      schema.missingPropertyNames.length > 0 ||
      schema.typeMismatches.length > 0 ||
      missingWorkAreas
    ) {
      return failure('reconcile', 'invalid-schema', false, true, 'schema-invalid');
    }

    let snapshot: WorkspaceStoreSnapshot;
    try {
      snapshot = await adapter.loadSnapshot({ syncMissingManifests: false });
    } catch {
      return failure('reload', 'unavailable', true, false, 'projection-reload-failed');
    }
    if (
      snapshot.source !== 'notion' ||
      snapshot.documentCount !== snapshot.documents.length ||
      !snapshot.revision
    ) {
      return failure('reload', 'internal', false, true, 'projection-reload-failed');
    }

    const wasReconciled =
      before.missingPropertyNames.length > 0 ||
      input.workAreaIds.some(workAreaId => !before.workAreaOptions.includes(workAreaId));
    const disposition = binding.isNew ? 'created' : wasReconciled ? 'reconciled' : 'matched';

    return {
      ok: true,
      provider: 'notion',
      evidence: {
        provider: 'notion',
        resourceKind: 'notion-database',
        resourceFingerprint: fingerprint('resource', [binding.databaseId, binding.dataSourceId]),
        schemaRevision: fingerprint('schema', [
          SCHEMA_CONTRACT_VERSION,
          ...[...schema.workAreaOptions].sort(),
        ]),
        projectionRevision: projectionFingerprint(snapshot),
        disposition,
      },
      diagnostics: [],
    };
  }
}

function resourceFailure(error: unknown): WorkspaceStorageProvisioningOutcome {
  if (error instanceof WorkspaceNotionAdapterError) {
    if (error.code === 'resource-conflict') {
      return failure('inspect', 'conflict', false, true, 'resource-conflict');
    }
    if (error.code === 'resource-not-found') {
      return failure('inspect', 'unavailable', true, false, 'resource-not-found');
    }
  }
  return failure('inspect', 'unavailable', true, false, 'endpoint-unreachable');
}

function failure(
  phase: 'inspect' | 'reconcile' | 'reload',
  failureCode: 'unavailable' | 'conflict' | 'invalid-schema' | 'internal',
  retryable: boolean,
  reconciliationRequired: boolean,
  diagnostic:
    | 'authentication-rejected'
    | 'endpoint-unreachable'
    | 'projection-reload-failed'
    | 'provider-result-mismatch'
    | 'resource-conflict'
    | 'resource-not-found'
    | 'schema-invalid'
    | 'schema-unknown',
): WorkspaceStorageProvisioningOutcome {
  return {
    ok: false,
    provider: 'notion',
    phase,
    failureCode,
    retryable,
    reconciliationRequired,
    diagnostics: [diagnostic],
  };
}

function fingerprint(kind: string, values: readonly string[]): string {
  const digest = createHash('sha256')
    .update(JSON.stringify([kind, ...values]))
    .digest('base64url');
  return `notion-${kind}-v1-${digest}`;
}

function isBoundedProviderId(value: string): boolean {
  return /^[A-Za-z0-9-]{1,128}$/.test(value);
}

function projectionFingerprint(snapshot: WorkspaceStoreSnapshot): string {
  const stableDocuments = snapshot.documents
    .map(document => ({
      ...document,
      doc: {
        ...document.doc,
        syncedAt: undefined,
      },
    }))
    .sort((left, right) => left.doc.id.localeCompare(right.doc.id));
  return fingerprint('projection', [snapshot.source, JSON.stringify(stableDocuments)]);
}
