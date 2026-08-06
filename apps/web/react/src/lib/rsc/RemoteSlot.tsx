import type { ReactNode } from 'react';
import { useSuspenseQuery } from '@tanstack/react-query';
import { createFromFetch } from '@vitejs/plugin-rsc/browser';
import { useRscGenerationStore } from './rsc-generation-store.js';
import { AppError } from '@/application/errors/app-error.js';
import { recoverUnauthorizedResponse } from '@/application/http/http-client.js';

export interface RemoteSlotProps {
  endpoint: string;
  timeout?: number;
}

async function fetchRscPayload(endpoint: string, timeout: number): Promise<ReactNode> {
  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(new Error(`RemoteSlot timeout: ${endpoint}`)),
    timeout,
  );
  try {
    return await (createFromFetch(
      fetch(endpoint, { signal: controller.signal, cache: 'no-store' }).then(async res => {
        if (res.status === 401) await recoverUnauthorizedResponse(endpoint);
        if (!res.ok) {
          throw new AppError({
            kind: res.status === 401 || res.status === 403 ? 'auth' : 'http',
            message: '보호된 화면을 불러오지 못했습니다.',
            status: res.status,
            retryable: res.status >= 500,
          });
        }
        return res;
      }),
    ) as Promise<ReactNode>);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * RSC endpoint에서 React payload를 스트리밍으로 받아 렌더링하는 슬롯.
 *
 * React Query가 캐시와 재시도를 관리합니다. query key에 endpoint generation과
 * storageGeneration이 포함되어 있어서, 저장소 어댑터가 바뀌면 모든 슬롯이
 * 동시에 재요청됩니다.
 *
 * ```tsx
 * <SlotBoundary slotId="pool" loadingLabel="..." errorTitle="...">
 *   <RemoteSlot endpoint="/slots/mission-pool.rsc" />
 * </SlotBoundary>
 * ```
 */
export function RemoteSlot({ endpoint, timeout = 10_000 }: RemoteSlotProps) {
  const generation = useRscGenerationStore(s => s.generationFor(endpoint));
  const storageGen = useRscGenerationStore(s => s.storageGeneration);

  const { data } = useSuspenseQuery<ReactNode>({
    queryKey: ['rsc-slot', endpoint, generation, storageGen],
    queryFn: () => fetchRscPayload(endpoint, timeout),
    staleTime: Infinity,
    gcTime: 5 * 60 * 1000,
    retry: (failureCount, error) =>
      !(error instanceof AppError && [401, 403, 404].includes(error.status ?? 0)) &&
      failureCount < 2,
    retryDelay: attempt => Math.min(1000 * 2 ** attempt, 10_000),
  });

  return data;
}
