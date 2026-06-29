import { storageStatusResource } from '@/application/resources/storage-status-resource.js';
import { useResourceQuery } from './use-resource-query.js';

const STORAGE_STATUS_SCOPE = { scope: 'global' } as const;

export function useStorageStatusQuery() {
  return useResourceQuery(
    storageStatusResource,
    STORAGE_STATUS_SCOPE,
    {
      disabledKey: storageStatusResource.queryKey(STORAGE_STATUS_SCOPE),
      staleTime: 30_000,
      retry: 1,
    },
  );
}
