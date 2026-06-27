import { teamNavigationResource } from '@/application/resources/team-navigation-resource.js';
import { useResourceQuery } from './use-resource-query.js';

export function useNavigationQuery() {
  return useResourceQuery(
    teamNavigationResource,
    {},
    {
      disabledKey: teamNavigationResource.queryKey({}),
      staleTime: 5 * 60 * 1000,
      retry: 1,
    },
  );
}
