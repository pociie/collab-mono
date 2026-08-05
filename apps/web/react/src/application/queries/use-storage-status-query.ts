import { storageStatusResource } from '@/application/resources/storage-status-resource.js';
import { useResourceQuery } from './use-resource-query.js';

const STORAGE_STATUS_SCOPE = { scope: 'global' } as const;

export function useStorageStatusQuery(enabled = true) {
  return useResourceQuery(storageStatusResource, enabled ? STORAGE_STATUS_SCOPE : undefined, {
    disabledKey: storageStatusResource.queryKey(STORAGE_STATUS_SCOPE),
    enabled,
    staleTime: 30_000,
    retry: 1,
  });
}
