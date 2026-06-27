import { createContext } from 'react';
import type { RouteId } from '@shared/navigation/routes';

export interface NavigatorState {
  view:     RouteId;
  navigate: (view: RouteId) => void;
}

export const NavigatorCtx = createContext<NavigatorState | null>(null);
