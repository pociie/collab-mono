import { useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';
import type { AuthSessionDto } from '@collab/app-admin/inbound';
import { httpJson } from '@/application/http/http-client.js';
import { resetProjectWorkspaceState } from '@/stores/useProjectWorkspaceStore.js';

export type { AuthSessionDto } from '@collab/app-admin/inbound';
export type AuthUserDto = Extract<AuthSessionDto, { readonly authenticated: true }>['user'];

export interface AuthUsersDto {
  users: AuthUserDto[];
}

export const authSessionQueryKey = ['auth-session'] as const;
export const authUsersQueryKey = ['auth-users'] as const;

const PRINCIPAL_CONTEXT_QUERY_ROOTS = new Set([
  'agent-settings',
  'enabled-work-areas',
  'mission-execution',
  'personal-agent-settings',
  'personal-settings',
  'project-workspace',
  'rsc-slot',
  'storage-status',
  'team-agent-settings',
  'team-dashboard-summary',
  'team-invitations',
  'team-members',
  'team-members-administration',
  'team-navigation',
  'work-area-catalog',
  'workspace-revision',
]);

function isPrincipalContextQuery(queryKey: readonly unknown[]): boolean {
  return typeof queryKey[0] === 'string' && PRINCIPAL_CONTEXT_QUERY_ROOTS.has(queryKey[0]);
}

function authorityFingerprint(session: AuthSessionDto | undefined): string {
  if (!session?.authenticated) return 'anonymous';
  return JSON.stringify({
    userId: session.user.userId,
    memberships: session.memberships,
    capabilities: session.capabilities,
  });
}

export async function clearPrincipalContextQueries(queryClient: QueryClient): Promise<void> {
  const predicate = (query: { queryKey: readonly unknown[] }) =>
    isPrincipalContextQuery(query.queryKey);
  await queryClient.cancelQueries({ predicate });
  queryClient.removeQueries({ predicate });
  resetProjectWorkspaceState();
}

async function clearStalePrincipalContextBeforeSessionPublication(
  queryClient: QueryClient,
  nextSession: AuthSessionDto,
): Promise<void> {
  const previousSession = queryClient.getQueryData<AuthSessionDto>(authSessionQueryKey);
  const authorityChanged =
    authorityFingerprint(previousSession) !== authorityFingerprint(nextSession);

  if (authorityChanged || !nextSession.authenticated) {
    await clearPrincipalContextQueries(queryClient);
  }
}

export async function applyAuthSessionTransition(
  queryClient: QueryClient,
  nextSession: AuthSessionDto,
): Promise<AuthSessionDto> {
  await clearStalePrincipalContextBeforeSessionPublication(queryClient, nextSession);
  queryClient.setQueryData(authSessionQueryKey, nextSession);
  return nextSession;
}

export async function refreshAuthSessionContext(queryClient: QueryClient): Promise<AuthSessionDto> {
  const freshSession = await fetchAuthSession();
  return applyAuthSessionTransition(queryClient, freshSession);
}

/**
 * Reads the session directly from the server without relying on the React
 * Query freshness window. Invitation redemption calls this after the server
 * creates its HttpOnly session cookie, so an accepted code cannot leave the
 * public start gate backed by an anonymous cached result.
 */
export function fetchAuthSession(): Promise<AuthSessionDto> {
  return httpJson<AuthSessionDto>('/auth/session', {
    cache: 'no-store',
    errorMessage: '세션을 확인하지 못했습니다.',
  });
}

export function fetchAuthUsers(): Promise<AuthUsersDto> {
  return httpJson<AuthUsersDto>('/auth/users', {
    cache: 'no-store',
    errorMessage: '로그인 가능한 사용자를 불러오지 못했습니다.',
  });
}

async function loginAs(userId: string): Promise<AuthSessionDto> {
  return httpJson<AuthSessionDto>('/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ userId }),
    cache: 'no-store',
    errorMessage: '저장소 사용자를 활성화하지 못했습니다.',
  });
}

/**
 * Creates an opaque local session for the first user actually discovered in
 * the configured Team adapter. It never creates a user or supplies fallback
 * team/project IDs.
 */
export async function establishDirectDashboardSession(
  queryClient: QueryClient,
): Promise<AuthSessionDto> {
  const current = await fetchAuthSession();
  if (current.authenticated) return applyAuthSessionTransition(queryClient, current);

  const users = await fetchAuthUsers();
  const firstUser = users.users[0];
  if (!firstUser) return applyAuthSessionTransition(queryClient, current);

  return applyAuthSessionTransition(queryClient, await loginAs(firstUser.userId));
}

export function sessionQueryOptions(queryClient: QueryClient) {
  return {
    queryKey: authSessionQueryKey,
    queryFn: async () => {
      const nextSession = await fetchAuthSession();
      await clearStalePrincipalContextBeforeSessionPublication(queryClient, nextSession);
      return nextSession;
    },
    staleTime: 60_000,
    retry: 1,
  };
}

export function useSessionQuery() {
  const queryClient = useQueryClient();
  return useQuery(sessionQueryOptions(queryClient));
}

export function useDirectDashboardSession() {
  const queryClient = useQueryClient();
  const session = useSessionQuery();
  const attempted = useRef(false);

  useEffect(() => {
    if (session.isLoading || session.data?.authenticated || attempted.current) return;
    attempted.current = true;
    void establishDirectDashboardSession(queryClient).catch(() => {
      // The dashboard must remain available while no storage principal exists.
      // Saving storage settings invokes the same operation again after reload.
    });
  }, [queryClient, session.data, session.isLoading]);

  return session;
}

export function useAuthUsersQuery() {
  return useQuery({
    queryKey: authUsersQueryKey,
    queryFn: fetchAuthUsers,
    staleTime: 5 * 60 * 1000,
  });
}

export function useLoginMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: loginAs,
    onSuccess(session) {
      void applyAuthSessionTransition(queryClient, session);
    },
  });
}

export function useLogoutMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      httpJson<AuthSessionDto>('/auth/logout', {
        method: 'POST',
        cache: 'no-store',
        errorMessage: '로그아웃하지 못했습니다.',
      }),
    async onSuccess(session) {
      await clearPrincipalContextQueries(queryClient);
      queryClient.clear();
      queryClient.setQueryData(authSessionQueryKey, session);
    },
  });
}
