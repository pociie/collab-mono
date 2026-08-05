import { lazy, Suspense } from 'react';
import type { ComponentType } from 'react';
import type { RouteId } from '@shared/navigation/routes';
import type { PageProps } from '@/pages/types';
import { useNavigator } from '@/features/route/navigator';

const ROUTE_COMPONENTS: Record<RouteId, ReturnType<typeof lazy<ComponentType<PageProps>>>> = {
  dashboard: lazy(() => import('@/pages/dashboard')),
  workspace: lazy(() => import('@/pages/workspace')),
  collaborate: lazy(() => import('@/pages/collaborate')),
  subagent: lazy(() => import('@/pages/subagent')),
  history: lazy(() => import('@/pages/history')),
  share: lazy(() => import('@/pages/share')),
  output: lazy(() => import('@/pages/output')),
  preset: lazy(() => import('@/pages/preset')),
};

const PageFallback = () => (
  <div
    style={{
      height: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: 'var(--fg-subtle)',
      fontSize: 12,
    }}
  >
    로딩 중…
  </div>
);

export function CurrentRoute(props: PageProps) {
  const { view } = useNavigator();
  const Component = ROUTE_COMPONENTS[view];
  return (
    <Suspense fallback={<PageFallback />}>
      <Component {...props} />
    </Suspense>
  );
}
