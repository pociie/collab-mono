import { QueryClient } from '@tanstack/react-query';
import { configureUnauthorizedHandler } from '@/application/http/http-client.js';
import { refreshAuthSessionContext } from '@/application/queries/use-session-query.js';

export function makeQueryClient() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
      },
    },
  });

  let recovery: Promise<void> | undefined;
  configureUnauthorizedHandler(() => {
    recovery ??= refreshAuthSessionContext(queryClient)
      .then(() => undefined)
      .finally(() => {
        recovery = undefined;
      });
    return recovery;
  });

  return queryClient;
}
