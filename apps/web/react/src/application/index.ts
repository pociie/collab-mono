export type {
  ApplicationMutation,
  MutationEffect,
  OptimisticMutation,
  MutationFailureEffect,
} from './mutations/application-mutation.js';
export { defineMutation } from './mutations/application-mutation.js';

export type { MutationRuntime } from './mutations/mutation-runtime.js';
export type { MutationExecutor } from './mutations/mutation-executor.js';
export { createMutationExecutor } from './mutations/mutation-executor.js';
export { useMutationExecutor } from './mutations/use-mutation-executor.js';
export { useMutationStatusStore } from './mutations/mutation-status-store.js';
export type {
  MutationFailurePhase,
  MutationFailureRecord,
} from './mutations/mutation-status-store.js';

export { AppError, toAppError, errorMessage } from './errors/app-error.js';
export type { AppErrorKind } from './errors/app-error.js';
export { httpJson, httpVoid } from './http/http-client.js';

export { refresh } from './mutations/effects/refresh.js';
export { revalidateRsc } from './mutations/effects/revalidate-rsc.js';
export { synchronize } from './mutations/effects/synchronize.js';
export type { SynchronizationTarget, SynchronizationScope } from './mutations/effects/synchronize.js';
export { optimistic } from './mutations/effects/optimistic.js';

export type { RefreshableResource } from './resources/refreshable-resource.js';
export { defineResource } from './resources/refreshable-resource.js';

export { projectWorkspaceResource } from './resources/project-workspace-resource.js';
export type { ProjectWorkspaceScope } from './resources/project-workspace-resource.js';

export { personalSettingsResource } from './resources/personal-settings-resource.js';
export type { PersonalSettingsScope } from './resources/personal-settings-resource.js';

export { teamNavigationResource } from './resources/team-navigation-resource.js';
export type { TeamNavigationScope } from './resources/team-navigation-resource.js';

export {
  personalAgentSettingsResource,
  teamAgentSettingsResource,
} from './resources/agent-settings-resource.js';
export type {
  PersonalAgentSettingsScope,
  TeamAgentSettingsScope,
} from './resources/agent-settings-resource.js';

export {
  fetchStorageStatus,
  storageStatusResource,
} from './resources/storage-status-resource.js';
export type {
  AdapterKind,
  MergedStorageStatus,
  ServiceStorageStatus,
  StorageStatusScope,
} from './resources/storage-status-resource.js';

export {
  MODEL_CONNECTION_PROVIDER_IDS,
  cliLoginMethod,
  connectionErrorMessage,
  initialConnection,
  ollamaModelPatch,
  readCliLoginInfo,
  readCliStatus,
  readOllamaCloudModels,
  startCliLogin,
  submitCliCode,
} from './services/model-connection-service.js';
export type {
  CliInfo,
  CliLoginInfo,
  ConnMethod,
  ConnectionStatus,
  ProviderConnection,
} from './services/model-connection-service.js';
