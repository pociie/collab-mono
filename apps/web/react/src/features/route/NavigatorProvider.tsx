import { useState } from 'react';
import type { ReactNode } from 'react';
import { DEFAULT_ROUTE } from '@shared/navigation/routes';
import type { RouteId } from '@shared/navigation/routes';
import { NavigatorCtx } from '@/features/route/navigator-context';

export function NavigatorProvider({ children }: { children: ReactNode }) {
  const [view, setView] = useState<RouteId>(DEFAULT_ROUTE);
  return (
    <NavigatorCtx.Provider value={{ view, navigate: setView }}>
      {children}
    </NavigatorCtx.Provider>
  );
}
