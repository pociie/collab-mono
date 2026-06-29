import type { ReactNode } from 'react';

// Provider is a no-op — state lives in Zustand stores.
// Kept for backwards compatibility with existing mount points in App.tsx.
export function TeamSelectionProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
