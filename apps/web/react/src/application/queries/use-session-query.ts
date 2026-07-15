import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpJson } from '@/application/http/http-client.js';

export interface AuthUserDto {
  userId: string;
  displayName: string;
  activeTeamIds: string[];
}

export type AuthSessionDto = { authenticated: true; user: AuthUserDto } | { authenticated: false };

export interface AuthUsersDto {
  users: AuthUserDto[];
}

export const authSessionQueryKey = ['auth-session'] as const;
export const authUsersQueryKey = ['auth-users'] as const;

export function useSessionQuery() {
  return useQuery({
    queryKey: authSessionQueryKey,
    queryFn: () =>
      httpJson<AuthSessionDto>('/auth/session', {
        cache: 'no-store',
        errorMessage: '세션을 확인하지 못했습니다.',
      }),
    staleTime: 60_000,
    retry: 1,
  });
}

export function useAuthUsersQuery() {
  return useQuery({
    queryKey: authUsersQueryKey,
    queryFn: () =>
      httpJson<AuthUsersDto>('/auth/users', {
        cache: 'no-store',
        errorMessage: '로그인 가능한 사용자를 불러오지 못했습니다.',
      }),
    staleTime: 5 * 60 * 1000,
  });
}

export function useLoginMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) =>
      httpJson<AuthSessionDto>('/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ userId }),
        cache: 'no-store',
        errorMessage: '로그인하지 못했습니다.',
      }),
    onSuccess(session) {
      queryClient.setQueryData(authSessionQueryKey, session);
      void queryClient.invalidateQueries({ queryKey: ['personal-settings'] });
      void queryClient.invalidateQueries({ queryKey: ['project-workspace'] });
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
    onSuccess(session) {
      queryClient.setQueryData(authSessionQueryKey, session);
      queryClient.clear();
      queryClient.setQueryData(authSessionQueryKey, session);
    },
  });
}
