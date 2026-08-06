import { useQuery } from '@tanstack/react-query';
import type { BootstrapStatusDto } from '@collab/app-admin/inbound';
import { httpJson } from '@/application/http/http-client.js';

export type { BootstrapStatusDto } from '@collab/app-admin/inbound';

export interface SetupProgressDto {
  readonly state: 'configuring';
  readonly route: 'storage' | 'team' | 'review';
  readonly storage: {
    readonly provider?: 'notion' | 'obsidian';
    readonly configured: boolean;
    readonly test: 'not-started' | 'pending' | 'succeeded' | 'failed';
    readonly provision: 'not-started' | 'pending' | 'succeeded' | 'failed';
    readonly phase?: 'provider-choice' | 'credential-entry' | 'schema-review';
  };
  readonly schema?: SetupSchemaReviewDto;
  readonly operation?: BootstrapOperationProgressDto;
}

export interface SetupSchemaReviewDto {
  readonly state: 'compatible' | 'terminal-conflict';
  readonly resources: readonly {
    readonly kind: 'team-directory' | 'project-workspace' | 'document-store';
    readonly state: 'compatible' | 'missing' | 'conflict';
  }[];
  readonly retryable: boolean;
  readonly correlationId?: string;
}

export interface BootstrapOperationProgressDto {
  readonly operationId: string;
  readonly revision: number;
  readonly state: 'prepared' | 'failed';
  readonly steps: {
    readonly teamStorage: 'not-started' | 'pending' | 'succeeded' | 'failed';
    readonly workspaceStorage: 'not-started' | 'pending' | 'succeeded' | 'failed';
    readonly firstDirectory: 'not-started' | 'pending' | 'succeeded' | 'failed';
  };
  readonly summary: {
    readonly principalDisplayName: string;
    readonly teamName: string;
    readonly projectName: string;
  };
  readonly failure?: {
    readonly step: 'team-storage' | 'workspace-storage' | 'first-directory';
    readonly code: string;
    readonly retryable: boolean;
    readonly reconciliationRequired: boolean;
    readonly correlationId: string;
  };
}

export const bootstrapStatusQueryKey = ['bootstrap-status'] as const;
export const bootstrapSetupQueryKey = ['bootstrap-setup'] as const;

export function useBootstrapStatusQuery() {
  return useQuery({
    queryKey: bootstrapStatusQueryKey,
    queryFn: () =>
      httpJson<BootstrapStatusDto>('/bootstrap/status', {
        cache: 'no-store',
        errorMessage: '애플리케이션 시작 상태를 확인하지 못했습니다.',
      }),
    staleTime: 15_000,
    retry: 1,
  });
}

export function useBootstrapSetupQuery(enabled: boolean) {
  return useQuery({
    queryKey: bootstrapSetupQueryKey,
    queryFn: () =>
      httpJson<SetupProgressDto>('/bootstrap/setup', {
        cache: 'no-store',
        errorMessage: '진행 중인 초기 설정을 불러오지 못했습니다.',
      }),
    enabled,
    retry: false,
    staleTime: 0,
  });
}
