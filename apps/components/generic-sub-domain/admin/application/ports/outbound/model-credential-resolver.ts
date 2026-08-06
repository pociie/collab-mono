import type { ModelConnectionCapability } from '@collab/app-tool-runtime';

export type ModelCredentialResolution = {
  connectionRef: string;
  providerId: string;
  credentialStatus: 'ready';
  capabilities: ModelConnectionCapability[];
  availableModels: string[];
  secret: string;
  credentialRevision: string;
};

export interface ModelCredentialResolver {
  resolve(input: {
    userId: string;
    connectionRef: string;
  }): Promise<ModelCredentialResolution | undefined>;
}
