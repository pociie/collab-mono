import { WORKSPACE_QUERY_PROVIDERS } from './workspace-read-model/workspace-read-model.providers.js';
import { WORKSPACE_RUNTIME_PROVIDERS } from './runtime/workspace-runtime.providers.js';
import { WORKSPACE_STORAGE_PROVIDERS } from './workspace-storage/workspace-storage.providers.js';

export const workspaceApiProviders = [
  ...WORKSPACE_RUNTIME_PROVIDERS,
  ...WORKSPACE_STORAGE_PROVIDERS,
  ...WORKSPACE_QUERY_PROVIDERS,
];
