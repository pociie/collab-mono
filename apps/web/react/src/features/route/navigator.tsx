import { useContext } from 'react';
import { NavigatorCtx } from '@/features/route/navigator-context';
import type { NavigatorState } from '@/features/route/navigator-context';

export function useNavigator(): NavigatorState {
  const ctx = useContext(NavigatorCtx);
  if (!ctx) throw new Error('useNavigator must be used within NavigatorProvider');
  return ctx;
}
