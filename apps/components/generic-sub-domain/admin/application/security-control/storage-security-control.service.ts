import type {
  RedactedStorageConfiguration,
  SecretMetadata,
  SecretReference,
  SecurityAuditEvent,
  StorageProvider,
  StorageResourceKind,
} from '../../domain/security-control/index.js';
import type { ControlStore } from './ports/control-store.js';
import type { SecretStore } from './ports/secret-store.js';
import type { SecurityTokenService } from './ports/security-token-service.js';

export interface SaveStorageConfigurationInput {
  readonly expectedRevision: number;
  readonly provider: StorageProvider;
  readonly endpointOrigin?: string;
  readonly resourceKind?: StorageResourceKind;
  readonly resourceId?: string;
  readonly secretReference: SecretReference;
  readonly actorId: string;
}

export interface ReplaceStorageSecretInput {
  readonly expectedConfigurationRevision: number;
  readonly value: string;
  readonly actorId: string;
}

export interface InitializeStorageConfigurationInput {
  readonly expectedRevision: number;
  readonly provider: StorageProvider;
  readonly endpointOrigin?: string;
  readonly resourceKind?: StorageResourceKind;
  readonly resourceId?: string;
  readonly credential: string;
  readonly actorId: string;
}

export interface InitializedStorageConfiguration {
  readonly configuration: RedactedStorageConfiguration;
  readonly secret: SecretMetadata;
}

export interface ReplacedStorageSecret {
  readonly configuration: RedactedStorageConfiguration;
  readonly secret: SecretMetadata;
}

export class StorageSecurityControlService {
  constructor(
    private readonly store: ControlStore,
    private readonly secrets: SecretStore,
    private readonly tokens: SecurityTokenService,
    private readonly now: () => Date = () => new Date(),
  ) {}

  readConfiguration(): RedactedStorageConfiguration | undefined {
    return this.store.transaction(transaction => transaction.readStorageConfiguration());
  }

  initializeConfiguration(
    input: InitializeStorageConfigurationInput,
  ): InitializedStorageConfiguration | undefined {
    const actorId = requiredIdentifier(input.actorId);
    const credential = requiredCredential(input.credential);
    const secret = this.secrets.store({
      purpose: `storage:${input.provider}:credential`,
      value: credential,
    });
    const at = this.timestamp();
    try {
      const configuration = this.saveConfiguration({
        expectedRevision: input.expectedRevision,
        provider: input.provider,
        ...(input.endpointOrigin ? { endpointOrigin: input.endpointOrigin } : {}),
        ...(input.resourceKind ? { resourceKind: input.resourceKind } : {}),
        ...(input.resourceId ? { resourceId: input.resourceId } : {}),
        secretReference: { secretId: secret.secretId },
        actorId,
      });
      if (!configuration) {
        this.secrets.remove({ secretId: secret.secretId });
        return undefined;
      }
      this.store.transaction(transaction =>
        transaction.appendAudit(this.audit('storage-secret-stored', at, actorId, secret.secretId)),
      );
      return { configuration, secret };
    } catch (error) {
      this.secrets.remove({ secretId: secret.secretId });
      throw error;
    }
  }

  resolveCredential(secretId: string): string | undefined {
    const reference = { secretId: requiredOpaqueReference(secretId) };
    if (!this.secrets.metadata(reference)) return undefined;
    return this.secrets.read(reference);
  }

  saveConfiguration(
    input: SaveStorageConfigurationInput,
  ): RedactedStorageConfiguration | undefined {
    const expectedRevision = validRevision(input.expectedRevision);
    const actorId = requiredIdentifier(input.actorId);
    const secretReference = {
      secretId: requiredOpaqueReference(input.secretReference.secretId),
    };
    const endpointOrigin = input.endpointOrigin
      ? safeEndpointOrigin(input.endpointOrigin)
      : undefined;
    const resource = safeResource(input.provider, input.resourceKind, input.resourceId);
    if (!this.secrets.metadata(secretReference)) {
      throw new Error('Storage secret reference is unavailable');
    }
    const at = this.timestamp();

    return this.store.transaction(transaction =>
      transaction.compareAndSetStorageConfiguration({
        expectedRevision,
        provider: input.provider,
        ...(endpointOrigin ? { endpointOrigin } : {}),
        ...resource,
        secretReference,
        updatedAt: at,
        audit: this.audit('storage-configuration-saved', at, actorId, secretReference.secretId),
      }),
    );
  }

  replaceSecret(input: ReplaceStorageSecretInput): ReplacedStorageSecret | undefined {
    const actorId = requiredIdentifier(input.actorId);
    const expectedRevision = validRevision(input.expectedConfigurationRevision);
    const configuration = this.readConfiguration();
    if (!configuration || configuration.revision !== expectedRevision) {
      return undefined;
    }

    const secret = this.secrets.replace({
      reference: configuration.secretReference,
      value: input.value,
    });
    const at = this.timestamp();
    this.store.transaction(transaction =>
      transaction.appendAudit(
        this.audit('storage-secret-replaced', at, actorId, configuration.secretReference.secretId),
      ),
    );
    return { configuration, secret };
  }

  private timestamp(): string {
    return this.now().toISOString();
  }

  private audit(
    type: SecurityAuditEvent['type'],
    occurredAt: string,
    actorId: string,
    subjectId: string,
  ): SecurityAuditEvent {
    return {
      eventId: this.tokens.issueIdentifier('audit'),
      type,
      actorId,
      subjectId,
      occurredAt,
    };
  }
}

function requiredIdentifier(value: string): string {
  const normalized = value.trim();
  if (
    !normalized ||
    normalized.length > 200 ||
    !/^[A-Za-z0-9][A-Za-z0-9._:/-]*$/.test(normalized)
  ) {
    throw new Error('Storage configuration identifier is invalid');
  }
  return normalized;
}

function validRevision(value: number): number {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error('Storage configuration revision is invalid');
  }
  return value;
}

function requiredCredential(value: string): string {
  if (typeof value !== 'string' || value.length < 1 || value.length > 8192) {
    throw new Error('Storage credential is invalid');
  }
  return value;
}

function requiredOpaqueReference(value: string): string {
  const normalized = value.trim();
  if (!normalized || normalized.length > 200 || !/^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(normalized)) {
    throw new Error('Storage secret reference is invalid');
  }
  return normalized;
}

function safeEndpointOrigin(value: string): string {
  let endpoint: URL;
  try {
    endpoint = new URL(value);
  } catch {
    throw new Error('Storage endpoint origin is invalid');
  }
  if (
    (endpoint.protocol !== 'http:' && endpoint.protocol !== 'https:') ||
    endpoint.username ||
    endpoint.password ||
    endpoint.pathname !== '/' ||
    endpoint.search ||
    endpoint.hash
  ) {
    throw new Error('Storage endpoint must contain only an HTTP origin');
  }
  return endpoint.origin;
}

function safeResource(
  provider: StorageProvider,
  resourceKind: StorageResourceKind | undefined,
  resourceId: string | undefined,
): Pick<RedactedStorageConfiguration, 'resourceKind' | 'resourceId'> {
  if (resourceKind === undefined && resourceId === undefined) return {};
  if (resourceKind === undefined || resourceId === undefined) {
    throw new Error('Storage resource kind and identifier must be provided together');
  }
  if (
    (provider === 'notion' && resourceKind === 'obsidian-vault') ||
    (provider === 'obsidian' && resourceKind !== 'obsidian-vault')
  ) {
    throw new Error('Storage resource kind does not match its provider');
  }
  return { resourceKind, resourceId: requiredIdentifier(resourceId) };
}
