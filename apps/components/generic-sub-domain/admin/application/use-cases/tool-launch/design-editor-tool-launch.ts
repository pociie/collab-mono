import {
  normalizeDesignEditorImageLaunchPolicy,
  normalizeDesignEditorTextLaunchPolicy,
  resolveDesignEditorImageLaunchReadiness,
  type IssueToolLaunchSessionCommand,
  type ToolLaunchProvisioningGrant,
} from '@collab/app-tool-runtime';
import type { ModelCredentialResolver } from '../../ports/outbound/model-credential-resolver.js';
import type { ModelConnectionCatalogResolver } from '../../ports/outbound/model-connection-catalog-resolver.js';
import type {
  DesignEditorToolLaunchLease,
  ToolLaunchLeaseRepository,
} from '../../ports/outbound/tool-launch-lease-repository.js';

export type DesignEditorToolLaunchConfig = {
  toolUrl: string;
  provisionEndpoint: string;
  allowedWebOrigins: string[];
  ttlMs: number;
  sessionTtlMs: number;
};

const SAFE_SCOPE_ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/u;

export class DesignEditorToolLaunch {
  constructor(
    private readonly credentials: ModelCredentialResolver,
    private readonly modelConnections: ModelConnectionCatalogResolver,
    private readonly leases: ToolLaunchLeaseRepository,
    private readonly config: DesignEditorToolLaunchConfig,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async issue(command: IssueToolLaunchSessionCommand): Promise<ToolLaunchProvisioningGrant> {
    if (command.toolId !== 'design-editor') throw new Error('Unsupported tool launch target.');
    if (
      !SAFE_SCOPE_ID.test(command.scope.appId) ||
      (command.scope.runId !== undefined && !SAFE_SCOPE_ID.test(command.scope.runId))
    ) {
      throw new Error('Invalid Design Editor launch scope.');
    }
    const teamId = command.actor.teamId || 'product';
    const projectId = command.actor.projectId || 'global-launch';
    if (!SAFE_SCOPE_ID.test(teamId) || !SAFE_SCOPE_ID.test(projectId)) {
      throw new Error('Invalid Design Editor tenant scope.');
    }
    if (!this.config.allowedWebOrigins.includes(command.actor.origin)) {
      throw new Error('Tool launch origin is not allowed.');
    }
    assertDedicatedToolOrigin(this.config, command.actor.origin);
    const textPolicy = command.textPolicy
      ? normalizeDesignEditorTextLaunchPolicy(command.textPolicy)
      : undefined;
    if (command.textPolicy && !textPolicy) {
      throw new Error('Invalid Design Editor text launch policy.');
    }
    if (
      textPolicy?.expectedPolicyRevision &&
      textPolicy.expectedPolicyRevision !== command.settingsRevision
    ) {
      throw new Error('Design Editor text policy revision conflict.');
    }
    const textConnection = textPolicy
      ? await this.modelConnections.resolve({
          userId: command.actor.userId,
          connectionRef: textPolicy.connectionRef,
        })
      : undefined;
    if (
      textPolicy &&
      (!textConnection ||
        textConnection.credentialStatus !== 'ready' ||
        textConnection.providerId !== textPolicy.providerId ||
        !textConnection.capabilities.includes('text.generate') ||
        !textConnection.availableModels.includes(textPolicy.modelId) ||
        (textConnection.modelCatalogRevision !== undefined &&
          textPolicy.modelCatalogRevision !== textConnection.modelCatalogRevision))
    ) {
      throw new Error('Design Editor text launch is not ready.');
    }
    const policy = command.imagePolicy
      ? normalizeDesignEditorImageLaunchPolicy(command.imagePolicy)
      : undefined;
    if (command.imagePolicy && !policy)
      throw new Error('Invalid Design Editor image launch policy.');
    if (
      policy?.expectedPolicyRevision &&
      policy.expectedPolicyRevision !== command.settingsRevision
    ) {
      throw new Error('Design Editor image policy revision conflict.');
    }
    if (policy?.critic.enabled && policy.critic.connectionRef !== policy.generator.connectionRef) {
      throw new Error(
        'The current image adapter requires generator and critic to share a credential.',
      );
    }

    const credential = policy
      ? await this.credentials.resolve({
          userId: command.actor.userId,
          connectionRef: policy.generator.connectionRef,
        })
      : undefined;
    const readiness = policy
      ? resolveDesignEditorImageLaunchReadiness({
          policy,
          connections: credential
            ? [
                {
                  connectionRef: credential.connectionRef,
                  providerId: credential.providerId,
                  credentialStatus: credential.credentialStatus,
                  capabilities: credential.capabilities,
                  availableModels: credential.availableModels,
                },
              ]
            : [],
        })
      : undefined;
    if (readiness && (readiness.status !== 'ready' || !credential)) {
      throw new Error(`Design Editor image launch is not ready: ${readiness.reason}.`);
    }
    if (credential && credential.providerId !== 'openai') {
      throw new Error('Unsupported image credential provider.');
    }

    const expiresAt = new Date(this.now().getTime() + this.config.ttlMs).toISOString();
    const sessionExpiresAt = new Date(
      this.now().getTime() + this.config.sessionTtlMs,
    ).toISOString();
    const lease: DesignEditorToolLaunchLease = {
      userId: command.actor.userId,
      origin: command.actor.origin,
      toolId: 'design-editor',
      ...(command.surfaceId ? { surfaceId: command.surfaceId } : {}),
      tenant: {
        teamId,
        projectId,
      },
      scope: {
        appId: command.scope.appId,
        ...(command.scope.runId ? { runId: command.scope.runId } : {}),
      },
      settingsRevision: command.settingsRevision,
      ...(textPolicy ? { textExecution: textPolicy } : {}),
      ...(policy ? { imagePolicy: policy } : {}),
      ...(credential
        ? {
            credential: {
              connectionRef: credential.connectionRef,
              providerId: 'openai',
              secret: credential.secret,
              revision: credential.credentialRevision,
            },
          }
        : {}),
      expiresAt,
      sessionExpiresAt,
    };
    const issued = await this.leases.issue({ lease, idempotencyKey: command.idempotencyKey });
    return {
      schemaVersion: 'collab-tool-launch-provisioning/v1',
      provisioningToken: issued.provisioningToken,
      provisionEndpoint: this.config.provisionEndpoint,
      toolUrl: this.config.toolUrl,
      expiresAt: issued.expiresAt,
    };
  }

  consume(provisioningToken: string): Promise<DesignEditorToolLaunchLease | undefined> {
    return this.leases.consume(provisioningToken);
  }

  revoke(provisioningToken: string): Promise<void> {
    return this.leases.revoke(provisioningToken);
  }

  revokeCredential(credentialRevision: string): Promise<number> {
    return this.leases.revokeCredential(credentialRevision);
  }
}

function assertDedicatedToolOrigin(config: DesignEditorToolLaunchConfig, webOrigin: string): void {
  const toolOrigin = new URL(config.toolUrl).origin;
  const provisionOrigin = new URL(config.provisionEndpoint).origin;
  if (toolOrigin !== provisionOrigin) {
    throw new Error('Design Editor provisioning endpoint must use the dedicated tool origin.');
  }
  if (toolOrigin === new URL(webOrigin).origin) {
    throw new Error('Design Editor must use an origin dedicated from the React application.');
  }
}
