import { Suspense } from 'react';
import type { ReactNode } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { QueryErrorResetBoundary } from '@tanstack/react-query';
import { SlotError, SlotLoading } from '@/lib/rsc/SlotStatus';

export interface SlotBoundaryProps {
  slotId: string;
  loadingLabel: string;
  errorTitle: string;
  errorDetail?: string;
  resetKeys?: unknown[];
  children: ReactNode;
}

export function SlotBoundary({
  slotId,
  loadingLabel,
  errorTitle,
  errorDetail,
  resetKeys,
  children,
}: SlotBoundaryProps) {
  return (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        <ErrorBoundary
          onReset={reset}
          fallbackRender={({ error, resetErrorBoundary }) => (
            <SlotError
              title={errorTitle}
              detail={errorDetail}
              error={error}
              onRetry={resetErrorBoundary}
            />
          )}
          onError={(error, info) => {
            console.error(`[SlotBoundary:${slotId}]`, error, info.componentStack);
          }}
          resetKeys={resetKeys}
        >
          <Suspense fallback={<SlotLoading label={loadingLabel} />}>
            {children}
          </Suspense>
        </ErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  );
}
