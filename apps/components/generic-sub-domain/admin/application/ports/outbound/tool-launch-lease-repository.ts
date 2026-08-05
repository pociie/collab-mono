import type {
  DesignEditorImageLaunchPolicy,
  DesignEditorTextLaunchPolicy,
} from '@collab/app-tool-runtime';

export type DesignEditorToolLaunchLease = {
  userId: string;
  origin: string;
  toolId: 'design-editor';
  surfaceId?: string;
  tenant: {
    teamId: string;
    projectId: string;
  };
  scope: {
    appId: string;
    runId?: string;
  };
  settingsRevision: string;
  textExecution?: DesignEditorTextLaunchPolicy;
  imagePolicy?: DesignEditorImageLaunchPolicy;
  credential?: {
    connectionRef: string;
    providerId: 'openai';
    secret: string;
    revision: string;
  };
  expiresAt: string;
  sessionExpiresAt: string;
};

export interface ToolLaunchLeaseRepository {
  issue(input: {
    lease: DesignEditorToolLaunchLease;
    idempotencyKey: string;
  }): Promise<{ provisioningToken: string; expiresAt: string }>;
  consume(provisioningToken: string): Promise<DesignEditorToolLaunchLease | undefined>;
  revoke(provisioningToken: string): Promise<void>;
  revokeCredential(credentialRevision: string): Promise<number>;
}
