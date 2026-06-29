import { useQuery, type UseQueryOptions, type UseQueryResult } from '@tanstack/react-query';
import type { RefreshableResource } from '@/application/resources/refreshable-resource.js';
import type { AppError } from '@/application/errors/app-error.js';

type ResourceQueryOptions<Snapshot> = Omit<
  UseQueryOptions<Snapshot, AppError, Snapshot, readonly unknown[]>,
  'queryKey' | 'queryFn'
> & {
  disabledKey: readonly unknown[];
};

export function useResourceQuery<Scope, Snapshot>(
  resource: RefreshableResource<Scope, Snapshot>,
  scope: Scope | undefined,
  options: ResourceQueryOptions<Snapshot>,
): UseQueryResult<Snapshot, AppError> {
  const { disabledKey, ...queryOptions } = options;
  return useQuery({
    ...queryOptions,
    queryKey: scope ? resource.queryKey(scope) : disabledKey,
    queryFn: () => {
      if (!scope) throw new Error('Resource query called without scope');
      return resource.load(scope);
    },
    enabled: Boolean(scope) && (queryOptions.enabled ?? true),
  });
}
