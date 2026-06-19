import { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';
import { DEFAULT_ROUTE } from '@shared/navigation/routes';
import type { RouteId } from '@shared/navigation/routes';

interface NavigatorState {
  view:     RouteId;
  navigate: (view: RouteId) => void;
}

const NavigatorCtx = createContext<NavigatorState | null>(null);

export function NavigatorProvider({ children }: { children: ReactNode }) {
  const [view, setView] = useState<RouteId>(DEFAULT_ROUTE);
  return (
    <NavigatorCtx.Provider value={{ view, navigate: setView }}>
      {children}
    </NavigatorCtx.Provider>
  );
}

export function useNavigator(): NavigatorState {
  const ctx = useContext(NavigatorCtx);
  if (!ctx) throw new Error('useNavigator must be used within NavigatorProvider');
  return ctx;
}
