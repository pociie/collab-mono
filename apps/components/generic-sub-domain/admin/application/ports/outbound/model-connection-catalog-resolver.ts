import type {
  DesignEditorTextProviderId,
  ModelConnectionCapability,
} from '@collab/app-tool-runtime';

export type ModelConnectionCatalogResolution = {
  connectionRef: string;
  providerId: DesignEditorTextProviderId;
  credentialStatus:
    | 'ready'
    | 'not_authenticated'
    | 'missing'
    | 'invalid'
    | 'unavailable'
    | 'unknown'
    | 'migration_required';
  capabilities: ModelConnectionCapability[];
  availableModels: string[];
  modelCatalogRevision?: string;
};

export interface ModelConnectionCatalogResolver {
  resolve(input: {
    userId: string;
    connectionRef: string;
  }): Promise<ModelConnectionCatalogResolution | undefined>;
}
