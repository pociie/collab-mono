import type {
  DesignEditorImageLaunchPolicy,
  DesignEditorTextLaunchPolicy,
} from '../../../domain/tool-settings/index.js';

export type ToolLaunchActorContext = {
  userId: string;
  origin: string;
  teamId?: string;
  projectId?: string;
};

export type DesignEditorToolLaunchScope = {
  appId: string;
  runId?: string;
};

export type IssueToolLaunchSessionCommand = {
  actor: ToolLaunchActorContext;
  toolId: string;
  surfaceId?: string;
  scope: DesignEditorToolLaunchScope;
  settingsRevision: string;
  textPolicy?: DesignEditorTextLaunchPolicy;
  imagePolicy?: DesignEditorImageLaunchPolicy;
  idempotencyKey: string;
};

export type ToolLaunchProvisioningGrant = {
  schemaVersion: 'collab-tool-launch-provisioning/v1';
  provisioningToken: string;
  provisionEndpoint: string;
  toolUrl: string;
  expiresAt: string;
};

/**
 * Trusted server-side port. HTTP adapters derive actor identity and origin
 * from authenticated request context rather than browser-supplied JSON.
 * The provisioning token stays in ephemeral JS memory and must not be copied
 * to a URL, tool settings, browser storage, postMessage, diagnostics, or logs.
 */
export interface ToolLaunchSessionPort {
  issue(command: IssueToolLaunchSessionCommand): Promise<ToolLaunchProvisioningGrant>;
  revoke(input: { actor: ToolLaunchActorContext; provisioningToken: string }): Promise<void>;
}
